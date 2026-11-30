import type { Lang } from "./words";

export interface Strings {
  brand: string;
  tagline: string;
  language: string;
  duration: string;
  secondsShort: string;
  timeLeft: string;
  wpm: string;
  accuracy: string;
  raw: string;
  startHint: string;
  focusHint: string;
  restart: string;
  newTest: string;
  results: string;
  testInfo: (seconds: number) => string;
  correct: string;
  incorrect: string;
  extra: string;
  missed: string;
  charsLabel: string;
  newBest: string;
  previousBest: string;
  firstResult: string;
  shortcuts: string;
  or: string;
  then: string;
  wordsLabel: string;
  inputLabel: string;
}

export const STRINGS: Record<Lang, Strings> = {
  ar: {
    brand: "مهارة الكتابة",
    tagline: "اختبر سرعة كتابتك ودقتها، وطوّر مهارتك يومًا بعد يوم.",
    language: "لغة الاختبار",
    duration: "مدة الاختبار",
    secondsShort: "ث",
    timeLeft: "الوقت المتبقي",
    wpm: "كلمة/دقيقة",
    accuracy: "الدقة",
    raw: "السرعة الخام",
    startHint: "ابدأ الكتابة وسيبدأ المؤقت تلقائيًا",
    focusHint: "انقر هنا أو اضغط أي حرف للمتابعة",
    restart: "إعادة الاختبار",
    newTest: "اختبار جديد",
    results: "نتيجتك",
    testInfo: (seconds) => `اختبار ${seconds} ثانية · العربية`,
    correct: "صحيحة",
    incorrect: "خاطئة",
    extra: "زائدة",
    missed: "ناقصة",
    charsLabel: "الأحرف",
    newBest: "رقم قياسي جديد!",
    previousBest: "أفضل نتيجة سابقة",
    firstResult: "هذه أول نتيجة لك في هذا الاختبار",
    shortcuts: "لبدء اختبار جديد",
    or: "أو",
    then: "ثم",
    wordsLabel: "الكلمات المطلوب كتابتها",
    inputLabel: "اكتب الكلمات هنا",
  },
  en: {
    brand: "Typing Skill",
    tagline: "Test your typing speed and accuracy, and get better every day.",
    language: "Test language",
    duration: "Test length",
    secondsShort: "s",
    timeLeft: "Time left",
    wpm: "WPM",
    accuracy: "Accuracy",
    raw: "Raw WPM",
    startHint: "Start typing and the timer starts automatically",
    focusHint: "Click here or press any key to continue",
    restart: "Restart test",
    newTest: "New test",
    results: "Your result",
    testInfo: (seconds) => `${seconds}-second test · English`,
    correct: "correct",
    incorrect: "incorrect",
    extra: "extra",
    missed: "missed",
    charsLabel: "Characters",
    newBest: "New personal best!",
    previousBest: "Previous best",
    firstResult: "This is your first result for this test",
    shortcuts: "to start a new test",
    or: "or",
    then: "then",
    wordsLabel: "Words to type",
    inputLabel: "Type the words here",
  },
};
