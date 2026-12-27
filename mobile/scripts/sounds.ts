/** Writes the app's sounds as files, from the same notes the website plays. Run after changing shared/sounds.ts. */
import { BUZZ, HANG_UP, RINGTONE, type Note } from "../../shared/sounds";

const RATE = 22_050;
// The website plays notes at 0.15. A file is played at the phone's media volume, so it can be louder.
const PEAK = 0.6;
const FLOOR = 0.004;
const ATTACK = 0.01;

const waves = {
  sine: (phase: number) => Math.sin(2 * Math.PI * phase),
  // A sharp wave, so a phone's small speaker can still be heard this low.
  sawtooth: (phase: number) => 2 * (phase - Math.floor(phase + 0.5)),
};

/** A 16-bit mono WAV file of the notes, `seconds` long. */
function wav(notes: Note[], seconds: number, wave: keyof typeof waves) {
  const samples = new Float64Array(Math.ceil(seconds * RATE));
  for (const [frequency, start, length] of notes) {
    const first = Math.round(start * RATE);
    for (let i = 0; i < length * RATE && first + i < samples.length; i++) {
      const at = i / RATE;
      // Up in a hundredth of a second, then falling away by the end of the note.
      const volume = at < ATTACK ? (PEAK * at) / ATTACK : PEAK * (FLOOR / PEAK) ** ((at - ATTACK) / (length - ATTACK));
      samples[first + i] = samples[first + i]! + volume * waves[wave](frequency * at);
    }
  }

  const file = Buffer.alloc(44 + samples.length * 2);
  file.write("RIFF", 0);
  file.writeUInt32LE(36 + samples.length * 2, 4);
  file.write("WAVEfmt ", 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20); // Plain samples.
  file.writeUInt16LE(1, 22); // One channel.
  file.writeUInt32LE(RATE, 24);
  file.writeUInt32LE(RATE * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write("data", 36);
  file.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, i) => file.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample)) * 32_767), 44 + i * 2));
  return file;
}

const later = (notes: Note[], by: number): Note[] =>
  notes.map(([frequency, start, length]) => [frequency, start + by, length]);

const folder = `${import.meta.dir}/../assets/sounds`;
// Played twice, and looped to start again every 3 seconds.
await Bun.write(`${folder}/ringtone.wav`, wav([...RINGTONE, ...later(RINGTONE, 0.8)], 3, "sine"));
await Bun.write(`${folder}/hang-up.wav`, wav(HANG_UP, 0.5, "sine"));
await Bun.write(`${folder}/buzz.wav`, wav(BUZZ, 0.6, "sawtooth"));
