/** This phone's lock on the words of a call. */

import type { SealedReceipt } from "../../../shared/protocol";
import { createLock, openReceipt } from "../../../shared/seal";
import { loadKeys, randomBytes } from "../lib/storage";

export const lockFor = (id: string, secret: string) => createLock(id, secret, randomBytes);

/** Reads the letter counts of a receipt. Call it before the call's keys are dropped. */
export function readReceipt(id: string, receipt: SealedReceipt) {
  const keys = loadKeys(id);
  return openReceipt(receipt, keys?.state === "ready" ? lockFor(id, keys.secret) : undefined);
}
