import { LANGS, type Lang } from "./words";

// localStorage helpers. Storage can be unavailable (private mode, blocked
// site data), so every access is wrapped and falls back to defaults.

export const DURATIONS = [15, 30, 60, 120] as const;
export type Duration = (typeof DURATIONS)[number];

export interface Settings {
  lang: Lang;
  duration: Duration;
}

export interface BestResult {
  wpm: number;
  accuracy: number;
  date: string;
}

export const DEFAULT_SETTINGS: Settings = { lang: "ar", duration: 30 };

const SETTINGS_KEY = "typing-skill:settings";
const bestKey = (lang: Lang, duration: Duration) =>
  `typing-skill:best:${lang}:${duration}`;

function read(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore: settings simply won't persist.
  }
}

export function loadSettings(): Settings {
  const stored = read(SETTINGS_KEY) as Partial<Settings> | null;
  return {
    lang: LANGS.includes(stored?.lang as Lang)
      ? (stored!.lang as Lang)
      : DEFAULT_SETTINGS.lang,
    duration: DURATIONS.includes(stored?.duration as Duration)
      ? (stored!.duration as Duration)
      : DEFAULT_SETTINGS.duration,
  };
}

export function saveSettings(settings: Settings) {
  write(SETTINGS_KEY, settings);
}

export function loadBest(lang: Lang, duration: Duration): BestResult | null {
  const stored = read(bestKey(lang, duration)) as BestResult | null;
  return stored && typeof stored.wpm === "number" ? stored : null;
}

export function saveBest(lang: Lang, duration: Duration, best: BestResult) {
  write(bestKey(lang, duration), best);
}
