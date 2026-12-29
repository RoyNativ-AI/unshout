# Hebrew

Adapted and reworded from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: the interface of an app is not mirrored, and only a public site that is all in Hebrew starts on the right, see A10 in [core.md](core.md).

## Type
- The font is Rubik unless the brand has its own Hebrew font.
- No italic and no letter spacing.
- Headlines need a line height of 1.15 to 1.25, because final letters drop below the line. Body text needs 1.5 to 1.6, and text with vowel points 1.7 to 1.9.

## Numbers and mixed text
- Wrap Latin words, numbers with signs and user names in `<bdi>`. Signed numbers use `<bdi dir="ltr">`.
- Email, URL, phone and code fields stay left to right.
- Format money and dates with `Intl` and the `he-IL` locale.
- A one-letter prefix joins a Latin word or number with a hyphen: `ב-2026`.

## Chat
- The answer starts on the right, so the question stands on the left. The message box and its buttons do not move.
- Code, addresses and commands stay left to right inside a Hebrew answer.
- An empty message box with a Hebrew example text starts on the right.

## Copy
- Buttons use a noun or infinitive, like `הרשמה` or `שמירה`, instead of slash forms like `הירשם/י`.
- Avoid hype such as `מהפכני`, `חוויה חלקה` and `בלחיצת כפתור`.
- Rewrite text that reads like a translation.
- Placeholders are short: `חיפוש`.
