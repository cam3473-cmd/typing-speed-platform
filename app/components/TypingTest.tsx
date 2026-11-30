"use client";

import {
  Fragment,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  appendWords,
  applyInput,
  backspaceToPrevious,
  computeStats,
  createEngine,
  finish,
  getElapsed,
  type EngineState,
  type TestStats,
} from "@/lib/engine";
import { STRINGS, type Strings } from "@/lib/i18n";
import {
  DURATIONS,
  loadBest,
  loadSettings,
  saveBest,
  saveSettings,
  type BestResult,
  type Duration,
  type Settings,
} from "@/lib/storage";
import { generateWords, type Lang } from "@/lib/words";

const INITIAL_WORDS = 120;
// Keystrokes still in flight when time runs out must not press the results
// screen's "new test" button, so it only takes focus after a short pause.
const RESULTS_FOCUS_DELAY_MS = 800;
const WORDS_BUFFER = 40;
const MORE_WORDS = 60;

interface Result {
  stats: TestStats;
  previousBest: BestResult | null;
  isNewBest: boolean;
}

export default function TypingTest() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [engine, setEngine] = useState<EngineState>(() =>
    createEngine(generateWords(settings.lang, INITIAL_WORDS)),
  );
  const [testId, setTestId] = useState(0);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [focused, setFocused] = useState(false);

  // The timer callback needs the latest engine state without re-subscribing.
  const engineRef = useRef(engine);
  const inputRef = useRef<HTMLInputElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);

  const { lang, duration } = settings;
  const t = STRINGS[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";
  const durationMs = duration * 1000;

  const commit = useCallback((next: EngineState) => {
    engineRef.current = next;
    setEngine(next);
  }, []);

  const restart = useCallback(
    (override?: Partial<Settings>) => {
      const next = { ...settings, ...override };
      if (override) {
        setSettings(next);
        saveSettings(next);
      }
      commit(createEngine(generateWords(next.lang, INITIAL_WORDS)));
      setResult(null);
      setNow(0);
      setTestId((id) => id + 1); // remounts the input, which autofocuses
    },
    [settings, commit],
  );

  const complete = useCallback(
    (at: number) => {
      const state = engineRef.current;
      if (state.status !== "running" || state.startedAt === null) return;
      const done = finish(state, Math.min(at, state.startedAt + durationMs));
      const stats = computeStats(done, durationMs);
      const previousBest = loadBest(lang, duration);
      const isNewBest =
        Math.round(stats.wpm) > 0 &&
        (!previousBest || Math.round(stats.wpm) > previousBest.wpm);
      if (isNewBest) {
        saveBest(lang, duration, {
          wpm: Math.round(stats.wpm),
          accuracy: Math.round(stats.accuracy),
          date: new Date().toISOString(),
        });
      }
      commit(done);
      setResult({ stats, previousBest, isNewBest });
    },
    [commit, durationMs, lang, duration],
  );

  // Tick while the test runs; end it when time is up.
  useEffect(() => {
    if (engine.status !== "running") return;
    const id = window.setInterval(() => {
      const tick = performance.now();
      setNow(tick);
      const startedAt = engineRef.current.startedAt;
      if (startedAt !== null && tick - startedAt >= durationMs) complete(tick);
    }, 100);
    return () => window.clearInterval(id);
  }, [engine.status, durationMs, complete]);

  // Keep the document language and direction in sync with the test language.
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  // Esc restarts; typing anywhere on the page focuses the test.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        restart();
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target === inputRef.current || !inputRef.current) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      if (target?.closest("button") && (e.key === " " || e.key === "Enter")) {
        return;
      }
      inputRef.current.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [restart]);

  // Show three lines at a time and keep the active word on the second line.
  const scrollToActiveWord = useCallback(() => {
    const words = wordsRef.current;
    if (!words) return;
    const active = words.querySelector<HTMLElement>("[data-active]");
    const lineHeight = parseFloat(getComputedStyle(words).lineHeight);
    if (!active || !lineHeight) {
      words.style.transform = "";
      return;
    }
    const line = Math.round(active.offsetTop / lineHeight);
    const offset = Math.max(0, line - 1) * lineHeight;
    words.style.transform = offset ? `translateY(${-offset}px)` : "";
  }, []);

  useLayoutEffect(scrollToActiveWord, [
    scrollToActiveWord,
    engine.typed.length,
    engine.words,
    testId,
  ]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(scrollToActiveWord);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [scrollToActiveWord, result]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const tick = performance.now();
    const before = engineRef.current;
    let next = applyInput(before, e.target.value, tick);
    if (next === before) return;
    if (next.typed.length + WORDS_BUFFER > next.words.length) {
      next = appendWords(next, generateWords(lang, MORE_WORDS));
    }
    if (before.status === "idle" && next.status === "running") setNow(tick);
    commit(next);
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      return;
    }
    if (e.key === "Backspace" && engineRef.current.current === "") {
      const clearWord = e.ctrlKey || e.altKey || e.metaKey;
      const next = backspaceToPrevious(engineRef.current, clearWord);
      if (next !== engineRef.current) {
        e.preventDefault();
        commit(next);
      }
    }
  };

  const elapsed = getElapsed(engine, now, durationMs);
  const live = computeStats(engine, elapsed);
  const hasLiveStats = engine.status === "running" && elapsed >= 1000;
  const secondsLeft = Math.max(0, Math.ceil((durationMs - elapsed) / 1000));
  const activeIndex = engine.typed.length;

  return (
    <div dir={dir} lang={lang} className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-4xl items-center gap-3 px-4 pt-8 sm:px-6">
        <Logo />
        <div className="min-w-0">
          <h1 className="text-lg font-semibold tracking-tight">{t.brand}</h1>
          <p className="text-sm text-muted">{t.tagline}</p>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center gap-8 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented
            label={t.language}
            options={[
              { value: "ar", label: "العربية", lang: "ar" },
              { value: "en", label: "English", lang: "en" },
            ]}
            value={lang}
            onChange={(value) => restart({ lang: value as Lang })}
          />
          <Segmented
            label={t.duration}
            options={DURATIONS.map((d) => ({
              value: String(d),
              label: `${d}${t.secondsShort}`,
            }))}
            value={String(duration)}
            onChange={(value) => restart({ duration: Number(value) as Duration })}
          />
        </div>

        {result ? (
          <Results
            result={result}
            duration={duration}
            t={t}
            onRestart={() => restart()}
          />
        ) : (
          <section aria-label={t.wordsLabel} className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
              <LiveStat
                label={t.timeLeft}
                value={String(secondsLeft)}
                accent
              />
              <LiveStat
                label={t.wpm}
                value={hasLiveStats ? String(Math.round(live.wpm)) : "–"}
              />
              <LiveStat
                label={t.accuracy}
                value={
                  hasLiveStats ? `${Math.round(live.accuracy)}%` : "–"
                }
              />
              {engine.status === "idle" && (
                <p className="pb-1 text-sm text-muted">{t.startHint}</p>
              )}
            </div>

            <div
              ref={viewportRef}
              className="relative"
              onClick={() => inputRef.current?.focus()}
            >
              <div className="h-[8.25rem] overflow-hidden sm:h-[9.75rem]">
                <div
                  ref={wordsRef}
                  aria-hidden="true"
                  className={`words relative font-mono text-2xl leading-[2.75rem] transition-[transform,filter] duration-150 ease-out select-none sm:text-3xl sm:leading-[3.25rem] ${
                    focused ? "" : "blur-[3px]"
                  } ${engine.status === "running" ? "" : "caret-blink"}`}
                >
                  {engine.words.map((word, i) => (
                    <Fragment key={i}>
                      <Word
                        word={word}
                        typed={
                          i < activeIndex
                            ? engine.typed[i]
                            : i === activeIndex
                              ? engine.current
                              : undefined
                        }
                        active={i === activeIndex}
                      />{" "}
                    </Fragment>
                  ))}
                </div>
              </div>

              <input
                key={testId}
                ref={inputRef}
                autoFocus
                dir={dir}
                lang={lang}
                aria-label={t.inputLabel}
                className="absolute inset-0 h-full w-full cursor-default text-base opacity-0"
                value={engine.current}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onPaste={(e) => e.preventDefault()}
                onDrop={(e) => e.preventDefault()}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="next"
              />

              {!focused && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <p className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium shadow-sm">
                    {t.focusHint}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => restart()}
                aria-label={t.restart}
                title={t.restart}
                className="rounded-full p-3 text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:bg-surface focus-visible:text-foreground"
              >
                <RestartIcon />
              </button>
            </div>
          </section>
        )}
      </main>

      <footer className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-center gap-x-1.5 gap-y-1 px-4 pb-8 text-sm text-muted sm:px-6">
        <kbd>Esc</kbd>
        <span>{t.or}</span>
        <kbd>Tab</kbd>
        <span>{t.then}</span>
        <kbd>Enter</kbd>
        <span>{t.shortcuts}</span>
      </footer>
    </div>
  );
}

