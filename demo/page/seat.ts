/**
 * Runs on a phone's own address before the app, and gives that phone its seat in
 * the demo's call. Everything comes after the #, which never reaches the server.
 */

import { saveCallName, saveName, saveSeat } from "../../app/src/storage";
import { isCallId, isSeatKey, isSecret } from "../../shared/protocol";

const given = new URLSearchParams(location.hash.slice(1));
const call = given.get("call");
const key = given.get("key");
const secret = given.get("secret");

if (isCallId(call) && isSeatKey(key) && isSecret(secret)) {
  saveSeat(call, key);
  const name = given.get("name") ?? "";
  saveName(name);
  saveCallName(call, name);
  // The same kind of link a friend is sent, so the app takes the secret from it as usual.
  location.replace(`/c/${call}#${secret}`);
}
