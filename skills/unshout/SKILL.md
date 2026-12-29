---
name: unshout
description: Designs and cleans up interfaces so they look minimal, native and deliberate instead of AI-generated. Covers dropdowns, bottom sheets, cards with equal text, glass controls, Apple components, fonts, Hebrew without mirroring, and iOS-like motion, link previews and general UI best practice, keeps the same components on every page, and checks the rendered screens with a script. Includes ready pricing, billing, cart and account screens. Use when building, redesigning, polishing or reviewing any app screen, landing page or component, when adding any feature that has something to see, or when the user says a UI looks generic, AI-made or cluttered.
license: CC-BY-4.0 for text, MIT for code
---

# Unshout

Build the smallest interface that does the job, finish every part of it, and prove it in a real browser.

Parts of this skill are adapted from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0. Keep this credit in copies.

## Read first

| File | When |
| --- | --- |
| [references/core.md](references/core.md) | Always. These rules win over all others. It is long, so read it in parts of about 250 lines. For a landing page start with A76, which names the rules that count there |
| [references/ai-tells.md](references/ai-tells.md) | Always |
| [references/basics.md](references/basics.md) | Always |
| [references/screens.md](references/screens.md) | App screens, menus, settings, chat and phone layouts |
| [references/components.md](references/components.md) | Any dropdown, form, sheet, dialog or badge |
| [references/integrations.md](references/integrations.md) | Connecting an outside service such as Airtable or Google Sheets |
| [references/chat.md](references/chat.md) | A chat with an AI or a message box |
| [references/billing.md](references/billing.md) | Pricing, payments, invoices or a cart |
| [references/account.md](references/account.md) | Profile, sign in settings or my account |
| [references/hebrew.md](references/hebrew.md) | Any screen with Hebrew |

Order of authority: the user's request, the project's real brand and design system, `core.md`, then everything else.

## How much to change

Decide this before touching anything, and say in one line which one you chose.

| Mode | When | What may change |
|---|---|---|
| **Fix** | The product already has a look, or the user says fix, clean up, polish or improve | Only what is broken or careless: alignment, spacing, contrast, missing states, menus left unstyled, text that breaks, phone layout |
| **Redesign** | The user asks for a new look, or says it looks generated and wants it replaced | The look. The content, what the product does and the five things that already work (A70) stay |
| **New** | There is no screen yet | Start from the ready parts |

In **Fix** mode the product must still be recognized at a glance:
- Keep its font, brand colors, corner radius, icons, logo, texts, page order and components.
- Make the smallest edit that solves each problem, and run the checker with `--fix`, which puts the owner's choices in a list of their own.

| | Rules | What to do |
|---|---|---|
| **Quality** | All the others: text that is cut, wraps or cannot be read, uneven parts, small press areas, missing states, the phone. Dropdowns with the look of the browser too (A1) | Fix it |
| **Taste** | A7, A9, A10 (the side of the logo), A11, A13 (the side of the X), A21, A23, A28 to A30, the number of sizes in A43, the ribbon in A49, A56, A71 to A76, C21, C33, C34 | Leave it. Name at most three that would really help, as suggestions |
| **Ask first** | Dark mode (A27), the address and cover of a shared link (A26), a new address or Back behavior (A68), anything added or removed | Ask in one list at the end |

- **The words stay.** Where a rule says to use fewer words (A5, A19, A30, A32), solve it with width, stacking and `text-wrap`. Offer other words only as a suggestion.

In **Redesign** mode the old screen is the target to beat, not a blank page:
- **Take from the product first.** Before editing, write its colors, sizes, corners, shared parts and the meaning of each color into `DESIGN.md`. Reuse them. A new look changes them in one place, and never throws away what they say.
- **A landing page keeps its strength:** the headline, its size, the color and the main button in the header are part of what works (A76).
- **Keep the structure:** the places in the menu, what each row shows and the order of the parts, unless the user asks to change them.
- **Improve before removing.** Order, spacing, type and contrast come first. Remove last, and only what nobody would miss.
- **Let the user choose from pictures.** Show the old screen (see "Before and after") beside one new version of the same real screen, or two when the direction is open.
- **Someone else judges.** The one who built it likes it too much. Give a new agent only the old and the new screenshots, with the same data, width and mode, and ask: what is found slower now, what information is gone, and which one would a person who works here all day keep? Fix what it finds. When there is no second agent, answer these in writing yourself.

When the request can be read both ways and there is a real design to lose, use Fix, and offer the redesign in one line.

## Before and after

**The user always sees what changed, in Fix and in Redesign mode.** Words and a list of problems do not tell them which one is better.

```bash
node <skill folder>/scripts/compare.mjs before <url or file.html> [more pages] --out <folder>
node <skill folder>/scripts/compare.mjs after --out <folder> --labels "Before,After"
```

