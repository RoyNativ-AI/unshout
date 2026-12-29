import { closest } from "../shared/dom.ts";
import { setUpScreens } from "./screens.ts";

const CLOSE_DISTANCE = 0.3; // part of the sheet's height
const CLOSE_SPEED = 0.5; // pixels per millisecond

export function setUpDialog(dialog: HTMLDialogElement) {
  setUpScreens(dialog);
  dialog.addEventListener("click", (event) => {
    if (closest(event, "[data-close]")) return dialog.close();
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) dialog.close();
  });

  const handle = dialog.querySelector<HTMLElement>(".handle");
  if (!handle) return;
  let start: { y: number; time: number } | null = null;
  const finish = (event: PointerEvent) => {
    if (!start) return;
    const distance = event.clientY - start.y;
    const speed = distance / Math.max(1, event.timeStamp - start.time);
    start = null;
    delete dialog.dataset.dragging;
    dialog.style.removeProperty("--drag");
    const shouldClose = distance > dialog.offsetHeight * CLOSE_DISTANCE || (distance > 20 && speed > CLOSE_SPEED);
    if (event.type === "pointerup" && shouldClose) dialog.close();
  };
  handle.addEventListener("pointerdown", (event) => {
    start = { y: event.clientY, time: event.timeStamp };
    handle.setPointerCapture(event.pointerId);
    dialog.dataset.dragging = "";
  });
  handle.addEventListener("pointermove", (event) => {
    if (start) dialog.style.setProperty("--drag", `${Math.max(0, event.clientY - start.y)}px`);
  });
  handle.addEventListener("pointerup", finish);
  handle.addEventListener("pointercancel", finish);
}
