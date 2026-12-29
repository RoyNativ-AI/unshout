import { describe, isDecorative, isLanding, isVisible, ownText } from "./dom.ts";

const NOT_DATA = "nav, footer, dialog:not([open]), [popover], [role='menu'], [role='listbox'], pre, code, svg *";
const MIN_CHART = 100;

const pathOf = (element: Element): string => {
  const parent = element.parentElement;
  return parent ? `${pathOf(parent)}/${[...parent.children].indexOf(element)}` : "";
};

function shownValue(element: Element): string | null {
  const { width, height } = element.getBoundingClientRect();
  const isLarge = width >= MIN_CHART && height >= MIN_CHART / 2;
  if (element instanceof SVGSVGElement) return isLarge ? element.innerHTML : null;
  if (element instanceof HTMLCanvasElement) {
    try {
      return isLarge ? element.toDataURL() : null;
    } catch {
      return null; // it shows a picture from another site, which cannot be read
    }
  }
  const text = ownText(element);
  return /\d/.test(text) ? text : null;
}

// Every number and chart by its place in the page, so it is found again even when the page was drawn anew
export type DataSnapshot = Record<string, { where: string; value: string; isChart: boolean }>;

// The switch of a landing page, such as month and year, belongs to its own section and not to the whole page
export function readData(filter?: string): DataSnapshot {
  const section = filter && isLanding() ? document.querySelector(filter)?.closest("section") : null;
  const data: DataSnapshot = {};
  for (const element of (section ?? document.body).querySelectorAll("*")) {
    if (element.matches(NOT_DATA) || element.closest(NOT_DATA) || !isVisible(element)) continue;
    const isChart = element.matches("svg, canvas");
    if (isDecorative(element) && !isChart) continue;
    const value = shownValue(element);
    if (value !== null) data[pathOf(element)] = { where: describe(element), value, isChart };
  }
  return data;
}
