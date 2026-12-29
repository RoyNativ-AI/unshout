import type { Page } from "../../types.ts";
import { toRgba } from "../color.ts";
import { isDecorative, isVisible, lineCount, ownText, wordBoxes } from "../dom.ts";

export function checkOverflow({ visible, add }: Page) {
  const limit = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth <= limit + 1) return;
  const clipped = (element: Element) => {
    for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
      if (getComputedStyle(node).overflowX !== "visible") return true;
    }
    return false;
  };
  const wide = visible.filter((element) => element.getBoundingClientRect().right > limit + 1 && !clipped(element));
  // Other elements stretch along with the one that causes it, so name only the innermost one that reaches furthest.
  const reach = (element: Element) => element.getBoundingClientRect().right;
  const furthest = Math.max(...wide.map(reach));
  const cause = wide
    .filter((element) => reach(element) > furthest - 1)
    .findLast((element) => getComputedStyle(element).position !== "fixed");
  add("error", "A2", cause ?? document.body, "The page scrolls sideways because this is wider than the screen");
}

const isPainted = (element: Element) => {
  const style = getComputedStyle(element);
  return (
    toRgba(style.backgroundColor)[3] > 0.02 ||
    style.backgroundImage !== "none" ||
    (parseFloat(style.borderTopWidth) > 0 && parseFloat(style.borderLeftWidth) > 0 && toRgba(style.borderLeftColor)[3] > 0.02)
  );
};

// A box that hides what is too wide also hides the end of a sentence, and the page does not scroll to show it
export function checkCutText({ visible, add }: Page) {
  const OUTSIDE = 4; // pixels
  const limit = document.documentElement.clientWidth;
  const isOut = ({ left, right }: DOMRect) => (left < -OUTSIDE && right > 0) || (right > limit + OUTSIDE && left < limit);
  const cut = visible.filter((element) => {
    const isControl = element.matches("button, input, select, textarea, a") && isPainted(element);
    if ((!ownText(element) && !isControl) || isDecorative(element)) return false;
    if (!(isControl && isOut(element.getBoundingClientRect())) && !wordBoxes(element).some(isOut)) return false;
    for (let node: Element | null = element; node && node !== document.documentElement; node = node.parentElement) {
      const { overflowX, position, animationName } = getComputedStyle(node);
      if (/auto|scroll/.test(overflowX) || position === "fixed" || animationName !== "none") return false; // it can be moved into view
    }
    return true;
  });
  if (document.documentElement.scrollWidth <= limit + 1 && cut.length)
    add(
      "error",
      "A2",
      cut[0],
      `This is cut at the edge of the screen${cut.length > 1 ? `, here and in ${cut.length - 1} more places` : ""}`,
    );
}

export function checkCards({ visible, add }: Page) {
  const headingsAndText = "h1, h2, h3, h4, h5, h6, p";
  const textsIn = (card: Element) => {
    const texts = [...card.querySelectorAll(headingsAndText)].filter(isVisible);
    return texts.length || !card.matches("button, a") || !(card as HTMLElement).innerText.trim() ? texts : [card];
  };
  for (const parent of visible) {
    const { display } = getComputedStyle(parent);
    if ((!/grid|flex/.test(display) && !parent.matches("ul, ol")) || parent.closest("nav")) continue;
    const texts = [...parent.children]
      .filter((child) => isVisible(child) && !child.matches("article")) // what people wrote has its own length
      .map(textsIn)
      .filter((list) => list.length > 0);
    if (texts.length < 2) continue;
    const shape = (list: Element[]) => list.map((element) => element.localName).join();
    if (texts.some((list) => shape(list) !== shape(texts[0]))) continue;
    texts[0].forEach((first, index) => {
      const counts = texts.map((list) => lineCount(list[index]));
      if (new Set(counts).size > 1) {
        // Under each other they still read well, beside each other they do not
        const isPile = new Set(texts.map((list) => Math.round(list[0].getBoundingClientRect().left))).size === 1;
        add(
          isPile ? "warning" : "error",
          "A5",
          first,
          `Matching text in ${texts.length} sibling cards has different line counts: ${counts.join(", ")}`,
        );
      }
    });
  }
}

