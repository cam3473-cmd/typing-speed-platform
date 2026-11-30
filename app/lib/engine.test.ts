import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyInput,
  backspaceToPrevious,
  computeStats,
  createEngine,
  finish,
  getElapsed,
  MAX_EXTRA_CHARS,
  type EngineState,
} from "./engine.ts";
import { ARABIC_WORDS, ENGLISH_WORDS, generateWords } from "./words.ts";

/** Types `text` one character at a time, like a real keyboard would. */
function typeText(state: EngineState, text: string, now = 0): EngineState {
  for (const ch of text) state = applyInput(state, state.current + ch, now);
  return state;
}

test("the first keystroke starts the timer", () => {
  const start = createEngine(["abc"]);
  assert.equal(start.status, "idle");
  const next = applyInput(start, "a", 1234);
  assert.equal(next.status, "running");
  assert.equal(next.startedAt, 1234);
  assert.equal(next.current, "a");
});

test("space commits the word and is ignored on an empty word", () => {
  let s = createEngine(["abc", "de"]);
  s = applyInput(s, " ", 0);
  assert.equal(s.status, "idle", "a leading space does not start the test");
  assert.deepEqual(s.typed, []);
  s = typeText(s, "abc ");
  assert.deepEqual(s.typed, ["abc"]);
  assert.equal(s.current, "");
  assert.equal(applyInput(s, " ", 0), s, "a double space is ignored");
});

test("accuracy counts every keystroke, including corrected mistakes", () => {
  let s = createEngine(["abc"]);
  s = typeText(s, "ax"); // x is wrong
  s = applyInput(s, "a", 0); // backspace
  s = typeText(s, "bc");
  assert.equal(s.current, "abc");
  assert.deepEqual(s.keystrokes, { correct: 3, total: 4 });
  assert.equal(computeStats(s, 60000).accuracy, 75);
});

test("wpm counts only correct words; raw wpm counts everything", () => {
  let s = createEngine(["hello", "world", "again"]);
  s = typeText(s, "hello wrold ag");
  const stats = computeStats(s, 60000);
  // "hello " (6) + "ag" (2, correct prefix of the current word) = 8 chars.
  assert.equal(stats.wpm, 8 / 5);
  // "hello " + "wrold " + "ag" = 14 chars.
  assert.equal(stats.rawWpm, 14 / 5);
  assert.equal(stats.correctChars, 5 + 3 + 2);
  assert.equal(stats.incorrectChars, 2);
});

test("extra and missed characters are reported", () => {
  let s = createEngine(["abc", "abc", "abc"]);
  s = typeText(s, "abcd a ");
  const stats = computeStats(s, 60000);
  assert.equal(stats.extraChars, 1);
  assert.equal(stats.missedChars, 2);
});

test("extra characters are capped", () => {
  let s = createEngine(["ab"]);
  s = typeText(s, "ab" + "x".repeat(MAX_EXTRA_CHARS + 5));
  assert.equal(s.current.length, 2 + MAX_EXTRA_CHARS);
});

test("backspace returns to the previous word only if it has a mistake", () => {
  let s = createEngine(["one", "two", "three"]);
  s = typeText(s, "one twx ");
  assert.deepEqual(s.typed, ["one", "twx"]);
  s = backspaceToPrevious(s);
  assert.deepEqual(s.typed, ["one"]);
  assert.equal(s.current, "twx");
  s = applyInput(s, "", 0);
  assert.equal(backspaceToPrevious(s), s, "a correct word is locked in");
});

test("Arabic text, including the lam-alef ligature, is compared correctly", () => {
  let s = createEngine(["لا", "سلام"]);
  // Some layouts emit the presentation-form ligature U+FEFB for "لا".
  s = applyInput(s, "ﻻ", 0);
  assert.equal(s.current, "لا");
  s = typeText(s, " سلام");
  assert.deepEqual(s.typed, ["لا"]);
  const stats = computeStats(s, 60000);
  assert.equal(stats.incorrectChars, 0);
  assert.equal(stats.wpm, (3 + 4) / 5);
});

test("a finished test ignores input and reports elapsed time", () => {
  let s = typeText(createEngine(["abc"]), "a", 1000);
  s = finish(s, 31000);
  assert.equal(s.status, "finished");
  assert.equal(applyInput(s, "ab", 32000), s);
  assert.equal(getElapsed(s, 99999, 30000), 30000);
});

test("word lists contain unique single words", () => {
  for (const list of [ARABIC_WORDS, ENGLISH_WORDS]) {
    assert.equal(new Set(list).size, list.length, "no duplicates");
    for (const word of list) assert.match(word, /^\S+$/u, `bad word "${word}"`);
  }
});

test("generated words never repeat back to back", () => {
  const words = generateWords("ar", 500);
  assert.equal(words.length, 500);
  for (let i = 1; i < words.length; i++) assert.notEqual(words[i], words[i - 1]);
});
