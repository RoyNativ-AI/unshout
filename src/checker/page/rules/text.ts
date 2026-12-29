import type { Page } from "../../types.ts";
import { backdropOf, blend, luminance, toRgba } from "../color.ts";
import { isDecorative, isLanding, isVisible, lineCount, ownText, wordBoxes } from "../dom.ts";

export function checkLastLines({ visible, add }: Page) {
  const MIN_WORDS = 4;
  const MAX_LINES = 4;
  const SHORT_END = 0.4; // of the longest line
  for (const element of visible) {
    if (!element.matches("h1, h2, h3, h4, h5, h6, p") && !(ownText(element) && getComputedStyle(element).display === "block")) continue;
    if (isDecorative(element)) continue;
    const words = wordBoxes(element);
    if (words.length < MIN_WORDS || lineCount(element) > MAX_LINES) continue;
    const [previous, last] = words.slice(-2);
    if ((last.top + last.bottom) / 2 > previous.bottom) {
      const isSmallest = innerWidth < 350 && !element.matches("h1, h2, h3, h4, h5, h6"); // few phones are that narrow
      add(isSmallest ? "warning" : "error", "A19", element, "The last line is a single word");
      continue;
    }
    const isOnLastLine = ({ bottom }: DOMRect) => bottom > (last.top + last.bottom) / 2;
    const widthOf = (boxes: DOMRect[]) => Math.max(...boxes.map(({ right }) => right)) - Math.min(...boxes.map(({ left }) => left));
    const ending = words.filter(isOnLastLine);
    if (ending.length < words.length && widthOf(ending) < widthOf(words) * SHORT_END)
      add("warning", "A19", element, "The last line has only a few short words, use fewer words so it fits, or more so it fills the line");
  }
}

export function checkText({ visible, add }: Page) {
  for (const element of visible) {
    const text = ownText(element);
    if (!text || isDecorative(element)) continue;
    const style = getComputedStyle(element);
    const size = parseFloat(style.fontSize);
    if (/\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/u.test(text)) add("error", "C17", element, "Emoji in the interface");
    const isUppercase = style.textTransform === "uppercase" || (/\p{Lu}{2,}.*\s.*\p{Lu}{2,}/u.test(text) && !/\p{Ll}/u.test(text));
    if (isUppercase && parseFloat(style.letterSpacing) > size * 0.04) {
      add("error", "C3", element, "Uppercase label with wide letter spacing");
    }
    if (element.closest(":disabled, [aria-disabled='true']")) continue;
    const backdrop = backdropOf(element);
    if (!backdrop) continue;
    const ink = blend(toRgba(style.color), backdrop);
    const [light, dark] = [luminance(ink), luminance(backdrop)].sort((a, b) => b - a);
    const contrast = (light + 0.05) / (dark + 0.05);
    const isLarge = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    const needed = isLarge ? 3 : 4.5;
    if (contrast < needed) add("error", "C15", element, `Text contrast is ${contrast.toFixed(2)}, it needs ${needed}`);
  }
}

export function checkDashes({ visible, add }: Page) {
  const LONG_DASH = /[\u2013\u2014]/;
  if (LONG_DASH.test(document.title)) add("error", "A20", document.documentElement, "Long dash in the page title");
  for (const element of visible) {
    if (LONG_DASH.test(ownText(element)) || LONG_DASH.test(element.getAttribute("placeholder") ?? "")) {
      add("error", "A20", element, "Long dash in the text, use a period, a comma or a regular hyphen");
    }
  }
}

export function checkHypeWords({ visible, add }: Page) {
  const HYPE =
    /\b(supercharg\w*|seamless(ly)?|effortless(ly)?|unleash\w*|revolutioni[sz]\w*|game-changing|cutting-edge|next-generation|world-class|state-of-the-art|ai-powered)\b/i;
  for (const element of visible) {
    const word = ownText(element).match(HYPE)?.[0];
    if (word && !element.closest("blockquote, pre, code")) add("warning", "C8", element, `Hype word "${word}", say what the product does`);
  }
}

export function checkHeadline({ isPhone, visible, add }: Page) {
  if (!isPhone) return;
  for (const heading of visible.filter((element) => element.localName === "h1")) {
    const splitOnPurpose = [...heading.children].some((child) => child.localName === "br" || getComputedStyle(child).display === "block");
    const isTwoSentences = /[.!?] \S.*[.!?]?$/s.test(heading.innerText.trim());
    const lines = lineCount(heading);
    const most = isLanding() ? 3 : splitOnPurpose || isTwoSentences ? 2 : 1;
    if (lines > most) add("warning", "A30", heading, `The main heading takes ${lines} lines, use fewer words`);
  }
}

export function checkOneLineLabels({ visible, add }: Page) {
  const looksLikeButton = (link: Element) => {
    const { display, borderTopWidth, backgroundColor } = getComputedStyle(link);
    return display !== "inline" && (parseFloat(borderTopWidth) > 0 || !/^(transparent|rgba\(.*, 0\))$/.test(backgroundColor));
  };
  const hasOwnText = (element: Element) =>
    [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim()));
  // A row that can be pressed, or a question that opens its answer, holds content and not the name of an action
  const isContent = (control: HTMLElement, text: HTMLElement) => {
    const range = document.createRange();
    const first = [...text.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
    if (first) range.selectNodeContents(first);
    const { bottom } = range.getClientRects()[0] ?? text.getBoundingClientRect();
    const hasSecondLine = [...control.querySelectorAll("*")].some(
      (element) =>
        element !== text &&
        ownText(element) &&
        isVisible(element) &&
        (getComputedStyle(element).display !== "inline" || element.previousElementSibling === text) &&
        element.getBoundingClientRect().top >= bottom - 2,
    );
    return hasSecondLine || /[?\u061f]$/.test(control.innerText.trim());
  };
  const isCut = (element: Element) => getComputedStyle(element).overflowX !== "visible" && element.scrollWidth > element.clientWidth + 1;
  for (const control of visible) {
    const isLabel =
      control.matches("button, [role='button'], [role='tab'], label") || (control.localName === "a" && looksLikeButton(control));
    if (!isLabel) continue;
    // In a card that can be pressed, only the title counts. The description may wrap.
    const text = [control, ...control.querySelectorAll<HTMLElement>("*")].find(
      (element) => !element.closest("select, svg") && hasOwnText(element) && isVisible(element),
    );
    if (!text) continue;
    const lines = lineCount(text);
    if (lines > 1 && isContent(control, text)) continue;
    if (lines > 1) add("error", "A32", control, `The text takes ${lines} lines, use fewer words or give it more room`);
    // A dropdown shows a value chosen by the user, which may be long.
    else if (!control.matches("[aria-haspopup], [role='combobox']") && (isCut(text) || isCut(control)))
      add("error", "A32", control, "The text is cut off, use fewer words or give it more room");
  }
}

// Sections that wait for a scroll script stay invisible when the script is slow, blocked or removed.
export function checkHiddenSections({ add }: Page) {
  for (const element of document.body.querySelectorAll<HTMLElement>("*")) {
    const style = getComputedStyle(element);
    if (style.opacity !== "0" || !["static", "relative"].includes(style.position)) continue;
    if (element.closest("dialog, [popover], [aria-hidden='true'], svg, label")) continue;
    const isSection = element.getBoundingClientRect().height > 60 && element.innerText?.trim();
    if (isSection) add("error", "C53", element, "Content is invisible until a script fades it in");
  }
}