export function checkRows({ visible, add }: Page) {
  for (const list of visible.filter((element) => element.matches("ul, ol"))) {
    const rows = [...list.children].filter(isVisible);
    const isRow = (item: Element) =>
      getComputedStyle(item).display === "flex" || (item.children.length === 1 && item.children[0].matches("button, a"));
    if (rows.length < 2 || !rows.every(isRow)) continue;
    const heights = rows.map((row) => Math.round(row.getBoundingClientRect().height));
    if (Math.max(...heights) - Math.min(...heights) > 4) add("warning", "B17", list, `Rows have different heights: ${heights.join(", ")}`);
  }
}

// The arrows at the end of rows, and the small icons there, stand on one line
export function checkRowEnds({ visible, add }: Page) {
  for (const list of visible.filter((element) => element.matches("ul, ol, [role='list']"))) {
    const isRtl = getComputedStyle(list).direction === "rtl";
    const ends = [...list.children].filter(isVisible).flatMap((item) => {
      const row = item.matches("button, a") ? item : (item.querySelector(":scope > button, :scope > a") ?? item);
      const last = [...row.children].filter(isVisible).at(-1);
      if (!last?.matches("svg") || last === row.children[0]) return [];
      const [box, area] = [last.getBoundingClientRect(), row.getBoundingClientRect()];
      return [{ last, gap: Math.round(isRtl ? box.left - area.left : area.right - box.right), width: area.width }];
    });
    const nearest = Math.min(...ends.map(({ gap }) => gap));
    const wrong = ends.find(({ gap }) => gap - nearest > 4);
    const isColumn = ends.every(({ width }) => Math.abs(width - ends[0].width) < 2);
    if (wrong && isColumn)
      add("error", "A38", wrong.last, `The arrow is ${wrong.gap}px from the end of its row, and ${nearest}px in the other rows`);
  }
}

// What a plan includes: a word or two on a second line makes the whole price list look untidy
export function checkPlanFeatures({ visible, add }: Page) {
  const PRICE = /[$€£₪]\s?\d|\d\s?[€₪]/;
  for (const list of visible.filter((element) => element.matches("ul"))) {
    const items = [...list.children].filter(isVisible);
    const card = list.closest("article, section, li, [class*='card'], [class*='plan']");
    if (items.length < 2 || !card || !PRICE.test(card.textContent ?? "")) continue;
    if (!items.every((item) => item.querySelector(":scope > svg, :scope > img") && !item.querySelector("button, a"))) continue;
    for (const item of items) {
      const range = document.createRange();
      range.selectNodeContents(item.querySelector(":scope > span") ?? item);
      const tops = new Set([...range.getClientRects()].filter(({ width }) => width > 0).map(({ top }) => Math.round(top / 6)));
      if (item.querySelector(":scope > span") && tops.size > 1)
        add("error", "A49", item, `A feature takes ${tops.size} lines, shorten it to one`);
    }
  }
}

// A logo over its name in the middle of a small tile
const isCenteredInside = (element: Element) => {
  const { alignItems, justifyItems, justifyContent, placeItems, flexDirection, display } = getComputedStyle(element);
  if (display.includes("grid")) return `${justifyItems} ${placeItems} ${justifyContent}`.includes("center");
  return (flexDirection.startsWith("column") ? alignItems : justifyContent) === "center";
};

// A list whose numbers are drawn with styles: the text follows its number, and not the line of the page
const hasNumberBefore = (element: Element) => {
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (!["none", "normal", '""'].includes(getComputedStyle(node, "::before").content)) return true;
    if (node.matches("li, section, main")) return false;
  }
  return false;
};

