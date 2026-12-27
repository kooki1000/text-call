/** The call a link points to: what a friend sends, or the app's own ringtype:// address. */
export function callId(link: string) {
  return /\/c\/([a-z0-9]{1,32})\/?(?:[?#]\S*)?$/.exec(link.trim())?.[1];
}
