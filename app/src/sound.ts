/** The ringtone, the hang-up sound and the buzz, made on the spot so there are no files to load. */

type Note = [frequency: number, start: number, length: number];

// Up three notes and back one.
const RINGTONE: Note[] = [
  [784, 0, 0.18],
  [988, 0.13, 0.18],
  [1175, 0.26, 0.18],
  [988, 0.39, 0.4],
];
// Two notes falling.
const HANG_UP: Note[] = [
  [523, 0, 0.16],
  [392, 0.14, 0.3],
];
// Two low rattles.
const BUZZ: Note[] = [
  [160, 0, 0.22],
  [160, 0.26, 0.3],
];

let shared: AudioContext | undefined;

const audio = () => (shared ??= new AudioContext());

// Stopping while still muted rejects, which is fine.
const resume = () =>
  audio()
    .resume()
    .catch(() => {});

function play(notes: Note[], out: AudioNode, delay = 0, wave: OscillatorType = "sine") {
  for (const [frequency, start, length] of notes) {
    const at = out.context.currentTime + delay + start;
    const tone = out.context.createOscillator();
    const volume = out.context.createGain();
    tone.type = wave;
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(0.15, at + 0.01);
    volume.gain.exponentialRampToValueAtTime(0.001, at + length);
    tone.connect(volume).connect(out);
    tone.start(at);
    tone.stop(at + length);
  }
}

const unlock = () => {
  // An iPhone also pauses sound when you leave Safari, until the next tap.
  if (shared?.state !== "running") void resume();
};

/**
 * A browser keeps a page silent until it has been tapped or typed in. On a touch
 * screen it's the finger lifting that counts. Call once, when the app starts.
 */
export function unlockSound() {
  document.addEventListener("pointerup", unlock);
  document.addEventListener("keydown", unlock);
}

export function startRinging() {
  const out = audio().createGain();
  out.connect(audio().destination);
  const ring = () => {
    if (audio().state !== "running") return;
    play(RINGTONE, out);
    play(RINGTONE, out, 0.8);
  };
  // Ring at once if sound is allowed, or as soon as the first tap allows it.
  const first = () => void resume().then(ring);
  if (audio().state === "running") ring();
  else document.addEventListener("pointerup", first, { once: true });
  const timer = setInterval(ring, 3000);
  return () => {
    clearInterval(timer);
    document.removeEventListener("pointerup", first);
    out.disconnect();
  };
}

export function playHangUp() {
  if (shared?.state === "running") play(HANG_UP, shared.destination);
}

export function playBuzz() {
  // A sharp wave, so a phone's small speaker can still be heard this low.
  if (shared?.state === "running") play(BUZZ, shared.destination, 0, "sawtooth");
}
