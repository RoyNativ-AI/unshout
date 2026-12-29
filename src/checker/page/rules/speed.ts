import type { Page } from "../../types.ts";

// Changing one of these makes the browser measure the whole page again, on every frame
const LAYOUT = /^(all|width|height|(min|max)-(width|height)|top|right|bottom|left|inset.*|margin.*|padding.*|font-size|grid-template.*)$/;

export function checkSlowMotion({ visible, add }: Page) {
  for (const element of visible) {
    const { transitionProperty, transitionDuration } = getComputedStyle(element);
    const durations = transitionDuration.split(", ").map(parseFloat);
    const slow = transitionProperty.split(", ").filter((name, i) => LAYOUT.test(name) && durations[i % durations.length] > 0);
    if (slow.length) add("warning", "A47", element, `Animates ${slow.join(", ")}, use transform or opacity so it stays smooth`);
  }
}

export function checkGlassCount({ visible, add }: Page) {
  const MAX_GLASS = 6;
  const onScreen = visible.filter((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return getComputedStyle(element).backdropFilter !== "none" && bottom > 0 && top < innerHeight;
  });
  if (onScreen.length > MAX_GLASS) {
    add(
      "warning",
      "A47",
      document.body,
      `${onScreen.length} glass surfaces at once, each one is drawn again while scrolling. Use at most ${MAX_GLASS}`,
    );
  }
}