const Word = memo(function Word({
  word,
  typed,
  active,
}: {
  word: string;
  typed: string | undefined;
  active: boolean;
}) {
  const committed = typed !== undefined && !active;
  const length = typed?.length ?? 0;
  const lastIndex = Math.max(word.length, length) - 1;
  const chars = [];

  for (let j = 0; j <= lastIndex; j++) {
    let className: string;
    let ch: string;
    if (j < word.length) {
      ch = word[j];
      if (typed !== undefined && j < length) {
        className = typed[j] === ch ? "ch-correct" : "ch-incorrect";
      } else {
        className = committed ? "ch-missed" : "ch-untyped";
      }
    } else {
      ch = typed![j];
      className = "ch-extra";
    }
    if (active && j === length) className += " caret caret-start";
    else if (active && length > 0 && j === lastIndex && length > lastIndex) {
      className += " caret caret-end";
    }
    chars.push(
      <span key={j} className={className}>
        {ch}
      </span>,
    );
  }

  const hasError = committed && typed !== word;
  return (
    <span
      className={hasError ? "word word-error" : "word"}
      data-active={active || undefined}
    >
      {chars}
    </span>
  );
});

function Segmented({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: string; label: string; lang?: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-full border border-border bg-surface p-1"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            lang={option.lang}
            aria-pressed={selected}
            onClick={() => !selected && onChange(option.value)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              selected
                ? "bg-foreground text-background"
                : "text-muted hover:text-foreground"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function LiveStat({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex flex-col">
      <span className="text-xs font-medium text-muted">{label}</span>
      <span
        dir="ltr"
        className={`font-mono text-3xl font-semibold tabular-nums ${
          accent ? "text-accent" : ""
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function Results({
  result,
  duration,
  t,
  onRestart,
}: {
  result: Result;
  duration: Duration;
  t: Strings;
  onRestart: () => void;
}) {
  const { stats, previousBest, isNewBest } = result;
  const wpm = Math.round(stats.wpm);
  const newTestRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const id = window.setTimeout(
      () => newTestRef.current?.focus(),
      RESULTS_FOCUS_DELAY_MS,
    );
    return () => window.clearTimeout(id);
  }, []);
  const chars = [
    { label: t.correct, value: stats.correctChars, className: "" },
    { label: t.incorrect, value: stats.incorrectChars, className: "text-error" },
    { label: t.extra, value: stats.extraChars, className: "text-error-strong" },
    { label: t.missed, value: stats.missedChars, className: "text-muted" },
  ];

  return (
    <section
      aria-labelledby="results-title"
      className="rounded-3xl border border-border bg-surface p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="results-title" className="text-lg font-semibold">
          {t.results}
        </h2>
        <p className="text-sm text-muted">{t.testInfo(duration)}</p>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-[auto_auto_1fr] sm:gap-10">
        <div>
          <dt className="text-sm text-muted">{t.wpm}</dt>
          <dd className="font-mono text-6xl font-semibold text-accent tabular-nums">
            {wpm}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">{t.accuracy}</dt>
          <dd dir="ltr" className="font-mono text-6xl font-semibold tabular-nums">
            {Math.round(stats.accuracy)}%
          </dd>
        </div>
        <div className="col-span-2 flex flex-col justify-end gap-3 sm:col-span-1">
          <div className="flex gap-2">
            <dt className="text-sm text-muted">{t.raw}</dt>
            <dd className="font-mono text-sm font-semibold tabular-nums">
              {Math.round(stats.rawWpm)}
            </dd>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <dt className="sr-only">{t.charsLabel}</dt>
            {chars.map((c) => (
              <dd key={c.label} className="text-sm">
                <span
                  className={`font-mono font-semibold tabular-nums ${c.className}`}
                >
                  {c.value}
                </span>{" "}
                <span className="text-muted">{c.label}</span>
              </dd>
            ))}
          </div>
        </div>
      </dl>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">
        <p className="text-sm">
          {isNewBest ? (
            <span className="rounded-full bg-accent px-3 py-1 font-semibold text-accent-foreground">
              {t.newBest}
            </span>
          ) : previousBest ? (
            <span className="text-muted">
              {t.previousBest}:{" "}
              <span className="font-mono font-semibold text-foreground tabular-nums">
                {previousBest.wpm}
              </span>{" "}
              {t.wpm}
            </span>
          ) : (
            <span className="text-muted">{t.firstResult}</span>
          )}
        </p>
        <button
          ref={newTestRef}
          type="button"
          onClick={onRestart}
          className="rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-85"
        >
          {t.newTest}
        </button>
      </div>
    </section>
  );
}

function Logo() {
  return (
    <span
      aria-hidden="true"
      className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground"
    >
      <svg
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
        <path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M8 14h8" />
      </svg>
    </span>
  );
}

function RestartIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  );
}