export function checkStartLine({ visible, add }: Page) {
  const popups = visible.filter((element) => element.matches("dialog[open], [popover]:popover-open, [role='dialog']"));
  const root = popups.at(-1) ?? document.body;
  const inside = visible.filter((element) => element !== root && root.contains(element));
  const isLoose = (element: Element) => {
    for (let node: Element | null = element; node && node !== root; node = node.parentElement) {
      if (["fixed", "sticky", "absolute"].includes(getComputedStyle(node).position)) return true;
    }
    return Boolean(element.closest("nav, [role='listbox'], [role='option'], [aria-pressed], [aria-current]"));
  };
  const wide = root.getBoundingClientRect().width * 0.6;
  const isFullWidth = (box: DOMRect) => box.left < 4 && box.right > innerWidth - 24;
  const painted = inside.filter((element) => isPainted(element) && !isFullWidth(element.getBoundingClientRect()));
  const surfaces = painted.filter((element) => {
    return (
      element.getBoundingClientRect().width >= wide &&
      !isLoose(element) &&
      !painted.some((other) => other !== element && other.contains(element))
    );
  });
  if (!surfaces.length) return;
  const range = document.createRange();
  for (const element of inside) {
    if (!ownText(element) || isLoose(element) || element.closest("button, [role='button'], svg, table")) continue;
    if (painted.some((box) => box.contains(element) || element.contains(box))) continue;
    const style = getComputedStyle(element);
    if (style.textAlign === "center" || (/flex|grid/.test(style.display) && isCenteredInside(element))) continue;
    range.selectNodeContents(element);
    const text = range.getBoundingClientRect();
    if (hasNumberBefore(element)) continue;
    const before = element.previousElementSibling?.getBoundingClientRect();
    if (before && before.width > 1 && before.bottom > text.top + 2 && before.top < text.bottom - 2) continue; // it follows an icon or a label in the same row
    const distance = (surface: Element) => {
      const box = surface.getBoundingClientRect();
      return Math.max(box.top - text.bottom, text.top - box.bottom, 0);
    };
    const box = surfaces.reduce((best, surface) => (distance(surface) < distance(best) ? surface : best)).getBoundingClientRect();
    const offset = style.direction === "rtl" ? box.right - text.right : text.left - box.left;
    const isCentered = Math.abs(text.left + text.right - box.left - box.right) < 12;
    if (!isCentered && Math.abs(offset) > 3 && Math.abs(offset) <= 32) {
      add("warning", "A38", element, `Starts ${Math.round(Math.abs(offset))}px beside the card next to it, both should start on one line`);
    }
  }
}

export function checkLonelyButtons({ visible, add }: Page) {
  for (const parent of visible) {
    const items = [...parent.children].filter(isVisible);
    if (items.length < 3 || !items.every((item) => item.matches("button, a, [role='button']"))) continue;
    const counts: number[] = [];
    let end = -Infinity;
    for (const { top, bottom } of items.map((item) => item.getBoundingClientRect()).sort((a, b) => a.top - b.top)) {
      if ((top + bottom) / 2 > end) counts.push(0);
      counts[counts.length - 1]++;
      end = Math.max(end, bottom);
    }
    if (counts.length > 1 && counts[0] > 1 && counts.at(-1) === 1) add("error", "A31", parent, "One button is left alone on the last line");
  }
}

export function checkRowOfControls({ visible, add }: Page) {
  const isField = (element: Element) =>
    element.matches("input:not([type=checkbox], [type=radio], [type=range], [type=file], [type=hidden]), select, .select-trigger");
  const isButton = (element: Element) => element.matches("button, .button, [role='button']") && !isField(element);
  const hasShape = (element: Element) => {
    const { borderTopWidth, borderTopColor, backgroundColor } = getComputedStyle(element);
    return (parseFloat(borderTopWidth) > 0 && toRgba(borderTopColor)[3] > 0.02) || toRgba(backgroundColor)[3] > 0.02;
  };
  const corner = (element: Element, box: DOMRect) =>
    Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, box.height / 2);
  for (const field of visible.filter((element) => isField(element) && hasShape(element))) {
    const holder = field.parentElement?.matches("label") ? field.parentElement : field; // a field with an icon sits in its label
    for (const other of [holder.previousElementSibling, holder.nextElementSibling]) {
      if (!other || !isVisible(other) || !isButton(other) || !hasShape(other)) continue;
      const [a, b] = [field.getBoundingClientRect(), other.getBoundingClientRect()];
      const isBeside = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 10 && (b.left >= a.right - 2 || b.right <= a.left + 2);
      if (!isBeside) continue;
      const problems = [
        Math.abs(a.height - b.height) > 2 && "height",
        Math.abs(corner(field, a) - corner(other, b)) > 4 && "corners",
      ].filter(Boolean);
      if (problems.length)
        add(
          "warning",
          "A42",
          other,
          `A button beside a field has different ${problems.join(" and ")}, controls in one row look like one family`,
        );
    }
  }
}
