import type { Page } from "../../types.ts";
import { toRgba } from "../color.ts";
import { ownText, wordBoxes } from "../dom.ts";

const MIN_TAP_SIZE = 44;

// Hints: a row of question marks is noise, and the hint of the browser itself comes late and unstyled
export function checkHints({ visible, add }: Page) {
  const MAX_ON_SCREEN = 2;
  const isMark = (element: Element) =>
    element.matches("button, a, [role='button'], abbr, span") &&
    element.getBoundingClientRect().width <= 48 &&
    (/^[?\u24d8\u2139]$/.test(element.textContent?.trim() ?? "") ||
      /^(help|info|more info)$/i.test(element.getAttribute("aria-label") ?? ""));
  const marks = visible.filter((element) => isMark(element) && ![...element.children].some(isMark));
  const list = marks
    .map((mark) => mark.closest("nav, ul, ol, table, [role='menu'], .form-card"))
    .find((group, index, all) => group && all.indexOf(group) !== index);
  if (list) add("warning", "A48", list, "A question mark on several rows, explain on hover or in one line under the group");
  else if (marks.length > MAX_ON_SCREEN)
    add("warning", "A48", marks[0], `${marks.length} question marks on one screen, keep the one that is needed`);
  for (const element of visible.filter((item) => item.matches("button[title], a[title], [role='button'][title]")))
    add("warning", "A48", element, "The hint of the browser comes late and has its own look, use the hint of the design");
}

export function checkMenuIcons({ visible, add }: Page) {
  for (const button of visible.filter((element) => element.matches("button, [role='button'], summary, a"))) {
    const icon = button.querySelector("svg");
    if (!icon) continue;
    const label = `${button.getAttribute("aria-label") ?? ""} ${button.title} ${icon.getAttribute("class") ?? ""}`;
    if (!/\bmenu\b|hamburger/i.test(label)) continue;
    const lines = icon.querySelectorAll("line, rect, path");
    const strokes = lines.length === 1 ? (lines[0].getAttribute("d")?.match(/m/gi)?.length ?? 1) : lines.length;
    if (strokes === 3) add("error", "A6", button, "The menu icon has three lines, use two");
  }
}

export function checkTwinActions({ visible, add }: Page) {
  const actions = visible.filter((element) => element.matches("a, button, [role='button']"));
  const named = (pattern: RegExp) => actions.find((element) => pattern.test(element.textContent.trim()));
  const signIn = named(/^(sign in|log ?in|התחברות|כניסה)$/i);
  const signUp = named(/^(sign up|register|create (an )?account|הרשמה)$/i);
  if (signIn && signUp && signIn.parentElement === signUp.parentElement) {
    add("warning", "A22", signUp, "Sign in and sign up sit side by side, one button is enough");
  }
}

export function checkTapTargets({ isPhone, visible, add }: Page) {
  if (!isPhone) return;
  for (const element of visible.filter((node) => node.matches("button, [role='button'], summary, select, nav a"))) {
    const box = element.getBoundingClientRect();
    // An absolutely placed ::before or ::after may make the tap area larger than what is seen.
    const layers = ["::before", "::after"]
      .map((layer) => getComputedStyle(element, layer))
      .filter(({ content, position }) => content !== "none" && position === "absolute");
    const largest = (side: "width" | "height") => Math.max(box[side], ...layers.map((layer) => parseFloat(layer[side]) || 0));
    const [width, height] = [largest("width"), largest("height")];
    if (width < MIN_TAP_SIZE - 0.5 || height < MIN_TAP_SIZE - 0.5) {
      add("warning", "A2", element, `Tap target is ${Math.round(width)} by ${Math.round(height)}, aim for ${MIN_TAP_SIZE}`);
    }
  }
}

export function checkInputs({ isPhone, visible, add }: Page) {
  if (!isPhone) return;
  const typed =
    "input:not([type='checkbox'], [type='radio'], [type='range'], [type='file'], [type='button'], [type='submit']), textarea, select";
  for (const field of visible.filter((element) => element.matches(typed))) {
    const size = parseFloat(getComputedStyle(field).fontSize);
    if (size < 16) add("error", "A2", field, `Field text is ${size}px, iPhones zoom in below 16px`);
  }
}

export function checkButtonArrows({ visible, add }: Page) {
  for (const button of visible.filter((element) => element.matches("button, [role='button'], a"))) {
    const text = button.textContent.trim();
    if (/\p{L}.*[→➜➔⟶]$/u.test(text) && !/^(next|continue|הבא)/i.test(text)) add("warning", "C45", button, "Arrow at the end of a button");
  }
}

export function checkDateFields({ visible, add }: Page) {
  for (const input of visible.filter((element) =>
    element.matches("input[type='date'], input[type='datetime-local'], input[type='month'], input[type='week']"),
  )) {
    add("warning", "A36", input, "The browser's own date field is showing, use a calendar in the style of the product");
  }
}

export function checkFileButtons({ visible, add }: Page) {
  for (const input of visible.filter((element) => element.matches("input[type='file']"))) {
    const { opacity, clipPath } = getComputedStyle(input);
    const { width, height } = input.getBoundingClientRect();
    if (Number(opacity) > 0 && clipPath === "none" && width > 2 && height > 2)
      add("error", "A35", input, "The browser's own file button is showing, use a designed area that also accepts dragged files");
  }
}

