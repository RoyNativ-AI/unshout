# Component states and starting values

Use the project's own values first. These fill the gaps.

| Component | Starting values |
| --- | --- |
| Separate input | 48 tall, side padding 16, thin border, visible focus, text at least 16px on phones so iPhones do not zoom in |
| Form row | at least 56 tall, grey label and value in two aligned columns, side padding 20, inside one card with radius 20 |
| Small button in a row | 36 tall with a tap area of 44, side padding 14, quiet grey fill |
| Button | 44 tall, 48 at the bottom of a phone sheet, 8 between stacked buttons, side padding 16 to 20, same height as neighbours, full width on a phone, at most 320 wide on a computer |
| Dropdown panel | exactly as wide as its field, 8 below it, options 44 tall, padding 6, scrolls after about 7 options |
| Bottom sheet | 8 away from the screen edges, corners 32, grab handle, header stays while content scrolls, respects the safe area, at most 92% of the screen height |
| Dialog on desktop | radius 32, at most 480 wide for simple content |
| Status badge | 12 to 13px text in a dark shade on a soft tint of the same color, real states only |
| Text colors for status on white | green `#166534`, red `#b91c1c`, amber `#92400e` |

## Surfaces
Use the tokens by position, not by how light they look: `--bg` is the page, `--surface` is a card on the page, `--raised` is a sheet or menu above it, and `--hover` and `--selected` mark a row on any of them. Never put `--surface` on `--raised`: in dark mode it looks like a hole.

## Check every state
- **Time range:** ready period, exact dates, one day, two months, days that are off, exact hours.
- **Plus button:** closed, menu open, row pressed, a source that is missing.
- **File upload:** empty, file over the page, file over the area, added, uploading, failed, wrong type, too large.
- **Tall sheet (settings, account):** first screen, deeper screen, going back, scrolled under the title, wide screen.
- **Switch:** on, off, keyboard focus, saving failed and returned.
- **Dropdown:** closed, open, hover, keyboard focus, selected, disabled, long list, long label, empty, loading.
- **Chart:** first look, new period, touched, read with the keyboard, one point, no data, loading.
- **Table:** cell chosen, editing, wrong value, sorted, filtered, nothing found, grouped, rows chosen, scrolled sideways on a phone, open record.
- **Hint:** hover, keyboard focus, near the edge of the screen, and its place on a phone.
- **Plans:** month, year, current plan, signed out, one plan.
- **Billing:** free, active, trial, payment failed, ending, no cards, many invoices, card declined, bank approval.
- **Cart:** empty, one item, many items, the most allowed, no connection, payment failed, paid.
- **Form field:** empty, filled, focused, error with what to do next, disabled with a reason.
- **Screen:** loading, empty, error, one item, many items, very long text.

## Behavior
- A dragged sheet follows the finger and settles by its release speed. Escape, the close button and a tap outside also close it.
- Focus moves into an open sheet or menu and returns to the trigger on close.
- Keyboard focus is never hidden behind a floating bar. Add scroll padding equal to the bar.
