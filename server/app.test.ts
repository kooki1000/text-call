import { afterAll, beforeAll, expect, test } from "bun:test";
import { io, type Socket } from "socket.io-client";
import type { ClientToServer, LineState, SealedLine, SeatNumber, ServerToClient } from "../shared/protocol";
import { createLock, newSecret, openReceipt } from "../shared/seal";
import type { Tally } from "../shared/receipt";
import { Database } from "bun:sqlite";
import { createApp } from "./app";
import { createAuth } from "./auth";
import { createFriends } from "./friends";

const database = new Database(":memory:");
const auth = await createAuth({ database, secret: "test".repeat(8), hosts: [] });
const friends = createFriends(database);
const app = createApp({ distDir: import.meta.dir, linkBase: () => "http://phone.test", auth, friends });
let server: ReturnType<typeof app.serve>;
type Phone = Socket<ServerToClient, ClientToServer>;
const phones: Phone[] = [];

beforeAll(() => {
  server = app.serve(0);
});

afterAll(() => {
  for (const phone of phones) phone.disconnect();
  server.stop(true);
});

function connect() {
  const phone: Phone = io(`http://localhost:${server.port}`, { transports: ["websocket"], forceNew: true });
  phones.push(phone);
  return new Promise<Phone>((resolve) => phone.on("connect", () => resolve(phone)));
}

// Calls live in one server's memory, so two mustn't split the phones between them.
test("a second server can't take the same port", () => {
  expect(() => app.serve(server.port!)).toThrow("in use");
});

const next = <E extends "call" | "link">(phone: Phone, event: E) =>
  new Promise<Parameters<ServerToClient[E]>[0]>((resolve) => phone.once(event, resolve as never));
const nextLine = (phone: Phone) =>
  new Promise<[SeatNumber, LineState]>((resolve) =>
    phone.once("line", (seat, sealed) => resolve([seat, lock.open(seat, sealed)!.line])),
  );

const random = (count: number) => crypto.getRandomValues(new Uint8Array(count));
// The secret the phones have and the server doesn't. One will do for every test.
const secret = newSecret(random);
let lock: ReturnType<typeof createLock>;
let sent = 0;
/** Who takes each seat in these tests. */
const names = ["Koki", "Sam", "Mia"];
/** A line as a phone sends it, locked for one call and seat. */
const locked = (seat: SeatNumber, line: LineState, totals: Tally = tally): SealedLine =>
  lock.seal(seat, ++sent, names[seat]!, line, totals);
const lockCall = (id: string) => (lock = createLock(id, secret, random));

const hi: LineState = { n: 0, previous: "", current: "hi" };
const tally = { typed: 2, takenBack: 0 };
const friendKey = "f".repeat(32);

