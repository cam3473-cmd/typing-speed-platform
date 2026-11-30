// Pure typing-test engine: no React, no DOM, so it can be unit tested with node:test.

export type Status = "idle" | "running" | "finished";

export interface Keystrokes {
  correct: number;
  total: number;
}

export interface EngineState {
  /** Target words the user has to type. */
  words: string[];
  /** Words the user has committed with a space. */
  typed: string[];
  /** The word currently being typed. */
  current: string;
  status: Status;
  startedAt: number | null;
  endedAt: number | null;
  /** Every character typed (including corrected mistakes), used for accuracy. */
  keystrokes: Keystrokes;
}

export interface TestStats {
  /** Words per minute, counting only correctly typed words (5 chars = 1 word). */
  wpm: number;
  /** Words per minute counting every typed character. */
  rawWpm: number;
  /** Percentage of keystrokes that were correct. */
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  extraChars: number;
  missedChars: number;
}

/** How many characters past the end of a word the user may type. */
export const MAX_EXTRA_CHARS = 10;

export function createEngine(words: string[]): EngineState {
  return {
    words,
    typed: [],
    current: "",
    status: "idle",
    startedAt: null,
    endedAt: null,
    keystrokes: { correct: 0, total: 0 },
  };
}

/**
 * Folds keyboard quirks into plain text: Arabic presentation forms (e.g. the
 * lam-alef ligature some layouts emit) become base letters, and any whitespace
 * becomes a regular space.
 */
export function normalizeInput(value: string): string {
  return value.normalize("NFKC").replace(/\s/g, " ");
}

function commonPrefixLength(a: string, b: string): number {
  const max = Math.min(a.length, b.length);
  let i = 0;
  while (i < max && a[i] === b[i]) i++;
  return i;
}

/**
 * Applies the new value of the (hidden) text input. A space commits the word
 * being typed; characters added since the previous value count as keystrokes.
 */
export function applyInput(
  state: EngineState,
  rawValue: string,
  now: number,
): EngineState {
  if (state.status === "finished") return state;
  const value = normalizeInput(rawValue);
  if (value === state.current) return state;

  const typed = state.typed.slice();
  let current = state.current;
  let { correct, total } = state.keystrokes;

  const segments = value.split(" ");
  for (let s = 0; s < segments.length; s++) {
    const target = state.words[typed.length] ?? "";
    let segment = segments[s];
    const limit = target.length + MAX_EXTRA_CHARS;
    if (segment.length > limit) segment = segment.slice(0, limit);

    // Only characters that were not already in the word count as new keystrokes.
    const from = s === 0 ? commonPrefixLength(current, segment) : 0;
    for (let p = from; p < segment.length; p++) {
      total++;
      if (segment[p] === target[p]) correct++;
    }

    if (s === segments.length - 1) {
      current = segment;
      break;
    }

    // A space follows this segment. A space on an empty word is ignored.
    current = "";
    if (segment === "") continue;
    total++;
    if (segment === target) correct++;
    typed.push(segment);
  }

  if (current === state.current && typed.length === state.typed.length) {
    return state;
  }

  let { status, startedAt } = state;
  if (status === "idle" && total > state.keystrokes.total) {
    status = "running";
    startedAt = now;
  }

  return {
    ...state,
    typed,
    current,
    status,
    startedAt,
    keystrokes: { correct, total },
  };
}

/**
 * Backspace on an empty word steps back into the previous word, but only when
 * that word has a mistake (correct words are locked in).
 */
export function backspaceToPrevious(
  state: EngineState,
  clearWord = false,
): EngineState {
  if (
    state.status === "finished" ||
    state.current !== "" ||
    state.typed.length === 0
  ) {
    return state;
  }
  const last = state.typed.length - 1;
  if (state.typed[last] === state.words[last]) return state;
  return {
    ...state,
    typed: state.typed.slice(0, last),
    current: clearWord ? "" : state.typed[last],
  };
}

export function appendWords(state: EngineState, more: string[]): EngineState {
  return { ...state, words: state.words.concat(more) };
}

export function finish(state: EngineState, now: number): EngineState {
  if (state.status !== "running") return state;
  return { ...state, status: "finished", endedAt: now };
}

/** Milliseconds elapsed since the first keystroke, capped at the test length. */
export function getElapsed(
  state: EngineState,
  now: number,
  durationMs: number,
): number {
  if (state.startedAt === null) return 0;
  const end = state.endedAt ?? now;
  return Math.min(durationMs, Math.max(0, end - state.startedAt));
}

export function computeStats(state: EngineState, elapsedMs: number): TestStats {
  let correctChars = 0;
  let incorrectChars = 0;
  let extraChars = 0;
  let missedChars = 0;
  let correctWordChars = 0;
  let typedChars = 0;

  const tally = (target: string, input: string, committed: boolean) => {
    const overlap = Math.min(target.length, input.length);
    for (let j = 0; j < overlap; j++) {
      if (input[j] === target[j]) correctChars++;
      else incorrectChars++;
    }
    if (input.length > target.length) extraChars += input.length - target.length;
    if (committed && input.length < target.length) {
      missedChars += target.length - input.length;
    }
  };

  state.typed.forEach((input, i) => {
    const target = state.words[i] ?? "";
    tally(target, input, true);
    typedChars += input.length + 1; // + the space
    if (input === target) correctWordChars += target.length + 1;
  });

  if (state.current) {
    const target = state.words[state.typed.length] ?? "";
    tally(target, state.current, false);
    typedChars += state.current.length;
    if (target.startsWith(state.current)) {
      correctWordChars += state.current.length;
    }
  }

  const minutes = elapsedMs / 60000;
  const { correct, total } = state.keystrokes;
  return {
    wpm: minutes > 0 ? correctWordChars / 5 / minutes : 0,
    rawWpm: minutes > 0 ? typedChars / 5 / minutes : 0,
    accuracy: total > 0 ? (correct / total) * 100 : 100,
    correctChars,
    incorrectChars,
    extraChars,
    missedChars,
  };
}
