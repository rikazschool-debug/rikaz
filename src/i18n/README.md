# i18n (Arabic / English)

No extra package. Arabic is the default and the reference. English is the second language. Server data (subject names, titles, people) is never translated and stays Arabic.

## Files

- `core.ts`: pure logic, no React Native (tested by jest). `translate`, language state, `fmtDate / fmtTime / fmtNumber / fmtPercent`, `isolate`, `teacherLabel`.
- `ar.ts`, `en.ts`: the two dictionaries. Flat keys such as `"account.signOut"`. Same keys in both files (a jest test fails if they differ, or if `{placeholders}` differ).
- `index.ts`: `useT()`, `t()`, `useLang()`, `setLanguage()`, `initLanguage()`, direction setup. The language is saved with expo-secure-store under `rikaz.lang`.
- `rtl.tsx`: `useIsRTL()`, `useDirIcons()`, `ChevronNext`, `ChevronPrev`, `useStartAlign()`.
- `LanguageRow.tsx`: the language switch card. It sits inside `PrivacyRows` (components/guardian/GKit.tsx), so every role's account tab (حسابي) shows it.
- `FILES.md`: files that still contain Arabic text, grouped by area (to split the work).

## How a language switch works

`setLanguage("en")` saves the choice, sets `I18nManager.forceRTL(false)`, then reloads the app with expo-updates `reloadAsync()` (layout direction only changes after a reload). If the reload is not possible (for example Expo Go), the card tells the user to close and reopen the app. `initLanguage()` runs once in `App.tsx` before the first screen is drawn.

## Translating a screen (the pattern)

1. Add keys to `ar.ts` (copy the exact Arabic text) and `en.ts`. Key = `area.name`, for example `"homework.dueToday"`. Use `{name}` for values: `"home.hello": "أهلاً، {name}"`.
2. In a component: `const t = useT();` then `<AppText>{t("homework.dueToday")}</AppText>`. In props: `title={t("x.title")}`, `accessibilityLabel={t("x.label")}`.
3. Outside components (constants, helpers): use `t("key")` from `i18n`. For arrays of items at module level, store `labelKey` and translate at render (see `BottomItem.labelKey`, `KINDS` in StudentComm).
4. Never concatenate translated pieces. Use one key with placeholders. For numbers in text, pass them as params (`t("account.subjects", { n })`). Phones and IDs inside Arabic text: `isolate(value)`.
5. Dates and numbers: `fmtDate(d, { day: "numeric", month: "long" })`, `fmtTime(d)`, `fmtNumber(n)`. Do not call `Intl` with `"ar-SA..."` directly. Use `localeOf(undefined, true)` if you need the Gregorian calendar with a custom `Intl` call. Riyadh time zone is built in.
6. Direction: use `ChevronNext` / `ChevronPrev` (or `useDirIcons()`) instead of `ChevronLeft` / `ChevronRight`. Use `useStartAlign()` instead of `textAlign: "right"`. Prefer `start`/`end` style props over `left`/`right`. Never use `row-reverse` to fake RTL.
7. `AppText` already follows the current direction. Plain `Text` with `writingDirection: "rtl"` does not, so change it.
8. Run `npx tsc --noEmit` and `npx jest`. Then render the screen in both languages with the harness (see below).

## Checking a screen in the harness

The harness reads the language from the case name: `#student-home` is Arabic, `#student-home-en` is English. To use it, apply `harness/i18n-preview.patch` (changes only `src/harness/Preview.tsx`, never commit that file) in addition to the usual harness steps in `harness/README.md`.

## Done so far (shell, student role first)

Bottom tab bars of all four roles (student, guardian, teacher, staff), top-bar titles, the student Account tab, the shared account parts for all roles (privacy rows, sign out, version line, language switch), the student Home (hero, quick access, lessons), the student Chat list (header, search, filters, conversation rows, activity cards), shared data states (loading, error, empty) and the login screen. Other files: see `FILES.md`.

## Known gaps / RTL audit

About 57 places still use `writingDirection: "rtl"`, `textAlign: "right"` or `row-reverse`. They look right in Arabic and need a pass for English. Find them with `grep -rn 'writingDirection\|textAlign: "right"\|row-reverse' src`. Server error messages (`lib/loginMessages.ts`) are Arabic. Notification texts, push messages and chat content come from the server and stay Arabic.
