export type Lang = "ar" | "en";

export const LANGS: readonly Lang[] = ["ar", "en"];

// Common everyday words, written without diacritics so they can be typed on a
// standard keyboard layout.
export const ARABIC_WORDS: readonly string[] = [
  "في", "من", "على", "إلى", "عن", "مع", "هذا", "هذه", "ذلك", "تلك",
  "الذي", "التي", "كان", "كانت", "يكون", "كل", "بعض", "بعد", "قبل", "بين",
  "عند", "حتى", "ثم", "لكن", "لأن", "إذا", "كيف", "متى", "أين", "ماذا",
  "لماذا", "هل", "نعم", "لا", "لم", "لن", "قد", "هو", "هي", "نحن",
  "أنا", "أنت", "هم", "يوم", "وقت", "عام", "سنة", "شهر", "أسبوع", "ساعة",
  "دقيقة", "صباح", "مساء", "ليل", "نهار", "الناس", "العالم", "الحياة", "العمل", "البيت",
  "المدرسة", "الجامعة", "الكتاب", "القلم", "الماء", "الشمس", "القمر", "السماء", "الأرض", "البحر",
  "الطريق", "المدينة", "القرية", "الوطن", "الأسرة", "الأب", "الأم", "الأخ", "الأخت", "الصديق",
  "المعلم", "الطالب", "الطفل", "الرجل", "المرأة", "علم", "فكرة", "كلمة", "لغة", "سؤال",
  "جواب", "باب", "نافذة", "غرفة", "سيارة", "شجرة", "زهرة", "ورقة", "صورة", "رسالة",
  "قصة", "مكان", "شيء", "يد", "عين", "قلب", "رأس", "صوت", "نور", "طعام",
  "خبز", "حليب", "قهوة", "شاي", "سوق", "مال", "خير", "سلام", "حب", "أمل",
  "صبر", "نجاح", "هدف", "حلم", "جبل", "نهر", "مطر", "ريح", "نجم", "كبير",
  "صغير", "جديد", "قديم", "جميل", "سريع", "بطيء", "طويل", "قصير", "سهل", "صعب",
  "كثير", "قليل", "أول", "آخر", "قريب", "بعيد", "سعيد", "جيد", "مهم", "واضح",
  "كتب", "قرأ", "ذهب", "جاء", "عرف", "قال", "رأى", "فهم", "يكتب", "يقرأ",
  "يذهب", "يأتي", "يعرف", "يريد", "يقول", "يرى", "يعمل", "يحب", "يفكر", "يتعلم",
  "يلعب", "يأكل", "يشرب", "ينام", "يجلس", "يمشي", "يفتح", "يغلق", "يسأل", "يجيب",
  "يبدأ", "ينتهي", "يساعد", "يعيش", "يسمع", "يتكلم", "يحاول", "يستطيع", "اليوم", "غدا",
  "أمس", "الآن", "دائما", "أحيانا", "هنا", "هناك", "جدا", "أيضا", "فقط", "معا",
  "حاسوب", "لوحة", "مفاتيح", "برنامج", "سرعة", "دقة", "مهارة", "تدريب", "كتابة", "حرف",
  "سطر", "شاشة",
];

export const ENGLISH_WORDS: readonly string[] = [
  "the", "be", "to", "of", "and", "in", "that", "have", "it", "for",
  "not", "on", "with", "he", "as", "you", "do", "at", "this", "but",
  "his", "by", "from", "they", "we", "say", "her", "she", "or", "an",
  "will", "my", "one", "all", "would", "there", "their", "what", "so", "up",
  "out", "if", "about", "who", "get", "which", "go", "me", "when", "make",
  "can", "like", "time", "no", "just", "him", "know", "take", "people", "into",
  "year", "your", "good", "some", "could", "them", "see", "other", "than", "then",
  "now", "look", "only", "come", "its", "over", "think", "also", "back", "after",
  "use", "two", "how", "our", "work", "first", "well", "way", "even", "new",
  "want", "because", "any", "these", "give", "day", "most", "us", "great", "between",
  "need", "large", "often", "hand", "high", "place", "hold", "turn", "where", "world",
  "still", "own", "point", "every", "home", "small", "found", "answer", "study", "learn",
  "should", "play", "spell", "air", "away", "animal", "house", "page", "letter", "mother",
  "father", "keep", "child", "tree", "city", "earth", "eye", "light", "thought", "head",
  "under", "story", "left", "few", "while", "along", "might", "close", "something", "seem",
  "next", "hard", "open", "example", "begin", "life", "always", "those", "both", "paper",
  "together", "group", "run", "important", "until", "side", "feet", "car", "mile", "night",
  "walk", "white", "sea", "grow", "took", "river", "four", "carry", "state", "once",
  "book", "hear", "stop", "without", "second", "later", "idea", "enough", "eat", "face",
  "watch", "far", "real", "almost", "above", "girl", "sometimes", "mountain", "young", "talk",
  "soon", "song", "leave", "family", "skill", "practice", "type", "fast", "word", "key",
];

export function wordList(lang: Lang): readonly string[] {
  return lang === "ar" ? ARABIC_WORDS : ENGLISH_WORDS;
}

/** Random words from the list, never repeating the same word twice in a row. */
export function generateWords(
  lang: Lang,
  count: number,
  random: () => number = Math.random,
): string[] {
  const list = wordList(lang);
  const out: string[] = [];
  let previous = "";
  while (out.length < count) {
    const word = list[Math.floor(random() * list.length)];
    if (word === previous) continue;
    out.push(word);
    previous = word;
  }
  return out;
}
