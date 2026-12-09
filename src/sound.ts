/** Optional, very soft feedback tones (WebAudio, no assets). */
import { store } from "./storage/store";

export type ToneKind = "good" | "bad" | "tick";

let audio: AudioContext | null = null;

/**
 * Play a short tone when sound is enabled in Settings.
 * Audio is a nicety: any failure is swallowed so games never break.
 */
export function feedbackTone(kind: ToneKind): void {
  if (!store.settings().sound) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    const now = audio.currentTime;
    const [start, end, duration] =
      kind === "good"
        ? [660, 880, 0.12]
        : kind === "bad"
          ? [240, 180, 0.16]
          : [480, 480, 0.05];
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(start, now);
    if (end !== start) {
      osc.frequency.exponentialRampToValueAtTime(end, now + duration);
    }
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // ignore: sound is optional
  }
}
