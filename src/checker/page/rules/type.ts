import type { Page } from "../../types.ts";
import { describe, isDecorative, isLanding, lineCount, ownText } from "../dom.ts";

const HEADINGS = "h1, h2, h3, h4, h5, h6";
const LARGE = 24;

const sizeOf = (element: Element) => parseFloat(getComputedStyle(element).fontSize);
const levelOf = (heading: Element) => Number(heading.localName[1]);
const textIn = (visible: HTMLElement[]) =>
  visible.filter(
    (element) => ownText(element) && sizeOf(element) > 0 && !isDecorative(element) && !element.closest("svg, pre, code, kbd, samp"),
  );

export function checkFontFamilies({ visible, add }: Page) {
  const MAX_FAMILIES = 2;
  const MONO = /mono|courier|consolas|menlo/i;
  const HEBREW = /\p{Script=Hebrew}/u; // has its own family, see A9
  const families = new Set<string>();
  for (const element of textIn(visible)) {
    const family = getComputedStyle(element).fontFamily.split(",")[0].replace(/["']/g, "").trim();
    if (!MONO.test(family) && !HEBREW.test(ownText(element))) families.add(family);
  }
  if (families.size > MAX_FAMILIES) {
    add("warning", "A9", document.body, `${families.size} font families on one page: ${[...families].join(", ")}`);
  }
}

export function checkTextSizes({ visible, add }: Page) {
  const MIN_SIZE = 12;
  const MAX_SIZES = isLanding() ? 8 : 6;
  const sizes = new Set<number>();
  const popup = visible.findLast((element) => element.matches("dialog:modal, [aria-modal='true']"));
  for (const element of textIn(visible).filter((item) => !popup || popup.contains(item))) {
    const size = sizeOf(element);
    sizes.add(Math.round(size));
    if (size < MIN_SIZE) add("error", "A43", element, `Text of ${Number(size.toFixed(1))}px is too small, use at least ${MIN_SIZE}px`);
  }
  if (sizes.size > MAX_SIZES) {
    const list = [...sizes].sort((a, b) => a - b).join(", ");
    add("warning", "A43", document.body, `${sizes.size} text sizes on one page (${list}), use at most ${MAX_SIZES}`);
  }
}

// A popup has its own headings, so each one is compared only with the others in the same layer.
export function checkHeadingOrder({ visible, add }: Page) {
  const MAX_SCREEN_TITLE = 18; // an app screen has a small title in its top row, see A37
  const layerOf = (element: Element) => element.closest("dialog, [role='dialog'], [role='alertdialog'], [popover]");
  const previousIn = new Map<Element | null, HTMLElement>();
  for (const heading of visible.filter((element) => element.matches(HEADINGS))) {
    const previous = previousIn.get(layerOf(heading));
    previousIn.set(layerOf(heading), heading);
    if (!previous || levelOf(heading) <= levelOf(previous)) continue;
    if (levelOf(heading) > levelOf(previous) + 1) {
      add("warning", "A43", heading, `The heading jumps from ${previous.localName} to ${heading.localName}`);
    }
    const isScreenTitle = previous.localName === "h1" && sizeOf(previous) <= MAX_SCREEN_TITLE;
    if (!isScreenTitle && sizeOf(heading) > sizeOf(previous)) {
      add("error", "A43", heading, `This heading is larger than the one above it in rank, ${describe(previous)}`);
    }
  }
}

export function checkLineHeight({ visible, add }: Page) {
  const MIN_FOR_READING = 1.35;
  const MAX_FOR_LARGE = 1.35;
  for (const element of textIn(visible)) {
    const size = sizeOf(element);
    const lineHeight = parseFloat(getComputedStyle(element).lineHeight) / size; // NaN when it is "normal"
    const isLarge = size >= LARGE;
    if (!(isLarge ? lineHeight > MAX_FOR_LARGE : lineHeight < MIN_FOR_READING)) continue;
    if (lineCount(element) < (isLarge ? 2 : 3)) continue;
    const advice = isLarge ? "too loose for large text, use 1.05 to 1.25" : "too tight to read, use about 1.5";
    add("warning", "A43", element, `Line height ${lineHeight.toFixed(2)} is ${advice}`);
  }
}

export function checkLineLength({ isPhone, visible, add }: Page) {
  const MAX_CHARACTERS = 85; // the rule is 75, and an average line is a little shorter than the longest one
  if (isPhone) return;
  for (const paragraph of visible.filter(
    (element) => element.localName === "p" && !isDecorative(element) && !element.closest("[role='log']"),
  )) {
    const lines = lineCount(paragraph);
    const perLine = Math.round(paragraph.innerText.trim().length / lines);
    if (lines > 1 && perLine > MAX_CHARACTERS) add("warning", "D15", paragraph, `About ${perLine} characters in a line, keep it under 75`);
  }
}

export function checkHeadingSpace({ visible, add }: Page) {
  const seen = new Set<Element>(visible);
  for (const heading of visible.filter((element) => element.matches(HEADINGS))) {
    const [before, after] = [heading.previousElementSibling, heading.nextElementSibling];
    if (!before || !after || !seen.has(before) || !seen.has(after) || before.matches(HEADINGS)) continue;
    const box = heading.getBoundingClientRect();
    const above = box.top - before.getBoundingClientRect().bottom;
    const below = after.getBoundingClientRect().top - box.bottom;
    if (above < 0 || below < 0) continue; // side by side, or one over the other
    const isSmallLabel = sizeOf(before) < sizeOf(heading) && lineCount(before) === 1 && above < 16;
    if (above <= below && below > 0 && !isSmallLabel) {
      add(
        "warning",
        "A44",
        heading,
        `${Math.round(above)}px above and ${Math.round(below)}px below, a heading sits closer to its own text`,
      );
    }
  }
}

// A landing page speaks to people who do not know the product, so it is larger and bolder than an app
export function checkLandingScale({ isPhone, visible, add }: Page) {
  const LEAST = isPhone ? { headline: 32, section: 24 } : { headline: 52, section: 32 };
  if (!isLanding() || (!isPhone && innerWidth < 1200)) return;
  const headline = visible.find((element) => element.localName === "h1");
  const sections = visible.filter((element) => element.localName === "h2" && !element.closest("dialog, article, li"));
  if (headline && sizeOf(headline) < LEAST.headline)
    add("warning", "A76", headline, `The headline of a landing page is ${sizeOf(headline)}px, use at least ${LEAST.headline}`);
  const largest = Math.max(...sections.map(sizeOf));
  if (sections.length && largest < LEAST.section)
    add("warning", "A76", sections[0], `The titles of the sections are ${largest}px, use at least ${LEAST.section}`);
}
