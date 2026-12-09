/**
 * N-back working-memory task (pure logic).
 *
 * One stimulus is shown per trial; the player presses "match" when the
 * current stimulus equals the one shown n trials earlier. Near transfer to
 * the trained task is reliable; far transfer to general intelligence is
 * contested, so the app makes no broad claim.
 */

export const STIMULI = ["A", "B", "C", "D", "E", "F", "G", "H"] as const;

export interface NBackTrial {
  stimulus: string;
  isTarget: boolean;
}

function randomStimulus(rng: () => number): string {
  return STIMULI[Math.floor(rng() * STIMULI.length)];
}

function nonTargetStimulus(forbidden: string, rng: () => number): string {
  const candidates = STIMULI.filter((s) => s !== forbidden);
  return candidates[Math.floor(rng() * candidates.length)];
}

/**
 * Build a stimulus sequence. The first n trials are warm-up (no n-back item
 * exists yet) and can never be targets. Later trials are targets with
 * probability `targetRate`, otherwise the stimulus is forced to differ from
 * the n-back item so a target is never ambiguous.
 */
export function buildSequence(
  length: number,
  n: number,
  targetRate = 0.3,
  rng: () => number = Math.random,
): NBackTrial[] {
  const stimuli: string[] = [];
  for (let i = 0; i < length; i++) {
    const previous = i >= n ? stimuli[i - n] : undefined;
    if (previous !== undefined && rng() < targetRate) {
      stimuli.push(previous);
    } else if (previous !== undefined) {
      stimuli.push(nonTargetStimulus(previous, rng));
    } else {
      stimuli.push(randomStimulus(rng));
    }
  }
  return stimuli.map((stimulus, i) => ({
    stimulus,
    isTarget: i >= n && stimulus === stimuli[i - n],
  }));
}

export interface NBackScore {
  /** trials that count toward the score (warm-up excluded) */
  scored: number;
  targets: number;
  hits: number;
  misses: number;
  falseAlarms: number;
  correctRejections: number;
  accuracy: number; // 0..100 over scored trials
}

/** Score one run; `pressed[i]` is whether the player pressed on trial i. */
export function scoreNBack(
  sequence: readonly NBackTrial[],
  pressed: readonly boolean[],
  n: number,
): NBackScore {
  let targets = 0;
  let hits = 0;
  let misses = 0;
  let falseAlarms = 0;
  let correctRejections = 0;
  for (let i = 0; i < sequence.length; i++) {
    if (i < n) continue; // warm-up: not scored
    const trial = sequence[i];
    const didPress = pressed[i] === true;
    if (trial.isTarget) {
      targets++;
      if (didPress) hits++;
      else misses++;
    } else if (didPress) {
      falseAlarms++;
    } else {
      correctRejections++;
    }
  }
  const scored = Math.max(0, sequence.length - n);
  const accuracy = scored
    ? Math.round(((hits + correctRejections) / scored) * 100)
    : 0;
  return {
    scored,
    targets,
    hits,
    misses,
    falseAlarms,
    correctRejections,
    accuracy,
  };
}

/** Suggested next level based on a finished run. */
export function suggestLevel(n: number, score: NBackScore): number {
  if (score.accuracy >= 85 && n < 3) return n + 1;
  if (score.accuracy < 55 && n > 1) return n - 1;
  return n;
}
