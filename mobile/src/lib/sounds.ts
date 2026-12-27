/** The ringtone, the hang-up sound and the buzz. */
import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import buzz from "../../assets/sounds/buzz.wav";
import hangUp from "../../assets/sounds/hang-up.wav";
import ringtone from "../../assets/sounds/ringtone.wav";

// Made on first use, so opening the app doesn't touch the phone's audio.
const players = new Map<number, AudioPlayer>();

function player(sound: number) {
  const made = players.get(sound) ?? createAudioPlayer(sound);
  players.set(sound, made);
  return made;
}

function play(sound: number) {
  const it = player(sound);
  void it.seekTo(0);
  it.play();
}

/** Rings until the returned function is called. */
export function startRinging() {
  player(ringtone).loop = true;
  play(ringtone);
  return () => player(ringtone).pause();
}

export const playHangUp = () => play(hangUp);
export const playBuzz = () => play(buzz);
