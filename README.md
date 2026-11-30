# typing-speed-platform

**مهارة الكتابة (Typing Skill)**: اختبار سرعة الكتابة باللغتين العربية والإنجليزية.

A typing speed test for Arabic and English, built with Next.js.

## الميزات · Features

- اختبارات بمدة 15 أو 30 أو 60 أو 120 ثانية، يبدأ المؤقت مع أول حرف.
- السرعة (كلمة/دقيقة) والدقة مباشرة أثناء الكتابة، مع تلوين كل حرف (صحيح، خاطئ، زائد، ناقص).
- واجهة من اليمين إلى اليسار للعربية، ومن اليسار إلى اليمين للإنجليزية.
- شاشة نتيجة تحفظ أفضل نتيجة لكل لغة ومدة على جهازك.
- اختصارات: `Esc` أو `Tab` ثم `Enter` لبدء اختبار جديد.

WPM counts correctly typed words only (5 characters = 1 word); accuracy counts
every keystroke, including mistakes you later corrected.

## التشغيل · Running

```bash
cd app
npm install
npm run dev     # http://localhost:3000
npm test        # unit tests for the typing engine
npm run lint
npm run build
```

## البنية · Structure

- `app/lib/engine.ts`: pure typing logic (input handling, WPM, accuracy), tested in `engine.test.ts`.
- `app/lib/words.ts`: Arabic and English word lists.
- `app/components/TypingTest.tsx`: the test UI.
