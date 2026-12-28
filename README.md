<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/cover-dark.png">
  <img alt="Minimal UI. The same account screen in light and dark mode." src="docs/cover-light.png">
</picture>

# Minimal UI

A skill that makes your coding agent build interfaces that look designed, not generated. It brings 33 rules, ready parts, and a checker that opens the page in a real browser and lists what is wrong.

```
/plugin install minimal-ui --marketplace RoyNativ-AI/minimal-ui
```

Then ask as usual: "design a settings page", "clean up this screen". The skill turns on by itself.

## Before and after

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/before-after-dark.png">
  <img alt="The same account screen before and after. Before: gradients, emoji and uneven cards. After: one calm form." src="docs/before-after-light.png">
</picture>

Both pages are in [examples](examples), with the same details on each. The first one was written to show the usual habits. This is what the checker says about them:

```
$ node skills/minimal-ui/scripts/check.mjs examples/before.html
error   A11  Gradient background
error   A20  Long dash in the text, use a period, a comma or a regular hyphen
error   A31  One button is left alone on the last line
error   A5   Matching text in 3 sibling cards has different line counts: 1, 2, 1
error   C15  Text contrast is 2.48, it needs 4.5
error   C17  Emoji in the interface
...
23 errors, 6 warnings

$ node skills/minimal-ui/scripts/check.mjs examples/after.html
0 errors, 0 warnings
```

## The hidden parts are finished too

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/parts-dark.png">
  <img alt="Four phone screens: a form, an open dropdown, a delete sheet and a menu." src="docs/parts-light.png">
</picture>

Most generated screens look fine until you press something. Here the open dropdown, the sheet, the errors and the waiting state are designed as well. They are plain CSS and JavaScript with no dependencies, they work with a keyboard, and they move like default iOS. Open [example.html](skills/minimal-ui/assets/example.html) to try them.

## Some of the rules

| Rule | Why |
| --- | --- |
| Text in a button is always one line | Two lines look broken |
| Never a popup on top of a popup | People lose their place |
| Cards in a group have the same number of text lines | One long card breaks the row |
| No single word alone on the last line | It looks like a mistake |
| One accent color, chosen for the product | Not the default purple |
| Light and dark mode, always both | People already chose one |
| Hebrew runs right to left, the logo stays in place | Translating is not mirroring |
| On Apple devices, real system components | An imitation always feels off |

All of them are in [core.md](skills/minimal-ui/references/core.md), with ways to check them.

## Check any page

```bash
npm install playwright-core
node skills/minimal-ui/scripts/check.mjs http://localhost:3000
```

It opens the page at four widths, in light and dark mode. Add `--click "<selector>"` to check an open popup, or `--shots <folder>` to save screenshots. It needs Chrome. The exit code is 1 when there are errors, so it also fits in CI.

A clean result means that nothing measurable is wrong. It does not mean that the design is good, so look at the screen too.

## Real company logos

```bash
node skills/minimal-ui/scripts/logo.mjs openai aws whatsapp --out logos
```

It fetches the real files from [SVGL](https://svgl.app) and [gilbarbara/logos](https://github.com/gilbarbara/logos), in light and dark versions when they exist. The logos belong to their companies, so follow their brand rules.

## Other ways to install

Copy the skill for all your projects:

```bash
git clone https://github.com/RoyNativ-AI/minimal-ui && mkdir -p ~/.claude/skills && cp -R minimal-ui/skills/minimal-ui ~/.claude/skills/
```

For another agent, give it the `skills/minimal-ui` folder and ask it to follow `SKILL.md`.

## Contribute

Found a habit that makes screens look generated? Open an issue with a screenshot. A good rule says what to do, why, and how to check it.

```bash
npm install
npm test
```

The tests use a real browser and the real logo services.

## License and credit

Code is MIT and text is CC BY 4.0, see [LICENSE.md](LICENSE.md). Parts of the text are adapted and reworded from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This project is not affiliated with or endorsed by its author. Icons are from [Phosphor](https://phosphoricons.com).
