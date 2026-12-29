![Unshout](docs/logo.gif)

# Interfaces that look designed, not generated

A skill for your coding agent. It brings 76 rules, ready parts, and a checker that opens the page in a real browser and lists what is wrong.

![Three screens before and after: account, orders and files. Before: gradients, emoji and uneven cards, with 28 to 31 errors each. After: calm screens with no errors, shown in use. The account opens over the app, the orders are filtered to the last hour, and a file is added.](docs/before-after.gif)

```
/plugin install unshout --marketplace RoyNativ-AI/unshout
```

Then ask as usual: "design a settings page", "clean up this screen". The skill turns on by itself.

## Animations that explain the product

![A request to clean up a screen is typed. Four problems are marked on a small phone and listed beside it. Each one is fixed, and its line changes to the result.](docs/product.gif)

The skill also teaches the agent to explain a product with a small moving illustration of its interface, instead of stock art. Each one starts from an idea that belongs only to that product. This one shows what the skill itself does, and its source is in [motion.html](examples/motion.html).

## Small fixes that people feel

<picture>
<source media="(prefers-color-scheme: dark)" srcset="docs/small-fixes-dark.png">
<img src="docs/small-fixes-light.png" alt="Four problems in one chat, before and after. Buttons stretched into ovals become round. A box that looks like a capsule gets calm corners. A send button that was pushed out of a narrow phone is back inside. Buttons, text and box that started on three lines now stand on the same two.">
</picture>

These are real pictures of our own chat, taken before and after one round of corrections. Nothing here is a big redesign, and each one is the kind of thing that makes an app feel unfinished. Every correction became a rule, so the next screen starts without it.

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
28 errors, 7 warnings

