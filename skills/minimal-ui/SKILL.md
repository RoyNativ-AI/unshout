---
name: minimal-ui
description: Designs and cleans up interfaces so they look minimal, native and deliberate instead of AI-generated. Covers dropdowns, bottom sheets, cards with equal text, glass controls, Apple components, fonts, Hebrew without mirroring, and iOS-like motion, link previews and general UI best practice, and checks the rendered screen with a script. Use when building, redesigning, polishing or reviewing any app screen, landing page or component, or when the user says a UI looks generic, AI-made or cluttered.
license: CC-BY-4.0 for text, MIT for code
---

# Minimal UI

Build the smallest interface that does the job, finish every part of it, and prove it in a real browser.

Parts of this skill are adapted from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. Keep this credit in copies.

## Read first

| File | When |
| --- | --- |
| [references/core.md](references/core.md) | Always. These rules win over all others |
| [references/ai-tells.md](references/ai-tells.md) | Always |
| [references/basics.md](references/basics.md) | Always |
| [references/screens.md](references/screens.md) | App screens, menus, settings, chat and phone layouts |
| [references/components.md](references/components.md) | Any dropdown, form, sheet, dialog or badge |
| [references/hebrew.md](references/hebrew.md) | Any screen with Hebrew |

Order of authority: the user's request, the project's real brand and design system, `core.md`, then everything else.

## Work

1. **Look.** Open the screen at phone and desktop width. Find the components the project already has, since a new one is the last resort.
2. **List.** Write the problems, one line each with its place. If the screen is already good, say so and suggest at most three small changes.
3. **Agree on a direction.** Say in three lines what the product is, what the one main thing on this screen is, and which font and accent it uses. Wait for the user's answer unless they said to go ahead.
4. **Remove.** Delete what has no job: labels, badges, icons, borders, sections, words.
5. **Build in this order.** Spacing, color, components, copy, type, layout, states, motion. Finish one across the whole screen before the next.
6. **Finish the hidden parts.** Open every dropdown, menu and sheet, in light and dark mode, and design each state in `components.md`.
7. **Check.** Run the script below, fix what it finds, then look at the screenshots yourself.
8. **Report.** Say what changed, what was not checked and what the user must supply, such as missing real numbers.

For button, heading and sheet motion follow A25. For an explaining animation, follow A12: propose ideas in words before drawing anything.

## Ready parts

[assets/starter.css](assets/starter.css) and [assets/starter.js](assets/starter.js) hold tokens for both modes, buttons, form cards, fields, a time range, file upload, a dropdown, a sheet, a menu, cards and rows that already follow these rules. [assets/example.html](assets/example.html) shows the markup.

- **The project has a design system or component library:** keep it (A4). Take only the values, such as the tokens, the spring and the phone sheet behavior. With shadcn/ui, put the tokens in its CSS variables and use its Drawer on phones.
- **A web project has nothing yet:** copy both files, then set the font and the accent. In React or Vue, rebuild the same parts as components on an accessible library instead of attaching `starter.js`.
- **Apple apps:** do not use them. See A8.

## Company logos

```bash
node <skill folder>/scripts/logo.mjs openai aws whatsapp --out <folder>
```

It saves the real SVG files, with a light and a dark one when they exist. Read its notes and look at the result in both modes. Rules for using them are in A24, and interface icons are in A28.

## Check script

```bash
node <skill folder>/scripts/check.mjs <url or file.html> --shots <folder>
```

It needs `playwright-core` or `playwright` in the project, and Chrome. Ask before installing anything.

- It opens the page at 320, 375, 768 and 1440 wide, each in light and dark mode. Change that with `--widths 375,1440`.
- `--click "<css selector>"` opens a menu or dialog before checking. `--type "<css selector> => <text>"` fills a field and leaves it, to see its error. Repeat and mix both, they run in order. Run once per open state.
- `--json` prints the findings as data.
- It exits with 1 when there are errors. Warnings need a judgment: fix them or say why they stay.

The script cannot judge taste, hierarchy, reused components, native apps or whether copy is true. Check those by reading and looking. A clean run is not proof of good design.

## Adding rules

When the user gives a new rule, add it to `core.md` with the next number, in their meaning and with one line on how to check it. If it contradicts an older rule, the newer one wins, so edit the older one and say so.
