import { make } from "../data/make.ts";
import { closest } from "../shared/dom.ts";
import { haptic } from "../shared/haptic.ts";
import { chatIcon } from "./icons.ts";

const CATCH = 56; // pixels until a swipe counts
const MOST = 76;

// On a phone, a message pulled to the side is a reply to it. The hand feels when it is far enough.
export function setUpSwipe(root: HTMLElement, onReply: (message: HTMLElement) => void) {
  let message: HTMLElement | null = null;
  let from = { x: 0, y: 0 };
  let moved = 0;
  const mark = make("span", { className: "chat-pull", "aria-hidden": "true" }, chatIcon("reply", 18));
  const end = (isReply: boolean) => {
    if (!message) return;
    message.style.removeProperty("--pull");
    message.removeAttribute("data-pulled");
    mark.remove();
    if (isReply && moved >= CATCH) onReply(message);
    message = null;
    moved = 0;
  };
  root.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch" || closest(event, "pre, .chat-table, button, a")) return;
    message = closest(event, ".chat-mine, .chat-theirs");
    from = { x: event.clientX, y: event.clientY };
  });
  root.addEventListener("pointermove", (event) => {
    if (!message) return;
    const x = event.clientX - from.x;
    if (!moved && (x < 10 || Math.abs(event.clientY - from.y) > x)) return;
    if (!moved) message.append(mark);
    const before = moved;
    moved = Math.max(1, Math.min(MOST, x));
    message.dataset.pulled = String(moved >= CATCH);
    message.style.setProperty("--pull", `${moved}px`);
    if (before < CATCH && moved >= CATCH) haptic("press");
  });
  root.addEventListener("pointerup", () => end(true));
  root.addEventListener("pointercancel", () => end(false));
}