1. **Before the first edit,** photograph every page that will change, in one command. Use a new folder for each job, outside the project.
2. **In Fix mode the changes are small,** so also photograph up to three parts that show them best: the same `before` command with `--only "<selector>"`. For a menu or a dialog use `--click "<selector>"`, and for a problem of a narrow phone `--width 320`.
3. **When a screen is finished,** run `after`. It opens the same pages again, and puts old and new beside each other in one picture, on a computer and on a phone. Look at it yourself first, and fix what looks worse. Write the labels in the user's language.
4. **Put the picture in front of the user,** with the tool of the app that sends or shows files. Without one, give the full path, and offer to open it. With several screens, send each one as soon as it is ready.
5. **Under it say in a few words what is better, and what is worse or was lost.** When nothing is worse, say that you looked.

- `after <new url>` is for a screen that got a new address. When a part has another name in the new design, say it once: `after --name <picture> --only "<new selector>"`, or `--click`.
- **The script cannot open the screen,** such as a phone app or a page behind a sign in: take the same screenshot before and after with the tool that can, and give both files, `before old.png` and then `after new.png`. Use the same data, size and mode. Never put a real customer's data in a picture.
- **The work already started without a picture:** open the last commit in a separate worktree, or the live page, and photograph that. Never show a picture of the new screen as the old one.
- A new product has nothing before it, so show the finished screen alone.

## Work

**Show the progress.** The user should always know what is happening, also while agents work in the background. When the work has more than one step, keep a task list with the tool that the app gives you:
- Write the whole list first, in short words that say the screen and the job, such as "Fix the spacing on Orders". One step is active at a time, and it is marked as done when it is done.
- After the first check add the number of problems that were found, and after the last one say how many are left.
- An agent in the background gets a description of its own screen, such as "Reports page", and not "Fix design".

With the plugin installed, a panel beside the chat shows this list, the results of the checker and the agents. `/unshout-progress` opens it again.

**Do not make people wait.** Do everything that does not depend on something else at the same time:
- Read files, open screens and search in one message with parallel tool calls, not one after another.
- Give the checker all pages in one command. It opens them together. Commands with `--click`, `--type` or `--filter` take one page each, so start several of them in the same message.
- While fixing, check only the page and the widths that changed, such as `--widths 375,1440`. Run everything once at the end.
- Start the dev server in the background, and keep it for the whole work.
- **One or two screens:** work alone. An agent has to learn everything again, so it is slower for small work.
- **Three independent screens or more:** first agree on the direction, and finish the shared parts, such as colors, buttons and fields, yourself. Then start one agent for each screen or group of close screens, all in one message, and up to about five.
- Each agent gets: its screen and address, its own files and the shared files that it must not change, the mode (Fix or Redesign), the list of problems, the rules by number and the path of this skill, the command to check with, the folder of the pictures from before with its own `after <page>` command, and what to send back: the path of its picture, what was fixed, what is left, and which shared part should change, in a few lines.
- Each agent also gets the list of shared parts with their files, and the names of the things that appear on more than one screen, such as repos or people. It uses them. When a part is missing it says so, and does not build its own.
- Two agents never write to the same file. When they must, use separate worktrees, or do that file yourself.
- Then change the shared parts that they asked for, and run the checker on all pages together, since one screen can be right alone and different from the others (A45).

1. **Look.** Open the screen at phone and desktop width. Read the project's `DESIGN.md` if it has one, with what was rejected before, and do not propose that again. Photograph it before any edit (see "Before and after"). Find the components it already has on every page, not only on this one. A new component is the last resort (A45). Then write a short list: each control that this screen needs, and the file that already has it. "None" is an answer only after a search by the words on the screen, such as "All repos", and a look at the other screens.
2. **List.** Write the problems, one line each with its place. For a redesign, also write five things that already work. If the screen is already good, say so and suggest at most three small changes.
3. **Agree on a direction.** In Fix mode, show the list and go on without waiting. Otherwise say in three lines what the product is, what the one main thing on this screen is, and which font and accent it uses. Wait for the user's answer unless they said to go ahead. In Redesign mode always wait, also when they said to go ahead. Show one real screen, before and after, and not only words. Other screens start only after a yes. When nobody can answer, such as in an automatic run, write the question in the report, finish this one screen and stop.
4. **Remove.** Delete what has no job: labels, badges, icons, borders, sections, words. Photos, logos, status colors and badges with a real state have a job (A70). In Redesign mode this step comes after step 5. In Fix mode, list these and ask first.
5. **Build in this order.** Spacing, color, components, copy, type, layout, states, motion. Finish one across the whole screen before the next.
6. **Line up the neighbors.** A part that was moved or resized takes the parts around it to the same line, at every width (A66).
7. **Finish the hidden parts.** Open every dropdown, menu and sheet, in light and dark mode, and design each state in `components.md`.
8. **Reach the other pages.** A part that was made or changed here goes to the shared folder, and every page with an older version uses it now (A45). In Fix mode, list those pages and ask first.
9. **Check.** Run the script below on all pages of the product in one command, also when only one of them changed, fix what it finds, then look at the screenshots yourself. For a redesign, run it with `--before` too.
10. **Remember.** After New or Redesign work, run the script in "Later features" and fill in `DESIGN.md`. In Fix mode, offer it and wait.
11. **Report.** Show the picture of before and after for each screen, in Fix mode too. Say what changed, what was not checked and what the user must supply, such as missing real numbers.

