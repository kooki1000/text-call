/** A stand-in ringtone: two short beeps every three seconds. Returns a way to stop it. */
export function startRinging() {
  const context = new AudioContext();

  const beep = (at: number) => {
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.frequency.value = 520;
    volume.gain.value = 0.12;
    tone.connect(volume).connect(context.destination);
    tone.start(at);
    tone.stop(at + 0.35);
  };

  const ring = () => {
    // Beeps scheduled while muted would all play at once later.
    if (context.state !== "running") return;
    beep(context.currentTime);
    beep(context.currentTime + 0.5);
  };

  // Until the first tap the browser may keep the page silent. On a touch screen
  // it's the finger lifting that counts. Stopping while
  // it's still muted rejects, which is fine.
  const resume = () => void context.resume().then(ring, () => {});
  document.addEventListener("pointerup", resume, { once: true });
  resume();
  const timer = setInterval(ring, 3000);

  return () => {
    clearInterval(timer);
    document.removeEventListener("pointerup", resume);
    void context.close();
  };
}