export function checkDragOnPhone({ visible, add }: Page) {
  if (!matchMedia("(hover: none)").matches) return;
  const talksAboutDragging = /\b(drag|drop)\b[^.]*\b(files?|photos?|images?|pictures?|here)\b|\bdrag (and|&) drop\b|(גררו|גרור|לגרור)/i;
  for (const element of visible) {
    if (talksAboutDragging.test(ownText(element)))
      add("warning", "A35", element, "Talks about dragging on a phone, where a file is only chosen");
  }
}

const PERIOD = /^(last|past) (\d+ )?(minutes?|hours?|days?|weeks?|months?|years?)$|^(today|yesterday|this (week|month|year))$/i;

// A period that looks like a form field is far wider than its words
export function checkPeriodButton({ visible, add }: Page) {
  const ROOM = 120; // icon, arrow and padding
  for (const control of visible.filter((element) => element.matches("select, button[aria-haspopup], button[aria-expanded]"))) {
    if (control.closest("form, [role='listbox'], [role='menu']")) continue;
    const text = control instanceof HTMLSelectElement ? (control.selectedOptions[0]?.text ?? "") : control.innerText;
    if (!PERIOD.test(text.trim())) continue;
    const words = text.trim().length * parseFloat(getComputedStyle(control).fontSize) * 0.6;
    if (control.getBoundingClientRect().width > words + ROOM)
      add("warning", "A36", control, "The period looks like a form field, use a small button with a calendar icon, as wide as its words");
  }
}

export function checkPeriodList({ visible, add }: Page) {
  const lists = new Map<Element, number>();
  for (const row of visible.filter(
    (element) =>
      element.matches("button, [role='option'], [role='menuitem'], [role='menuitemradio'], li") && PERIOD.test(element.innerText.trim()),
  )) {
    const list = row.parentElement;
    if (list && !row.querySelector("button, [role='option']")) lists.set(list, (lists.get(list) ?? 0) + 1);
  }
  for (const [list, count] of lists)
    if (count > 5)
      add("warning", "A36", list, `${count} ready periods, keep the three or four that fit this screen and one for exact dates`);
}

export function checkButtonWidth({ isPhone, visible, add }: Page) {
  if (!isPhone) return;
  const SMALL = 40; // lower buttons sit inside rows
  for (const button of visible.filter((element) => element.matches("button:not([aria-haspopup]), [role='button']"))) {
    const { borderTopWidth, borderTopColor, backgroundColor } = getComputedStyle(button);
    const hasShape = toRgba(backgroundColor)[3] > 0 || (parseFloat(borderTopWidth) > 0 && toRgba(borderTopColor)[3] > 0);
    const parent = button.parentElement;
    if (!hasShape || !parent || !button.innerText.trim()) continue;
    const box = button.getBoundingClientRect();
    if (box.height < SMALL || parent.matches("li, td, nav, [role='status']")) continue;
    const isAlone = [...parent.children].every((other) => {
      const { top, bottom, width } = other.getBoundingClientRect();
      return other === button || !width || bottom <= box.top || top >= box.bottom;
    });
    const { paddingLeft, paddingRight } = getComputedStyle(parent);
    const room = parent.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
    if (isAlone && room > document.documentElement.clientWidth * 0.6 && box.width < room * 0.9)
      add("warning", "A15", button, "On a phone a button fills the width");
  }
}

// The words of a button need air on both sides, most of all when its ends are round
export function checkButtonAir({ visible, add }: Page) {
  const LEAST = 14; // pixels
  const SMALL = 32; // lower ones are chips and parts of a switch
  for (const button of visible.filter((element) => element.matches("button, [role='button'], a[class*='button' i]"))) {
    const { borderTopWidth, borderTopColor, backgroundColor, borderTopLeftRadius } = getComputedStyle(button);
    const hasShape = toRgba(backgroundColor)[3] > 0.02 || (parseFloat(borderTopWidth) > 0 && toRgba(borderTopColor)[3] > 0.02);
    const box = button.getBoundingClientRect();
    const isRound = parseFloat(borderTopLeftRadius) >= box.height * 0.4;
    const words = wordBoxes(button);
    if (!hasShape || !isRound || box.height < SMALL || button.innerText.trim().length < 3 || !words.length) continue;
    const start = Math.min(...words.map(({ left }) => left)) - box.left;
    const end = box.right - Math.max(...words.map(({ right }) => right));
    const air = Math.round(Math.min(start, end));
    if (air < LEAST) add("warning", "A15", button, `The words are ${air}px from the end of the button, leave 16 or give it more room`);
  }
}

export function checkDeleteButtons({ visible, add }: Page) {
  const isRed = (color: string) => {
    const [red, green, blue, alpha] = toRgba(color);
    return alpha > 0.5 && red > green + 40 && red > blue + 40;
  };
  for (const button of visible.filter((element) => element.matches("button, [role='button'], [role='menuitem']"))) {
    if (!/^(delete|erase|מחק|מחיק)/i.test(button.innerText.trim())) continue;
    const { color, backgroundColor } = getComputedStyle(button);
    if (!isRed(color) && !isRed(backgroundColor)) add("warning", "A15", button, "A delete button looks like a regular one, make it red");
  }
}
