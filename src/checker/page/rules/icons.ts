import type { Page } from "../../types.ts";
import { toRgba } from "../color.ts";
import { isVisible, ownText } from "../dom.ts";

export function checkIcons({ add }: Page) {
  const isIcon = (svg: SVGSVGElement) => {
    const { width, height } = svg.getBoundingClientRect();
    return width <= 32 && height <= 32 && (svg.viewBox.baseVal?.width ?? 0) > 0;
  };
  const icons = [...document.body.querySelectorAll("svg")].filter(
    (svg) => isVisible(svg) && isIcon(svg) && !svg.closest("[class*='logo' i]"),
  );
  type Drawing = { svg: SVGSVGElement; line?: number; phosphor?: boolean };
  const drawing = (svg: SVGSVGElement): Drawing | null => {
    const lines = [...svg.querySelectorAll("path, line, polyline, circle, rect")].map((shape) => getComputedStyle(shape));
    const stroked = lines.find(({ stroke }) => stroke !== "none");
    if (stroked) return { svg, line: (parseFloat(stroked.strokeWidth) * svg.getBoundingClientRect().width) / svg.viewBox.baseVal.width };
    // Phosphor draws its lines as filled shapes on a 256 grid. Other filled drawings may be brand logos.
    return svg.viewBox.baseVal.width === 256 ? { svg, phosphor: true } : null;
  };
  const drawings = icons.map(drawing).filter((item) => item !== null);
  const stroked = drawings.flatMap(({ svg, line }) => (line ? [{ svg, line }] : []));
  const other = drawings.find(({ phosphor }) => phosphor);
  if (stroked.length && other) add("warning", "A28", stroked[0].svg, "Icons from two different sets on one screen");
  const thin = Math.min(...stroked.map(({ line }) => line));
  const thick = stroked.find(({ line }) => line > thin + 0.4);
  if (thick) add("warning", "A28", thick.svg, `Icon lines have different weights: ${thin.toFixed(1)}px and ${thick.line.toFixed(1)}px`);
}

export function checkListIcons({ visible, add }: Page) {
  const MIN_ROWS = 3;
  const hasDot = (row: Element) =>
    [...row.querySelectorAll("*")].some((item) => {
      const { content, width, backgroundColor } = getComputedStyle(item, "::before");
      return content !== "none" && parseFloat(width) >= 6 && toRgba(backgroundColor)[3] > 0.5; // the colored dot of a status
    });
  const hasIcon = (row: Element) =>
    hasDot(row) ||
    [...row.querySelectorAll("svg, img, picture, [aria-hidden='true']")].some((item) => {
      const [icon, box] = [item.getBoundingClientRect(), row.getBoundingClientRect()];
      return icon.width > 0 && icon.left + icon.width / 2 < box.left + box.width / 2;
    });
  const isPlainValue = (row: Element) => /^[\d\s:.,/%+-]+$/.test(row.textContent.trim());
  const LIST = "[role='listbox'], [role='menu'], [popover], dialog nav";
  // A list may also be made of plain buttons, one above the other. Buttons side by side, such as days, are not a list.
  const rowsOf = (list: Element) => {
    const marked = [...list.querySelectorAll("[role='option'], [role^='menuitem'], a")];
    if (marked.length) return marked;
    const buttons = [...list.querySelectorAll<HTMLElement>("button")].filter((button) => isVisible(button) && button.innerText.trim());
    const tops = new Set(buttons.map((button) => Math.round(button.getBoundingClientRect().top)));
    return tops.size === buttons.length ? buttons.filter((button) => button.offsetWidth > list.clientWidth * 0.8) : [];
  };
  const lists = visible.filter((element) => element.matches(LIST));
  for (const list of lists) {
    const rows = rowsOf(list);
    // A panel around a list is the same list
    if (lists.some((other) => other !== list && list.contains(other) && rowsOf(other).length === rows.length)) continue;
    if (rows.length < MIN_ROWS || rows.every(isPlainValue)) continue;
    const count = rows.filter(hasIcon).length;
    if (count === 0) add("warning", "A29", list, "A list of choices without icons");
    else if (count < rows.length) add("warning", "A29", list, `Only ${count} of ${rows.length} rows have an icon`);
  }
}

// Looks only at short labels such as "WhatsApp" or "Continue with Google", not at names inside sentences.
export function checkProviderLogos({ visible, add }: Page) {
  const PROVIDERS =
    "whatsapp|telegram|slack|discord|messenger|instagram|facebook|linkedin|tiktok|youtube|google|gmail|google (?:calendar|drive|sheets)|" +
    "apple|microsoft|outlook|microsoft teams|github|gitlab|notion|figma|trello|asana|jira|linear|airtable|zapier|hubspot|salesforce|" +
    "intercom|zendesk|shopify|stripe|paypal|dropbox|zoom|twilio|mailchimp|openai|anthropic";
  const LABEL = new RegExp(
    `^(?:(?:continue|sign in|log in|connect|connect to|connect with) (?:with )?|(?:התחברות|חיבור) (?:עם |ל-?))?(?:${PROVIDERS})$`,
    "i",
  );
  const isPicture = (element: Element) => {
    const { backgroundImage, maskImage } = getComputedStyle(element);
    return element.matches("img, svg, picture") || `${backgroundImage} ${maskImage}`.includes("url(");
  };
  // The logo may stand in the row around the name, beside it or above it
  const stands = (picture: Element, name: Element) => {
    const NEAR = 32; // pixels
    const [a, b] = [picture.getBoundingClientRect(), name.getBoundingClientRect()];
    const across = Math.max(a.left - b.right, b.left - a.right);
    const down = Math.max(a.top - b.bottom, b.top - a.bottom);
    return a.width > 0 && a.width <= 80 && Math.max(across, down) <= NEAR && Math.min(across, down) < 0;
  };
  const isBeside = (element: Element) =>
    !element.closest("button, a") && // a button carries its own logo
    [...(element.parentElement?.parentElement?.querySelectorAll("*") ?? [])].some((item) => isPicture(item) && stands(item, element));
  for (const element of visible) {
    if (!LABEL.test(ownText(element).trim()) || element.closest("nav, footer, select")) continue;
    const box = element.closest("button, a, li, article, tr, [class*='card']") ?? element.parentElement ?? element;
    const title = element.closest("dialog, [role='dialog']")?.querySelector("h1, h2, h3");
    const nearby = [box, ...box.querySelectorAll("*"), ...(title ? [...title.children, ...(title.parentElement?.children ?? [])] : [])];
    if (!nearby.some((item) => isPicture(item) && !item.closest("[data-close]")) && !isBeside(element)) {
      add("error", "A24", element, "An outside service is named without its logo");
    }
  }
}
