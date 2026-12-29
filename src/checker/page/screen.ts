import type { Screen } from "../types.ts";
import { hueOf } from "./color.ts";
import { isVisible, ownText } from "./dom.ts";
import { hasBox } from "./rules/finish.ts";

const BRANDS =
  /\b(logo|brand|whatsapp|telegram|slack|discord|instagram|facebook|linkedin|tiktok|youtube|google|gmail|apple|microsoft|github|gitlab|notion|figma|jira|airtable|zapier|hubspot|salesforce|shopify|stripe|paypal|dropbox|zoom|openai|anthropic|aws|amazon)\b/i;
const FAMILIES = ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"];
const FRAME = "nav, body > header, body > footer, [role='navigation'], [role='banner'], [role='contentinfo']";
const CONTROL = "button, summary, a[href], [role='button'], [role='link'], [role='tab'], [role='menuitem'], input[type='submit']";

const nameOf = (element: Element) => {
  const words = element.getAttribute("aria-label") || element.textContent || element.getAttribute("title") || "";
  return words.replace(/\s+/g, " ").trim();
};

const isLogo = (element: Element) => {
  if (!element.matches("svg, img")) return false;
  const signs = ["class", "id", "alt", "aria-label", "title", "src"].map((name) => element.getAttribute(name) ?? "");
  const title = element.querySelector("title")?.textContent ?? "";
  const isMarked = (text: string) => !text.startsWith("data:") && BRANDS.test(text.replace(/[_/.-]/g, " "));
  return [...signs, title].some(isMarked);
};

const isPhoto = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();
  if (Math.min(width, height) < 16 || element.matches("select, input, button")) return false; // the arrow of a field
  return element.matches("img") || /url\("?(?!data:image\/svg)/.test(getComputedStyle(element).backgroundImage);
};

function colorsOf(element: HTMLElement) {
  const { color, backgroundColor, fill, stroke } = getComputedStyle(element);
  if (element.closest("svg")) return element.matches("path, circle, rect, line, polyline, polygon") ? [fill, stroke] : [];
  const dot = getComputedStyle(element, "::before");
  return [ownText(element) ? color : "", backgroundColor, dot.content === "none" ? "" : dot.backgroundColor];
}

// The most things of one kind under each other or side by side, on the part people see first
function countRows(content: HTMLElement[]) {
  const counts = content.map((parent) => {
    const kinds = Map.groupBy([...parent.children].filter(isVisible), (child) => `${child.localName} ${child.classList[0] ?? ""}`);
    const seen = [...kinds.values()].map(
      (children) =>
        children.filter((child) => {
          const { top, bottom, width, height } = child.getBoundingClientRect();
          return top >= 0 && bottom <= innerHeight && width >= 160 && height >= 20;
        }).length,
    );
    return Math.max(0, ...seen);
  });
  return Math.max(0, ...counts);
}

export function readScreen(): Screen {
  const content = [...document.body.querySelectorAll<HTMLElement>("*")].filter((element) => isVisible(element) && !element.closest(FRAME));
  const logos = content.filter(isLogo);
  const families = new Set(content.flatMap(colorsOf).map((color) => hueOf(color)));
  const isCard = (element: Element) => {
    const { width, height } = element.getBoundingClientRect();
    return (
      width >= 120 && height >= 48 && !element.matches(`${CONTROL}, input, textarea, select, img, svg, video, table *`) && hasBox(element)
    );
  };
  const names = (elements: Element[]) => [...new Set(elements.map(nameOf).filter((name) => name && name.length <= 60))];
  return {
    photos: content.filter((element) => isPhoto(element) && !logos.includes(element)).length,
    logos: logos.length,
    colors: FAMILIES.filter((_, index) => families.has(index)),
    actions: names(content.filter((element) => element.matches(CONTROL))),
    known: names([...document.body.querySelectorAll(`${CONTROL}, [role='option']`)]),
    cards: content.filter(isCard).length,
    rows: countRows(content),
  };
}
