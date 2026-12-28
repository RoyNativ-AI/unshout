# UI basics

General best practice, in our own words. [core.md](core.md) wins on any conflict. Sizes and states are in [components.md](components.md).

## Orientation
- D1. The user can always tell where they are, what is selected and how to go back.
- D2. One main action per screen, in the place people expect it.
- D3. Familiar beats clever. Use the pattern people know from the platform and the same word for the same thing everywhere.
- D4. Show the options. Do not make people remember something from an earlier screen or guess what an icon means.
- D5. The most important thing is the largest or has the most space around it. Squint: it should still stand out.

## Feedback and safety
- D6. Every tap gets a visible answer within 0.1s, even when the result takes longer.
- D7. Up to 1s needs no loader. After that show progress, and for long work let people leave and come back.
- D8. Prefer undo to "Are you sure?". Ask only before something that cannot be undone, and name it: `Delete project`, not `OK`.
- D9. Never lose what the user typed: not after an error, a refresh or going back.
- D10. Pressing a button twice does not do the action twice.

## Forms
- D11. Ask only for what is needed now. One column, in a logical order.
- D12. Every field has a label that stays visible while typing. A placeholder is an example, not a label.
- D13. Check a field when the user leaves it, not on each letter. The error sits next to the field, in space that was already reserved. Otherwise the page moves and the tap on Save misses.
- D14. Use the right keyboard, autofill and paste, including for passwords and codes.

## Reading
- D15. Text lines are 45 to 75 characters. Body text is at least 16px on phones.
- D16. Left aligned in English, right aligned in Hebrew. Center only a few short lines.
- D17. Links look like links, and buttons look like buttons.

## Everyone can use it
- D18. Everything works with a keyboard, in a logical order, with a focus ring of at least 2px and 3:1 contrast.
- D19. Every button, field and meaningful image has a name for screen readers. Decorative images have an empty `alt`.
- D20. Color is never the only sign. Add a word or an icon.
- D21. Text has 4.5:1 contrast. Icons and field borders needed to understand the control have 3:1.
- D22. Pages can be zoomed, and text can grow without being cut.
- D23. Anything that moves by itself for more than 5 seconds can be paused.

## Speed and stability
- D24. Nothing jumps while loading. Reserve the size of images, ads and late buttons.
- D25. The page answers a tap within 200ms on an ordinary phone, and its layout shift score stays under 0.1.
- D26. If the real layout is known, use a still grey outline of it while loading. Otherwise use a small spinner.

Sources: [Nielsen's ten heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/), [animation duration](https://www.nngroup.com/articles/animation-duration/), [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [INP](https://web.dev/articles/inp), [CLS](https://web.dev/articles/cls).
