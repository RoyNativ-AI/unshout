import type { Page } from "../../types.ts";
import { isLanding, isVisible, POPUP } from "../dom.ts";

export function checkSheets({ isPhone, visible, add }: Page) {
  if (!isPhone) return;
  for (const dialog of visible.filter((element) => element.matches(POPUP))) {
    if (dialog.querySelector("nav")) continue; // a sidebar comes from the side
    const box = dialog.getBoundingClientRect();
    if (Math.abs(box.bottom - innerHeight) > 24) {
      add("error", "A3", dialog, "On a phone this popup should open from the bottom of the screen");
    }
  }
}

// The main places of a product are tabs, or a sidebar over the whole height. Never a small floating list.
export function checkNavigation({ isPhone, visible, add }: Page) {
  if (!isPhone) return;
  const MAX_TABS = 5;
  for (const panel of visible.filter((element) => element.matches(`${POPUP}, [popover]:popover-open`))) {
    const nav = panel.querySelector("nav");
    if (!nav || !isVisible(nav)) continue;
    const places = nav.querySelectorAll("a, button").length;
    const others = [...panel.querySelectorAll("a, li")].filter((item) => !nav.contains(item)).length;
    if (panel.getBoundingClientRect().height < innerHeight * 0.9)
      add("warning", "A14", panel, "The menu opens as a small floating list, use a sidebar over the whole height or tabs at the bottom");
    else if (places > 1 && places <= MAX_TABS && others < 2)
      add("warning", "A14", panel, `Only ${places} places behind a menu button, show them as tabs at the bottom`);
  }
}

// The main menu of a computer screen floats as glass. A column that is glued to the edge looks like part of the page.
export function checkSideMenu({ isPhone, visible, add }: Page) {
  if (isPhone || isLanding()) return;
  const isColumn = (element: Element) => {
    const { left, right, width, height } = element.getBoundingClientRect();
    return width >= 160 && width <= 360 && height >= innerHeight * 0.8 && (left <= 24 || right >= innerWidth - 24);
  };
  const columns = visible.filter(
    (element) => isColumn(element) && !element.closest(POPUP) && (element.localName === "nav" || element.querySelector("nav") !== null),
  );
  // The outer one is the menu, the boxes inside it belong to it
  const menu = columns.find((element) => !columns.some((other) => other !== element && other.contains(element)));
  if (!menu) return;
  const panes = [menu, ...menu.querySelectorAll("*")].filter(isColumn);
  const isGlued = ({ left, right, top }: DOMRect) => top < 4 && (left < 4 || right > innerWidth - 4);
  const isGlass = (element: Element) =>
    getComputedStyle(element).backdropFilter.includes("blur") || matchMedia("(prefers-reduced-transparency: reduce)").matches;
  if (!panes.some((pane) => !isGlued(pane.getBoundingClientRect()) && isGlass(pane)))
    add("warning", "A75", menu, "The main menu is a flat column at the edge, let it float as a pane of glass");
}

export function checkStackedPopups({ isPhone, visible, add }: Page) {
  const isSheet = (element: Element) =>
    isPhone && element.matches("[popover]:popover-open") && element.getBoundingClientRect().width > innerWidth * 0.9;
  const popups = visible.filter((element) => element.matches(POPUP) || isSheet(element));
  const overlap = (first: Element, second: Element) => {
    const [a, b] = [first.getBoundingClientRect(), second.getBoundingClientRect()];
    const isSameBox = first.contains(second) && Math.abs(a.width - b.width) < 40 && Math.abs(a.height - b.height) < 40;
    return !isSameBox && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  };
  const covering = popups.find((popup, index) => popups.slice(0, index).some((earlier) => overlap(earlier, popup)));
  if (covering) add("error", "A33", covering, "Two popups are open on top of each other, show one at a time");
}

