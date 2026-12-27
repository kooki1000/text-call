import { afterAll, beforeAll, expect, test } from "bun:test";
import { io, type Socket } from "socket.io-client";
import type { ClientToServer, LineState, SeatNumber, ServerToClient } from "../shared/protocol";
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

const next = <E extends "call" | "link">(phone: Phone, event: E) =>
  new Promise<Parameters<ServerToClient[E]>[0]>((resolve) => phone.once(event, resolve as never));
const nextLine = (phone: Phone) =>
  new Promise<[SeatNumber, LineState]>((resolve) => phone.once("line", (...line) => resolve(line)));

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

  const answered = next(caller, "call");
  const joinable = next(third, "link");
  const joined = await friend.emitWithAck("answer", id, "Sam", friendKey);
  expect(joined).toMatchObject({
    view: { phase: "live", others: [{ name: "Koki" }] },
    link: `http://phone.test/c/${id}`,
  });
  expect(await answered).toMatchObject({ phase: "live", others: [{ seat: 1, name: "Sam" }] });
  expect(await joinable).toMatchObject({ kind: "live", people: [{ name: "Koki" }, { name: "Sam" }] });

  let overheard = false;
  third.once("line", () => (overheard = true));
  const toCaller = nextLine(caller);
  third.emit("line", hi, tally);
  friend.emit("line", { ...hi, current: "x".repeat(500) }, tally);
  friend.emit("line", { ...hi, extra: "dropped" } as LineState, tally);
  expect(await toCaller).toEqual([1, hi]);
  const toFriend = nextLine(friend);
  caller.emit("line", { ...hi, current: "hello" }, { typed: 5, takenBack: 1 });
  expect(await toFriend).toEqual([0, { ...hi, current: "hello" }]);
  expect(overheard).toBe(false);

  // A phone that drops and comes back gets both lines again.
  const back = await connect();
  const restored = (await back.emitWithAck("rejoin", id, key))!;
  expect(restored).toMatchObject({
    lines: { mine: { current: "hello" }, others: [{ seat: 1, line: hi }], tally: { typed: 5, takenBack: 1 } },
  });

  const over = next(back, "call");
  const receipt = await friend.emitWithAck("hangUp", id, friendKey);
  expect(receipt!.people).toEqual([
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
  await friend.emitWithAck("answer", call.id, "Sam", friendKey);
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
  await friend.emitWithAck("answer", id, "Sam", friendKey);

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
  await friend.emitWithAck("answer", id, "Sam", friendKey);

  third.emit("buzz");
  for (let tap = 0; tap < 5; tap++) caller.emit("buzz");
  // Messages arrive in order, so once the line is there the buzzes are too.
  const arrived = nextLine(friend);
  caller.emit("line", hi, tally);
  await arrived;
  expect([atCaller, atFriend, atThird]).toEqual([0, 2, 0]);
});

test("in a group, lines and buzzes say whose they are, and leaving gives a receipt while the rest go on", async () => {
  const [koki, sam, mia] = [await connect(), await connect(), await connect()];
  const { id, key } = (await koki.emitWithAck("create", "Koki"))!;
  await koki.emitWithAck("rejoin", id, key);
  await sam.emitWithAck("answer", id, "Sam", friendKey);
  const typed = nextLine(koki);
  sam.emit("line", hi, tally);
  await typed;

  // Someone who joins late sees what is already on the others' lines.
  const miaKey = "a".repeat(32);
  const joined = (await mia.emitWithAck("answer", id, "Mia", miaKey))!;
  expect(joined.lines.others).toEqual([
    { seat: 0, line: { n: 0, previous: "", current: "" } },
    { seat: 1, line: hi },
  ]);

  const heard = Promise.all([nextLine(koki), nextLine(sam)]);
  mia.emit("line", { ...hi, current: "hey" }, { typed: 3, takenBack: 0 });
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
