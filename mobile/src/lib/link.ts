import { isSecret } from "../../../shared/protocol";

/**
 * The call a link points to, and the secret after its #: what a friend sends, or
 * the app's own ringtype:// address.
 */
export function readLink(link: string) {
  const found = /\/c\/([a-z0-9]{1,32})\/?(?:\?[^#\s]*)?(?:#(\S*))?$/.exec(link.trim());
  if (!found) return;
  const [, id, after] = found;
  return { id: id!, ...(isSecret(after) && { secret: after }) };
}
