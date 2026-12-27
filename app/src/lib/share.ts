// The share sheet needs HTTPS.
export const canShare = (data: ShareData) => "share" in navigator && (!data.files || navigator.canShare?.(data));

/**
 * Opens the phone's share sheet and resolves to whether something was shared.
 * It has to be called straight from a tap.
 */
export const share = (data: ShareData) =>
  navigator.share(data).then(
    () => true,
    // Closing the sheet lands here too, and isn't a failure.
    () => false,
  );
