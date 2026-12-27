import { afterAll, beforeAll, expect, test } from "bun:test";
import { io, type Socket } from "socket.io-client";
import type { ClientToServer, LineState, ServerToClient } from "../shared/protocol";
import { createApp } from "./app";

const app = createApp({ distDir: import.meta.dir, linkBase: () => "http://phone.test" });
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

const next = <E extends keyof ServerToClient>(phone: Phone, event: E) =>
  new Promise<Parameters<ServerToClient[E]>[0]>((resolve) => phone.once(event, resolve as never));

const hi: LineState = { n: 0, previous: "", current: "hi" };
const tally = { typed: 2, takenBack: 0 };
const friendKey = "f".repeat(32);

test("a call rings, is answered, passes lines both ways and ends", async () => {
  const [caller, friend, third] = [await connect(), await connect(), await connect()];
  const { id, key } = (await caller.emitWithAck("create", "Koki"))!;
  const seated = (await caller.emitWithAck("rejoin", id, key))!;
  expect(seated).toMatchObject({ role: "caller", link: `http://phone.test/c/${id}` });
  expect(await friend.emitWithAck("open", id)).toEqual({ kind: "ringing", callerName: "Koki" });
  expect(await third.emitWithAck("open", id)).toEqual({ kind: "ringing", callerName: "Koki" });

  const answered = next(caller, "call");
  const full = next(third, "link");
  const view = await friend.emitWithAck("answer", id, "Sam", friendKey);
  expect(view).toMatchObject({ phase: "live", theirName: "Koki" });
  expect(await answered).toMatchObject({ phase: "live", theirName: "Sam" });
  expect(await full).toEqual({ kind: "full" });
  expect(await third.emitWithAck("answer", id, "Third", "a".repeat(32))).toBeNull();

  let overheard = false;
  third.once("line", () => (overheard = true));
  const toCaller = next(caller, "line");
  third.emit("line", hi, tally);
  friend.emit("line", { ...hi, current: "x".repeat(500) }, tally);
  friend.emit("line", { ...hi, extra: "dropped" } as LineState, tally);
  expect(await toCaller).toEqual(hi);
  const toFriend = next(friend, "line");
  caller.emit("line", { ...hi, current: "hello" }, { typed: 5, takenBack: 1 });
  expect((await toFriend).current).toBe("hello");
  expect(overheard).toBe(false);

  // A phone that drops and comes back gets both lines again.
  const back = await connect();
  const restored = (await back.emitWithAck("rejoin", id, key))!;
  expect(restored).toMatchObject({
    lines: { mine: { current: "hello" }, theirs: { current: "hi" }, tally: { typed: 5, takenBack: 1 } },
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
  friend.emit("decline", declined.id);
  expect((await update).phase).toBe("declined");

  const call = (await caller.emitWithAck("create", "Koki"))!;
  await caller.emitWithAck("rejoin", call.id, call.key);
  await friend.emitWithAck("answer", call.id, "Sam", friendKey);
  const renamed = next(friend, "call");
  caller.emit("name", call.id, call.key, "Kooki");
  expect((await renamed).theirName).toBe("Kooki");

  const dropped = next(friend, "call");
  caller.disconnect();
  expect((await dropped).theyAreHere).toBe(false);
});

test("what a phone queued while offline still counts before it has its seat back", async () => {
  const [caller, friend] = [await connect(), await connect()];
  const { id, key } = (await caller.emitWithAck("create", "Koki"))!;
  await friend.emitWithAck("answer", id, "Sam", friendKey);

  // A new connection, which has no seat yet.
  const back = await connect();
  const renamed = next(friend, "call");
  back.emit("name", id, key, "Kooki");
  expect((await renamed).theirName).toBe("Kooki");

  const over = next(friend, "call");
  back.emit("hangUp", id, "not the key", () => {});
  back.emit("hangUp", id, key, () => {});
  expect((await over).phase).toBe("ended");
});

test("a buzz reaches only the other phone, and only so often", async () => {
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
  const arrived = next(friend, "line");
  caller.emit("line", hi, tally);
  await arrived;
  expect([atCaller, atFriend, atThird]).toEqual([0, 2, 0]);
});