For button, heading and sheet motion follow A25, and for speed A47. For an explaining animation, follow A12: propose ideas in words before drawing anything.

## Ready parts

[assets/starter.css](assets/starter.css) and [assets/starter.js](assets/starter.js) hold tokens for both modes, buttons, form cards, fields, a time range, file upload, a dropdown, a sheet, a sidebar, bottom tabs, cards and rows, and for working tools a side menu, a list with levels, a side panel and comments (A71 to A75), that already follow these rules. [assets/example.html](assets/example.html) shows the markup, and `examples/tickets.html` of the repository shows the parts for working tools.

[assets/data.css](assets/data.css) and [assets/data.js](assets/data.js) add summary cards, a line chart and an editable table (A40, A41). They need the starter files. In a TypeScript project copy `data.d.ts` too, it holds their types. The markup is in `examples/dashboard.html` and `examples/table.html` of the repository.

[assets/billing.css](assets/billing.css) and [assets/billing.js](assets/billing.js) add pricing, billing, invoices and a cart (A49, A50), and [assets/server](assets/server) connects them to Stripe. Use them only when the product takes payments, and read [references/billing.md](references/billing.md) first.

[assets/chat.css](assets/chat.css) and [assets/chat.js](assets/chat.js) add a whole chat: the message box, modes, thinking steps, sources, replies, stop and try again (A58 to A62). Read [references/chat.md](references/chat.md) first.

- **The project has a design system or component library:** keep it (A4). Take only the values, such as the tokens, the spring and the phone sheet behavior. With shadcn/ui, put the tokens in its CSS variables and use its Drawer on phones.
- **A web project has nothing yet:** copy both files, then set the font and the accent. In React or Vue, rebuild the same parts as components on an accessible library instead of attaching `starter.js`.
- **Apple apps:** do not use them. See A8.

## Later features

```bash
node <skill folder>/scripts/remember.mjs <project folder>
```

It creates `DESIGN.md` when there is none, and adds a short marked note to `AGENTS.md` or `CLAUDE.md`, so new features keep this design in later sessions (A52). It changes nothing else in those files. Tell the user that it was added, and that `--remove` takes the note out.

## Company logos

```bash
node <skill folder>/scripts/logo.mjs openai aws whatsapp --out <folder>
```

It saves the real SVG files, with a light and a dark one when they exist. Read its notes and look at the result in both modes. Rules for using them are in A24, and interface icons are in A28.

## Check script

```bash
node <skill folder>/scripts/check.mjs <url or file.html> --shots <folder>
```

It needs `playwright-core` or `playwright` in the project, beside the page or beside this skill, and Chrome. Ask before installing anything.

- It opens the page at 320, 375, 768, 1200 and 1440 wide, each in light and dark mode. Change that with `--widths 375,1440`.
- Give it several pages of one product, and it also reports parts that look different between them: `check.mjs <url>/dashboard <url>/reports`. The first page is the one the others are compared with.
- `--click "<css selector>"` opens a menu or dialog before checking. `--type "<css selector> => <text>"` fills a field and leaves it, to see its error. Repeat and mix both, they run in order. Run once per open state.
- `--filter "<css selector>"` presses a filter, and reports the numbers and charts that did not change (A46). Repeat it when a menu opens first.
- `--before <old url or file.html>` compares a redesign with the screen it replaces, one page at a time, and reports photos, logos, status colors, cards, actions and rows that disappeared (A70). Keep a copy of the old screen before starting. Other words for the same action may still be reported, so read the names. With `--shots` both are saved. These are signs and not proof: when something was removed on purpose, say why in the report.
- `LOAD` means that the page still waited for its data after 10 seconds. That result is not complete, so fix the cause or run it again, and never report it as clean.
- `--fix` is for Fix mode: findings about taste, and those that need the owner, are listed apart and are not errors.
- `--json` prints the findings as data.
- It exits with 1 when there are errors. Warnings need a judgment: fix them or say why they stay.

The script cannot judge taste, hierarchy, whether two parts share one file, native apps or whether copy is true. Check those by reading and looking. A clean run is not proof of good design.

## Adding rules

When the user rejects a design, write what was rejected and why under `## Rejected` in `DESIGN.md`, in the same change.

Every correction of the user is a rule, also when it was said about one screen. Fix the screen, then:

1. Write it in the `DESIGN.md` of the project in the same change, so it holds for every later screen there.
2. Look for the same mistake in the other screens and shared parts, and fix it there too.
3. When it is true for any product, and the user owns this skill or asks for it, add it to the skill as below. Do not wait to be asked twice.

Add a rule to `core.md` with the next number, in their meaning and with one line on how to check it. If it contradicts an older rule, the newer one wins, so edit the older one and say so.