$ node skills/unshout/scripts/check.mjs examples/account-after.html
0 errors, 0 warnings
```

## The hidden parts are finished too

![The ready parts in motion, in light and dark mode: a full sidebar, a date range, a plus button that adds a file, and a delete sheet.](docs/parts.gif)

Most generated screens look fine until you press something. Here the parts behind the button are designed as well:

- **Glass panels** that show the content behind them, and float a little away from the edges.
- **Dates:** a few periods that fit the screen, and an exact range with hours in the same panel.
- **File upload:** a plus button with camera, photos and files on a phone, and an area that takes dragged files on a computer.
- **Dropdowns, forms, sheets and errors** in the same language.

![On a computer, a file is dragged over the upload area. The area lights up, says Drop to add, and the file joins the list.](docs/upload.gif)

They are plain CSS and JavaScript with no dependencies. They work with a keyboard and move like default iOS. Open [example.html](skills/unshout/assets/example.html) to try them.

## Tabs that move like iOS

![Four tabs at the bottom of a phone, in light and dark mode. The pill lifts, turns to glass, travels to the next tab and lands. Then a finger drags it across.](docs/tabs.gif)

In an Apple app the skill uses the system tab bar. On the web, where Apple's components do not exist, this part does the same move. A few main places are tabs, and many are a full sidebar. Try it in [tabs.html](examples/tabs.html).

## Dashboards and tables

![A sales overview with four cards. Pressing Orders bends the line below into orders over time, and moving over the chart changes all the cards to that day. Then a table of orders is filtered by status, grouped, and a cell is edited. On a phone the same table scrolls inside itself, and a name opens the whole order.](docs/data.gif)

- **Summary cards and one chart.** Pressing a card shows that number over time, next to the period before it. Moving over the chart changes the cards to that day.
- **A table that works like a spreadsheet.** Edit in the cell, move with the arrow keys, sort and filter every column, group, and change several rows at once. On a phone it stays a table that scrolls inside itself, and pressing a name opens the whole row.

Try them in [dashboard.html](examples/dashboard.html) and [table.html](examples/table.html). The numbers are samples.

## A chat

![On a phone, a question is asked. One line says what happens: planning, searching the web, reading three pages. The answer is written under it, with sources. Then one message is replied to. In dark mode, an answer is stopped and tried again.](docs/chat.gif)

A chat has its own rules. This one uses the whole width of the screen, says what happens until the answer comes, and lets people reply to one message or to a few marked words. Stop, try again, edit, files, modes, sources and a long press menu are included. Your server sends one line for each event. [How to connect it](skills/unshout/references/chat.md).

Try it in [chat.html](examples/chat.html). The answers are samples.

For working tools with a lot of data there is a list with levels, a panel at the side that keeps the list in its place, and comments. Try them in [tickets.html](examples/tickets.html).

## Pricing, billing and a cart

![Plans on a phone: a plan is chosen, the exact amount for today is shown and paid, a card is added and an invoice opens. Then a print is added to a cart and paid for.](docs/billing.gif)

If your product takes payments, these screens are ready: plans, adding a card, the default card, removing a card, invoices and receipts, changing and canceling, and a cart with checkout. They look like your product, and Stripe works behind them. The server file is included, so connecting it is one route, four settings and a webhook. [How to connect it](skills/unshout/references/billing.md).

Card numbers go straight to Stripe, in fields that wear your design. The one thing you cannot restyle is the approval window of the bank.

[connections.html](examples/connections.html) shows dropdowns that fill themselves from Airtable. Try [settings.html](examples/settings.html), with a full account area, [pricing.html](examples/pricing.html) and [shop.html](examples/shop.html). They run on sample data, with the real card fields of Stripe in test mode. Run `npm run examples` and open the address it prints.

## New features keep the design

After a redesign, the skill leaves a `DESIGN.md` and a short note in your project. From then on, every feature you ask for comes out in the same look, also when you do not mention design.

## Light and dark, always both

![Three phone screens made with the skill: an account page in light mode, a full sidebar, and the account page in dark mode.](docs/cover.png)

## Some of the rules

| Rule | Why |
| --- | --- |
| Screen titles are small and sit in the top row | The content should be the biggest thing on the screen |
| Account and settings open over the app, not as a page | A side trip should not feel like a new site |
| Titles, cards and buttons start on one line | A few pixels to the side already look careless |
| Text in a button is always one line | Two lines look broken |
| A time filter has four or five periods that fit the screen, and exact dates | A long list is work, and "Last 30 days" alone is not enough |
| Summary cards open over time in one chart | A number alone does not say if things are good |
| Every table column can be filtered | People look for a few rows, not for all of them |
| A part designed once is used on every page | A date control that took hours should not be made again for the next page |
| A filter changes every number on the screen | One old number makes the whole screen wrong |
| Text has six sizes at most, from one table | Many sizes make nothing look important |
| A heading sits closer to its own text than to what is above it | Space shows what belongs together |
| A search field and the buttons beside it share one shape | Mixed shapes look like parts of different products |
| Files are added by pressing, and on a computer also by dragging | People expect both, and a phone has nothing to drag |
| On a phone, a few main places are tabs. Many are a full sidebar | A small floating menu hides them and looks empty |
| The logo moves, with an idea from the product | It is part of the design |
| Never a popup on top of a popup | People lose their place |
| Cards in a group have the same number of text lines | One long card breaks the row |
| No word or two alone on the last line | It looks like a mistake |
| One accent color, chosen for the product | Not the default purple |
| Explanations open on hover, not as a question mark on every row | A column of question marks is noise |
| Paying looks like your product | A sudden change of look costs trust |
| Integrations list their tables and sheets, nobody types a name or an ID | The service already knows them |
| Saved cards and addresses are offered first | Nobody should type the same thing twice |
| On a phone, a few gestures are felt | A switch, a long press and a payment. Never every button |
| Light and dark mode, always both | People already chose one |
| Hebrew runs right to left, the logo stays in place | Translating is not mirroring |
| On Apple devices, real system components | An imitation always feels off, and is slower |
| A press is answered at once, and the content loads after | A beautiful panel that opens late feels broken |

All of them are in [core.md](skills/unshout/references/core.md), with ways to check them. Another 70 short ones, about habits that make a screen look generated, are in [ai-tells.md](skills/unshout/references/ai-tells.md).

## Check any page

```bash
npm install playwright-core
node skills/unshout/scripts/check.mjs http://localhost:3000
```

It opens the page at five widths, in light and dark mode. Add `--click "<selector>"` to check an open popup, `--filter "<selector>"` to find numbers that ignore a filter, or `--shots <folder>` to save screenshots. It needs Chrome. The exit code is 1 when there are errors, so it also fits in CI.

Give it all pages in one command, and it also finds parts that do not match, and a control such as "All repos" that was built again on another screen:

```bash
node skills/unshout/scripts/check.mjs http://localhost:3000/dashboard http://localhost:3000/reports
```

```
warning A45  Date control looks different here: 36px high, 6px corners, 14px Arial 400. On /dashboard: 44px high, 22px corners, 16px Arial 500
```

The pages open together, so six of them take about seven seconds. The checker also goes to another screen, refreshes, and reports when the person lands somewhere else.

A clean result means that nothing measurable is wrong. It does not mean that the design is good, so look at the screen too.

**When you replace a design,** compare it with the old one:

```bash
node skills/unshout/scripts/check.mjs new.html --before old.html --shots shots
```

It reports photos, logos, status colors, cards, actions and rows that disappeared, and saves both screens side by side. A bare screen has few faults, and it can still be worse than the one it replaced.

**When you keep a design** and only fix it, add `--fix`. Colors, fonts and other choices of the owner are then listed apart, and are not errors.

A page that still waits for its data after 10 seconds is reported as `LOAD`, and never as a clean result.

## See what changed

The skill photographs your screens before it touches them, and shows you the old and the new one in one picture, on a computer and on a phone. It does this for small fixes too, with a close look at the part that changed. You can also run it yourself:

```bash
node skills/unshout/scripts/compare.mjs before http://localhost:3000/orders --out pictures
# change the design, then
node skills/unshout/scripts/compare.mjs after --out pictures
```

`--only "<selector>"` shows one part from close, `--click "<selector>"` opens a menu first, and `--width 320` shows one width. For a phone app or a page behind a sign in, give it your own screenshots: `before old.png`, then `after new.png`.

## See the work while it happens

In Claude Code, a panel opens beside the chat when the skill starts. It shows the steps, how many problems were found and fixed on each page, and what each agent in the background is doing. `/unshout-progress` opens it again. It hears only the task list, the runs of the checker and the agents, changes none of them, and sends nothing anywhere. The panel comes with the plugin, and not with a copy of the skill folder.

When you install it, Claude Code may say that a hook "may approve or rewrite every tool call". It says so about every plugin with a panel, because it does not check what the code does. The whole panel is in [`hooks`](hooks), three short files that you can read first.

Three screens or more are fixed by several agents at the same time, each on its own files.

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

The code is TypeScript, with one small file for each part and each group of checks:

| Folder | What is in it |
|---|---|
| `src/starter` | The basic parts. Each one has its behavior and its styles side by side, such as `select.ts` and `select.css` |
| `src/data` | The chart, the summary cards and the table |
| `src/chat` | The chat: message box, steps, answers, replies |
| `src/billing`, `src/shop`, `src/server` | Pricing, billing, the cart, and the server side for Stripe |
| `hooks`, `types` | The progress panel for Claude Code |
| `src/checker` | The checker. The checks themselves are in `page/rules`, grouped by subject |
| `skills/unshout` | What people install. The rules are written here, and `assets` and `scripts` are built from `src` |

```bash
npm install
npm run build   # after a change in src
npm run check   # style, types, an up to date build, and the tests
claude plugin test .   # the progress panel, on a copy without the `test` folder
```

You need Node 22.18 or newer, and Chrome. The tests use a real browser and the real logo services. One more test goes through a real Stripe sandbox, and runs only when `STRIPE_SANDBOX_KEY` is set. GitHub runs all of them except the two that download logos, because SVGL refuses requests from servers.

## License and credit

Code is MIT and text is CC BY 4.0, see [LICENSE.md](LICENSE.md). Parts of the text are adapted and reworded from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Some rule topics come from the video series [How to unslop your UI](https://x.com/gkurttech/status/2136014514784989589) by Gokhan Kurt ([@gkurttech](https://x.com/gkurttech)). They were read through two MIT summaries, [unslop-your-ui-skill](https://github.com/andreasviner/unslop-your-ui-skill) and [unslop-your-ui](https://github.com/yanlkm/unslop-your-ui). This project is not affiliated with or endorsed by any of them. Icons are from [Phosphor](https://phosphoricons.com).
