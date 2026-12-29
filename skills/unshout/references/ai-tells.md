# AI tells to remove

Adapted and reworded from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed to fit [core.md](core.md), which wins on any conflict.

## Labels and badges
- C1. A label exists only when the content is unclear without it. No small label above every heading.
- C2. No `NEW`, `PRO`, `BETA` or `AI` badges unless the user needs that fact to act. Then use quiet text.
- C3. No uppercase, wide-spaced labels. Use sentence case.
- C4. Counts and plan names are plain text, not pills. Pills are for real states, like Paid or Failed. A level or a state in a list is one, and it gets its badge (A74).
- C5. Never say the same thing twice through a label, a heading and an icon.

## Copy
- C6. No greeting headline on working screens. The title names the page or the period.
- C7. No exclamation marks. No period at the end of labels, buttons and headings.
- C8. No hype words: supercharge, seamless, unlock, effortless, elevate, unleash, empower, streamline, revolutionary, cutting-edge, next-generation, world-class, AI-powered. Delete the word. If nothing is left, say what the product does.
- C9. A headline that fits another product after swapping the name gets rewritten.
- C10. Placeholders are short: `Search`, not `Search anything you want...`.
- C11. A change says compared to what: `+12% vs last month`.
- C12. Never invent customers, ratings, logos, quotes or results. Mark the gap or remove the section.

## Color and surfaces
- C13. No purple to blue look, glowing borders, colored shadows or glass tinted with color.
- C14. The accent marks one thing. When everything is highlighted, nothing is.
- C15. Text uses three tones at most, and small text reaches 4.5:1 contrast.
- C16. Green, red and amber appear only when they mean something. A level in a list does, and keeps its color (A74).

## Icons
- C17. No emoji as icons, bullets or decoration.
- C18. No sparkle icon for AI features.
- C19. One icon set, one line weight, aligned in one column. See A28.
- C20. Remove an icon that adds nothing to its text, such as one on every card title. Menus and lists are different, see A29.

## Type and numbers
- C21. No extra-bold headings. Size and color carry the hierarchy.
- C22. Few sizes, see A43, and at most three weights on a screen. No italic for emphasis.
- C23. Numbers share one format, with equal-width digits in columns.

## Spacing and layout
- C24. Spacing moves in steps of 4px. No random values.
- C25. Space inside a group is smaller than the space between groups. See A44.
- C26. The same thing has the same size: rows, gaps, paddings, buttons.
- C27. Inner corner radius equals the outer radius minus the padding between them.
- C28. No row of three identical feature cards with an icon, a title and a vague line as the automatic answer.
- C29. No hero made of a badge, a headline, two buttons, avatars and stars. One message and one main action.

## Charts and data
- C30. One main chart per screen, with one highlighted series and the rest in grey. It can switch between the summary cards (A40).
- C31. No small charts added to every number. A number, its label and its change are enough.
- C32. Sample data looks real and is internally consistent.

## Motion
- C33. No pulsing, floating, shimmer or parallax.
- C34. No growing or lifting cards on hover. A small color change is enough.
- C35. Motion is short, uses one easing curve and honors reduced motion. A dragged sheet follows the finger instead.

## Process
- C36. List the problems and agree on a direction before changing a screen.
- C37. Fix only what is wrong. Do not redesign a good screen to make it different.
- C38. Do not replace removed decoration with new decoration.
- C39. Keep the product's features, content and real brand.
- C40. Check every state, not just the default: open, focused, error, loading, empty, disabled.

## From "How to unslop your UI"
The topics below come from the video series by Gokhan Kurt ([@gkurttech](https://x.com/gkurttech)), in our own words. Only what the rules above did not already cover is listed.

**Surfaces**
- C41. No colored stripe on the side of a card or message. It is fine for a quote, such as the source inside a comment (A73), a code change or the selected item in a menu.
- C42. Few borders. Remove them from the inside out: values first, then rows, then groups. Space and one surface are enough.
- C43. No grid or dot pattern behind the page. It belongs on a drawing canvas, a map or a chart.
- C44. No drawn stand-in for a photo, such as a face or a dish made of shapes. Use a real photo with the right to use it, or a plain grey area until there is one. An explanation in the style of A12 is not a photo.

**Words and signs**
- C45. No arrow at the end of a button, such as `Start →`. An arrow stays on a row that opens a screen, on Next and Back, and on a link that leaves the site.
- C46. Number things only when the order matters. If two items can trade places, they get no `01` and `02`.
- C47. Use the words customers use, not names from the code or the database. `Waiting for payment`, not `PENDING_CAPTURE`.
- C48. No unusual signs, such as a paragraph mark or a middle dot between words, when a comma or a new line does the job.
- C49. Dates, hours and money are written one way in the whole product. Do not mix `3/11`, `Nov 3` and `2026-11-03`.

**Behavior**
- C50. If a row opens something, the whole row can be pressed, and it changes color a little under the pointer.
- C51. A green "live" dot appears only when real data says that something is live right now.
- C52. No message that repeats what is already visible. If the switch moved, do not also say `Saved`. Show a message to offer Undo, for an error, or when the result is somewhere else.
- C53. Content does not fade in while scrolling. It is simply there. Motion answers an action.
- C54. The scroll bar is thin, matches the light or dark mode, and has a place of its own, so the page does not move sideways when it appears.

**One product**
- C55. Pages share one width, one side padding and one place for the title. Set it once in the layout. A map, a board or a sign in screen may differ.
- C56. Before adding a pattern, look at how three real products of the same kind do it.
- C57. When the screen seems finished, go over it once more only to delete. Ask about each item: who acts on it here, is it already on the screen, is it the same in every row, would anyone miss it within a week? Do not fill the space that opens. A filter or a button that works is not deleted without asking, and photos, logos and status colors are content (A70).

**Loading and saving**
- C58. "Not loaded yet" and "nothing here" are two different states. `No messages yet` appears only after the answer arrived and it was empty.
- C59. One loading state for the whole area, in the shape of the real rows. Nothing is shown for a wait under 200ms, and a refresh keeps the old content on the screen.
- C60. A button keeps its width while it changes to `Saving`. Hover and selection change color, never size or weight, so nothing moves.
- C61. If saving failed, the control returns to its real state and the reason is beside it. Say only what is known. Never guess a cause, and say `You were not charged` only when that was checked. The button offers the way out, such as `Try another card`.

**Choosing the control**
- C62. A change that works at once is a switch. A change that waits for Save is a checkbox. Two to four choices are all visible, and more go in a dropdown. The same kind of setting always gets the same control.
- C63. The main button follows the state. A draft shows `Send invoice`. Once it was sent, that is no longer the main action.
- C64. A button that uses AI says what will happen and to what, such as `Shorten reply`, not `Improve`. The user sees the result before it replaces their text, and can go back.
- C65. Selection has a sign of its own that stays. Hover is not selection, and on a phone it does not exist.

**Numbers and money**
- C66. Numbers in a table line up at the end of the column, together with their header and total. Order numbers, phone numbers and years are not amounts and stay at the start.
- C67. The full price, with every fee, sits right above the pay button or inside it.
- C68. Numbers shown in a demo are marked as sample data. Never add precision that is not there: `1.4k` does not become `1,400.00`.
- C69. A date without an hour stays the same day in every time zone.

**Search**
- C70. When nothing is found, repeat what was searched and offer a way on, such as clearing a filter.