test("a call rings, is answered, passes lines both ways and ends", async () => {
  const [caller, friend, third] = [await connect(), await connect(), await connect()];
  const { id, key } = (await caller.emitWithAck("create", "Koki"))!;
  const ringing = { kind: "ringing" as const, people: [{ seat: 0, name: "Koki", here: true }] };
  const seated = (await caller.emitWithAck("rejoin", id, key))!;
  expect(seated).toMatchObject({ view: { phase: "ringing", others: [] }, link: `http://phone.test/c/${id}` });
  expect(await friend.emitWithAck("open", id)).toEqual(ringing);
  expect(await third.emitWithAck("open", id)).toEqual(ringing);

  lockCall(id);
  const answered = next(caller, "call");
  const joinable = next(third, "link");
  const joined = await friend.emitWithAck("answer", id, "Sam", friendKey, null);
  expect(joined).toMatchObject({
    view: { phase: "live", others: [{ name: "Koki" }] },
    link: `http://phone.test/c/${id}`,
  });
  expect(await answered).toMatchObject({ phase: "live", others: [{ seat: 1, name: "Sam" }] });
  expect(await joinable).toMatchObject({ kind: "live", people: [{ name: "Koki" }, { name: "Sam" }] });

  let overheard = false;
  third.once("line", () => (overheard = true));
  const toCaller = nextLine(caller);
  third.emit("line", locked(1, hi));
  // Only a locked line of the one size gets through.
  friend.emit("line", { seq: 1, box: "x".repeat(500), totals: "x".repeat(64) });
  friend.emit("line", { ...locked(1, hi), totals: "x" });
  friend.emit("line", hi as unknown as SealedLine);
  friend.emit("line", { ...locked(1, hi), extra: "dropped" } as SealedLine);
  expect(await toCaller).toEqual([1, hi]);
  const toFriend = nextLine(friend);
  const hello = locked(0, { ...hi, current: "hello" }, { typed: 5, takenBack: 1 });
  caller.emit("line", hello);
  expect(await toFriend).toEqual([0, { ...hi, current: "hello" }]);
  expect(overheard).toBe(false);

  // A phone that drops and comes back gets both lines again.
  const back = await connect();
  const restored = (await back.emitWithAck("rejoin", id, key))!;
  expect(restored).toMatchObject({ lines: { mine: hello, others: [{ seat: 1 }] } });
  expect(lock.open(1, (restored as { lines: { others: { line: SealedLine }[] } }).lines.others[0]!.line)!.line).toEqual(
    hi,
  );

  const over = next(back, "call");
  const receipt = await friend.emitWithAck("hangUp", id, friendKey);
  expect(openReceipt(receipt!, lock).people).toEqual([
    { name: "Koki", typed: 5, takenBack: 1 },
    { name: "Sam", typed: 2, takenBack: 0 },
  ]);
  expect(await over).toMatchObject({ phase: "ended", receipt });
  expect(await third.emitWithAck("open", id)).toEqual({ kind: "ended" });
  expect(await back.emitWithAck("rejoin", id, key)).toEqual({ receipt: receipt! });
  // Hanging up second still gets the receipt.
  expect(await back.emitWithAck("hangUp", id, key)).toEqual(receipt);
});

test("the other phone hears about a rename, a decline and a lost connection", async () => {
  const [caller, friend] = [await connect(), await connect()];
  const declined = (await caller.emitWithAck("create", "Koki"))!;
  await caller.emitWithAck("rejoin", declined.id, declined.key);
  const update = next(caller, "call");
  friend.emit("decline", declined.id, "Sam");
  expect(await update).toMatchObject({ phase: "ringing", declinedBy: "Sam" });

  const call = (await caller.emitWithAck("create", "Koki"))!;
  await caller.emitWithAck("rejoin", call.id, call.key);
  await friend.emitWithAck("answer", call.id, "Sam", friendKey, null);
  const renamed = next(friend, "call");
  caller.emit("name", call.id, call.key, "Kooki");
  expect((await renamed).others[0]!.name).toBe("Kooki");

  const dropped = next(friend, "call");
  caller.disconnect();
  expect((await dropped).others[0]!.here).toBe(false);
});

test("what a phone queued while offline still counts before it has its seat back", async () => {
  const [caller, friend] = [await connect(), await connect()];
  const { id, key } = (await caller.emitWithAck("create", "Koki"))!;
  await friend.emitWithAck("answer", id, "Sam", friendKey, null);

  // A new connection, which has no seat yet.
  const back = await connect();
  const renamed = next(friend, "call");
  back.emit("name", id, key, "Kooki");
  expect((await renamed).others[0]!.name).toBe("Kooki");

  const over = next(friend, "call");
  back.emit("hangUp", id, "not the key", () => {});
  back.emit("hangUp", id, key, () => {});
  expect((await over).phase).toBe("ended");
});

