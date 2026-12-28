<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
  <img alt="Unshout" src="docs/logo-light.svg" height="56">
</picture>

# Interfaces that look designed, not generated

A skill for your coding agent. It brings 38 rules, ready parts, and a checker that opens the page in a real browser and lists what is wrong.

<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/before-after-dark.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/before-after-light.png">
  <source media="(prefers-color-scheme: dark)" srcset="docs/before-after-live-dark.png">
  <img alt="Three screens before and after: account, orders and files. Before: gradients, emoji and uneven cards, with 27 or 28 errors each. After: calm screens with no errors, shown in use. The account opens over the app, the orders are filtered to the last hour, and a file is added." src="docs/before-after-live-light.png">
</picture>

```
/plugin install unshout --marketplace RoyNativ-AI/unshout
```

Then ask as usual: "design a settings page", "clean up this screen". The skill turns on by itself.

## Who it is for

People who build products and are not designers, and want them simple, minimal and smart. You describe what the screen is for, and the skill makes the design decisions.

**Already have a design you like?** It does not have to change. Say how far to go:

| You say | What happens |
|---|---|
| "Fix the design of this page" | Your font, colors, logo and layout stay. It repairs alignment, spacing, contrast, unstyled menus and the phone layout |
| "Redesign this page" | A new, minimal look. The content and what it does stay |
| "Design a page for..." | Built from the ready parts |

The pictures above show a redesign. If you want a loud, playful or very decorative look, this is not the right skill.

## What the checker says

The three pairs above are account, orders and files. They are real pages in [examples](examples), so you can open and press everything. The "before" pages were written to show the usual habits. This is the result for the account screen:

```
$ node skills/unshout/scripts/check.mjs examples/account-before.html
error   A11  Gradient background
error   A20  Long dash in the text, use a period, a comma or a regular hyphen
error   A31  One button is left alone on the last line
error   A5   Matching text in 3 sibling cards has different line counts: 1, 2, 1
error   C15  Text contrast is 2.48, it needs 4.5
error   C17  Emoji in the interface
error   C41  Colored stripe on the side
...
27 errors, 6 warnings

$ node skills/unshout/scripts/check.mjs examples/account-after.html
0 errors, 0 warnings
```

## The hidden parts are finished too

![The ready parts in motion, in light and dark mode: a glass menu, a date range, a file chosen for upload, and a delete sheet.](docs/parts.png)

Most generated screens look fine until you press something. Here the parts behind the button are designed as well:

- **Glass panels** that show the content behind them, and float a little away from the edges.
- **Dates** from the last 5 minutes to an exact range with hours, not only "Last 30 days".
- **File upload** by pressing, and on a computer also by dragging, with a clear state for each step.
- **Dropdowns, forms, sheets and errors** in the same language.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/upload-dark.png">
  <img alt="On a computer, a file is dragged over the upload area. The area lights up, says Drop to add, and the file joins the list." src="docs/upload-light.png">
</picture>

They are plain CSS and JavaScript with no dependencies. They work with a keyboard and move like default iOS. Open [example.html](skills/unshout/assets/example.html) to try them.

## Light and dark, always both

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/cover-dark.png">
  <img alt="Three phone screens made with the skill: an account page in light mode, a glass menu, and the account page in dark mode." src="docs/cover-light.png">
</picture>

## Animations that explain the product

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/product-dark.png">
  <img alt="A request to clean up a screen is typed. Four problems are marked on a small phone and fixed one by one." src="docs/product-light.png">
</picture>

The skill also teaches the agent to explain a product with a small moving illustration of its interface, instead of stock art. Each one starts from an idea that belongs only to that product. This one shows what the skill itself does, and its source is in [motion.html](examples/motion.html).

## Some of the rules

| Rule | Why |
| --- | --- |
| Account and settings open over the app, with a small title | A huge headline makes a side trip feel like a new site |
| Titles, cards and buttons start on one line | A few pixels to the side already look careless |
| Text in a button is always one line | Two lines look broken |
| A time filter has minutes, days and exact dates | "Last 30 days" is not enough for live data |
| Files are added by pressing, and on a computer also by dragging | People expect both, and a phone has nothing to drag |
| The logo moves, with an idea from the product | It is part of the design |
| Never a popup on top of a popup | People lose their place |
| Cards in a group have the same number of text lines | One long card breaks the row |
| No single word alone on the last line | It looks like a mistake |
| One accent color, chosen for the product | Not the default purple |
| Light and dark mode, always both | People already chose one |
| Hebrew runs right to left, the logo stays in place | Translating is not mirroring |
| On Apple devices, real system components | An imitation always feels off |

All of them are in [core.md](skills/unshout/references/core.md), with ways to check them. Another 70 short ones, about habits that make a screen look generated, are in [ai-tells.md](skills/unshout/references/ai-tells.md).

## Check any page

```bash
npm install playwright-core
node skills/unshout/scripts/check.mjs http://localhost:3000
```

It opens the page at four widths, in light and dark mode. Add `--click "<selector>"` to check an open popup, or `--shots <folder>` to save screenshots. It needs Chrome. The exit code is 1 when there are errors, so it also fits in CI.

A clean result means that nothing measurable is wrong. It does not mean that the design is good, so look at the screen too.

## Real company logos

```bash
node skills/unshout/scripts/logo.mjs openai aws whatsapp --out logos
```

It fetches the real files from [SVGL](https://svgl.app) and [gilbarbara/logos](https://github.com/gilbarbara/logos), in light and dark versions when they exist. The logos belong to their companies, so follow their brand rules.

## Other ways to install

Copy the skill for all your projects:

```bash
git clone https://github.com/RoyNativ-AI/unshout && mkdir -p ~/.claude/skills && cp -R unshout/skills/unshout ~/.claude/skills/
```

For another agent, give it the `skills/unshout` folder and ask it to follow `SKILL.md`.

## Contribute

Found a habit that makes screens look generated? Open an issue with a screenshot. A good rule says what to do, why, and how to check it.

```bash
npm install
npm test
```

The tests use a real browser and the real logo services.

## License and credit

Code is MIT and text is CC BY 4.0, see [LICENSE.md](LICENSE.md). Parts of the text are adapted and reworded from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Some rule topics come from the video series [How to unslop your UI](https://x.com/gkurttech/status/2136014514784989589) by Gokhan Kurt ([@gkurttech](https://x.com/gkurttech)). They were read through two MIT summaries, [unslop-your-ui-skill](https://github.com/andreasviner/unslop-your-ui-skill) and [unslop-your-ui](https://github.com/yanlkm/unslop-your-ui). This project is not affiliated with or endorsed by any of them. Icons are from [Phosphor](https://phosphoricons.com).