export function checkCloseButtons({ isPhone, visible, add }: Page) {
  for (const dialog of visible.filter((element) => element.matches(POPUP))) {
    const title = [...dialog.querySelectorAll("h1, h2, h3, h4, h5, h6, [role='heading']")].find(isVisible);
    const close = [...dialog.querySelectorAll<HTMLElement>("button, [role='button']")].find((button) => {
      const name = `${button.getAttribute("aria-label") ?? ""} ${button.title} ${button.textContent}`.trim();
      return isVisible(button) && /^(close|dismiss|סגירה|סגור|[x×✕✖])(?![a-zא-ת])/i.test(name);
    });
    if (!close) continue;
    const isSmall =
      dialog.getBoundingClientRect().height < innerHeight * 0.6 && !dialog.querySelector("input, textarea, select, [role='combobox']");
    const isIcon = !/\p{L}{2}/u.test(close.innerText);
    if (isPhone && isSmall && isIcon)
      add("warning", "A13", dialog, "A small popup needs no X, pressing outside or its own button closes it");
    const closeBox = close.getBoundingClientRect();
    const dialogBox = dialog.getBoundingClientRect();
    // A panel at the side of a computer screen closes near the edge it came from (A71)
    const isSidePanel =
      !isPhone && dialogBox.right > innerWidth - 24 && dialogBox.width < innerWidth * 0.9 && dialogBox.height > innerHeight * 0.8;
    if (!isSidePanel && closeBox.left + closeBox.width / 2 > dialogBox.left + dialogBox.width / 2) {
      add("warning", "A13", close, "The close button is on the right, it belongs on the left");
    }
    if (!title) continue;
    const range = document.createRange();
    range.selectNodeContents(title);
    const titleBox = range.getBoundingClientRect();
    const isShared = titleBox.top < closeBox.bottom - 1 && titleBox.bottom > closeBox.top + 1;
    const isCentered = Math.abs(titleBox.left + titleBox.width / 2 - (dialogBox.left + dialogBox.width / 2)) < 12;
    const isQuiet = parseFloat(getComputedStyle(title).fontSize) <= 20;
    if (isShared && !(isCentered && isQuiet)) {
      add("error", "A13", title, "A title beside the close button should be small and centered, or move to the next row");
    }
  }
}

export function checkSettingsTitle({ isPhone, visible, add }: Page) {
  if (!isPhone) return;
  const SETTINGS = /^(my )?(account|settings|profile|preferences|account settings|חשבון|החשבון שלי|הגדרות|פרופיל)$/i;
  const title = visible.find(
    (element) =>
      element.matches("h1, h2") && SETTINGS.test(element.innerText.trim()) && parseFloat(getComputedStyle(element).fontSize) >= 26,
  );
  if (title) add("warning", "A37", title, "Settings and account open as a sheet over the app, with a small title in the top row");
  const hasBar = visible.some(
    (element) =>
      element.matches("button, a, [role='button']") &&
      element.getBoundingClientRect().top < 80 &&
      /menu|back|תפריט|חזרה/i.test(element.getAttribute("aria-label") ?? ""),
  );
  const heading = visible.find(
    (element) =>
      element.matches("h1") && element.innerText.trim().split(/\s+/).length <= 2 && parseFloat(getComputedStyle(element).fontSize) >= 26,
  );
  if (hasBar && heading && heading !== title)
    add(
      "warning",
      "A37",
      heading,
      "The title of an app screen is small and centered in the top row, large headlines are for landing pages",
    );
}

export function checkButtonSets({ visible, add }: Page) {
  for (const parent of visible.filter((element) => element.closest("dialog, [role='dialog'], [role='alertdialog'], form"))) {
    const buttons = [...parent.children].filter(isVisible);
    if (
      buttons.length < 2 ||
      !buttons.every(
        (child) => child.matches("button:not([aria-pressed]), [role='button']:not([aria-pressed])") && child.textContent.trim(),
      )
    )
      continue;
    const all = buttons.map((button) => button.getBoundingClientRect());
    // The main one may have a whole row of its own, over the others that share the next row
    const [first, ...others] = all;
    const isOver = others.length > 1 && first.bottom <= others[0].top && others.every(({ top }) => top === others[0].top);
    const boxes = isOver ? others : all;
    const differs = (side: "width" | "height") =>
      Math.max(...boxes.map((box) => box[side])) - Math.min(...boxes.map((box) => box[side])) > 1;
    if (differs("height") || differs("width")) add("warning", "A15", parent, "Buttons in this panel have different sizes");
  }
}