test("a buzz reaches only phones in the call, and only so often", async () => {
  const [caller, friend, third] = [await connect(), await connect(), await connect()];
  const { id, key } = (await caller.emitWithAck("create", "Koki"))!;
  await caller.emitWithAck("rejoin", id, key);
  await third.emitWithAck("open", id);

  let atCaller = 0;
  let atFriend = 0;
  let atThird = 0;
  caller.on("buzz", () => atCaller++);
  friend.on("buzz", () => atFriend++);
  third.on("buzz", () => atThird++);

  // Before the call is answered, there is nobody to buzz.
  caller.emit("buzz");
  lockCall(id);
  await friend.emitWithAck("answer", id, "Sam", friendKey, null);

  third.emit("buzz");
  for (let tap = 0; tap < 5; tap++) caller.emit("buzz");
  // Messages arrive in order, so once the line is there the buzzes are too.
  const arrived = nextLine(friend);
  caller.emit("line", locked(0, hi));
  await arrived;
  expect([atCaller, atFriend, atThird]).toEqual([0, 2, 0]);
});

test("in a group, lines and buzzes say whose they are, and leaving gives a receipt while the rest go on", async () => {
  const [koki, sam, mia] = [await connect(), await connect(), await connect()];
  const { id, key } = (await koki.emitWithAck("create", "Koki"))!;
  await koki.emitWithAck("rejoin", id, key);
  lockCall(id);
  await sam.emitWithAck("answer", id, "Sam", friendKey, null);
  const typed = nextLine(koki);
  sam.emit("line", locked(1, hi));
  await typed;

  // Someone who joins late sees what is already on the others' lines.
  const miaKey = "a".repeat(32);
  const joined = (await mia.emitWithAck("answer", id, "Mia", miaKey, null))!;
  expect(joined.lines.others).toMatchObject([{ seat: 0 }, { seat: 1 }]);
  expect(joined.lines.others[0]!.line).toBeUndefined();
  expect(lock.open(1, joined.lines.others[1]!.line!)!.line).toEqual(hi);

  const heard = Promise.all([nextLine(koki), nextLine(sam)]);
  mia.emit("line", locked(2, { ...hi, current: "hey" }, { typed: 3, takenBack: 0 }));
  expect((await heard).map(([seat, line]) => [seat, line.current])).toEqual([
    [2, "hey"],
    [2, "hey"],
  ]);
  const buzzed = Promise.all([koki, sam].map((phone) => new Promise((resolve) => phone.once("buzz", resolve))));
  mia.emit("buzz");
  expect(await buzzed).toEqual([2, 2]);

  const after = next(sam, "call");
  const receipt = await koki.emitWithAck("hangUp", id, key);
  expect(receipt!.people).toHaveLength(3);
  expect(await after).toMatchObject({ phase: "live", others: [{ name: "Mia" }] });
  // The first try's answer may have been lost, so a second one gets the same.
  expect(await koki.emitWithAck("hangUp", id, key)).toEqual(receipt);
  const over = next(mia, "call");
  await sam.emitWithAck("hangUp", id, friendKey);
  expect((await over).phase).toBe("ended");
});

test("the server is never sent a word that was typed", async () => {
  // Everything that reaches the server, from any phone.
  const received: unknown[] = [];
  const record = (socket: { onAny: (listener: (...event: unknown[]) => void) => void }) =>
    socket.onAny((...event) => received.push(event));
  app.io.on("connection", record);
  const [caller, friend] = [await connect(), await connect()];
  app.io.off("connection", record);

  const { id, key } = (await caller.emitWithAck("create", "Koki"))!;
  await caller.emitWithAck("rejoin", id, key);
  lockCall(id);
  await friend.emitWithAck("answer", id, "Sam", friendKey, null);
  const words = ["pineapple", "marmalade", "kumquat"];
  const heard = nextLine(friend);
  caller.emit("line", locked(0, { n: 1, previous: words[0]!, current: words[1]! }));
  expect((await heard)[1].current).toBe(words[1]!);
  const back = nextLine(caller);
  friend.emit("line", locked(1, { n: 0, previous: "", current: words[2]! }));
  await back;
  await caller.emitWithAck("hangUp", id, key);

  const everything = JSON.stringify(received);
  expect(everything).toContain("line");
  expect(everything).toContain("Sam");
  for (const word of words) expect(everything).not.toContain(word);
});
