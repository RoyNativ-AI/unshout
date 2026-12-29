import { make } from "../data/make.ts";
import { closest } from "../shared/dom.ts";
import { haptic } from "../shared/haptic.ts";
import { words } from "./words.ts";

const HOLD = 420; // milliseconds
const EDGE = 12;

// On a phone, a long press on a question opens the same actions that a computer shows beside it
export function setUpPressMenu(root: HTMLElement) {
  const menu = make("div", { className: "add-menu glass", popover: "auto", role: "menu", "aria-label": words.message });
  document.body.append(menu);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let from = { x: 0, y: 0 };
  let isHeld = false;

  const open = (message: HTMLElement) => {
    const rows = [...message.querySelectorAll<HTMLButtonElement>(".chat-actions button")].map((action) => {
      const picture = action.querySelector("svg")?.cloneNode(true);
      const row = make(
        "button",
        { type: "button", role: "menuitem" },
        make("span", { className: "add-icon" }, ...(picture ? [picture] : [])),
        make("span", {}, action.getAttribute("aria-label") ?? ""),
      );
      row.addEventListener("click", () => {
        menu.hidePopover();
        action.click();
      });
      return row;
    });
    menu.replaceChildren(...rows);
    menu.showPopover();
    const box = message.getBoundingClientRect();
    const height = menu.offsetHeight;
    const hasRoom = box.bottom + EDGE + height < innerHeight - EDGE;
    const top = hasRoom ? box.bottom + EDGE : Math.max(EDGE, box.top - EDGE - height);
    const isLeft = message.matches("[dir='rtl'] *"); // the side of the question
    menu.style.inset = isLeft ? `${top}px auto auto ${EDGE}px` : `${top}px ${EDGE}px auto auto`;
    menu.style.transformOrigin = `${isLeft ? "32px" : "calc(100% - 32px)"} ${hasRoom ? "0" : "100%"}`;
  };

  root.addEventListener("pointerdown", (event) => {
    clearTimeout(timer);
    isHeld = false;
    const message = closest(event, ".chat-mine");
    if (event.pointerType !== "touch" || !message) return;
    from = { x: event.clientX, y: event.clientY };
    timer = setTimeout(() => {
      isHeld = true;
      haptic("press"); // the menu itself opens when the finger is lifted, or lifting would close it
    }, HOLD);
  });
  root.addEventListener("pointermove", (event) => {
    if (Math.hypot(event.clientX - from.x, event.clientY - from.y) > 8) clearTimeout(timer);
  });
  root.addEventListener("pointercancel", () => clearTimeout(timer));
  root.addEventListener("touchend", (event) => {
    clearTimeout(timer);
    const message = closest(event, ".chat-mine");
    if (isHeld && message) {
      event.preventDefault(); // no click follows, since a click outside the new menu would close it
      open(message);
    }
    isHeld = false;
  });
  root.addEventListener("contextmenu", (event) => {
    if (closest(event, ".chat-mine") && matchMedia("(hover: none)").matches) event.preventDefault();
  });
}
