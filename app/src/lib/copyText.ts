/**
 * Copies `text` and resolves to whether that worked. `shown` is the element
 * showing it. Plain HTTP has no Clipboard API (so Astryx's useClipboard fails
 * there), and the older copy command does the job instead.
 */
export function copyText(text: string, shown: Node): Promise<boolean> {
  if (!navigator.clipboard) return Promise.resolve(copyByCommand(text, shown));
  return navigator.clipboard.writeText(text).then(
    () => true,
    () => false,
  );
}

function copyByCommand(text: string, shown: Node) {
  let written = false;
  // Puts the whole text on the clipboard, whatever part of it is on screen.
  const write = (event: ClipboardEvent) => {
    event.clipboardData?.setData("text/plain", text);
    event.preventDefault();
    written = true;
  };
  // Safari may not run the command unless something is selected.
  const selection = getSelection();
  selection?.selectAllChildren(shown);
  document.addEventListener("copy", write);
  const copied = document.execCommand("copy") && written;
  document.removeEventListener("copy", write);
  // Left selected after a failure, so it can still be copied by hand.
  if (copied) selection?.removeAllRanges();
  return copied;
}
