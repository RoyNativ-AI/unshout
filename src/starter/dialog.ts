import { closest } from "../shared/dom.ts";
import { haptic } from "../shared/haptic.ts";
import { setUpScreens } from "./screens.ts";

const CLOSE_DISTANCE = 0.3; // part of the panel's size
const DRAG_START = 10; // pixels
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
  if (handle) followFinger(dialog, handle, "down");
  if (dialog.matches(".menu")) followFinger(dialog, dialog, "left");
}

// The panel follows the finger, and closes after a long or a quick drag
function followFinger(dialog: HTMLDialogElement, area: HTMLElement, way: "down" | "left") {
  const isDown = way === "down";
  let start: { x: number; y: number; time: number } | null = null;
  let isDragging = false;
  let isPast = false; // far enough to close when it is let go
  const moved = ({ clientX, clientY }: PointerEvent) => {
    if (!start) return { along: 0, across: 0 };
    const [x, y] = [clientX - start.x, clientY - start.y];
    return isDown ? { along: y, across: x } : { along: -x, across: y };
  };
  const take = (event: PointerEvent) => {
    isDragging = true;
    area.setPointerCapture(event.pointerId);
    dialog.dataset.dragging = "";
  };
  const finish = (event: PointerEvent) => {
    if (!start) return;
    const { along } = moved(event);
    const speed = along / Math.max(1, event.timeStamp - start.time);
    const size = isDown ? dialog.offsetHeight : dialog.offsetWidth;
    const shouldClose = isDragging && (along > size * CLOSE_DISTANCE || (along > 20 && speed > CLOSE_SPEED));
    start = null;
    isDragging = false;
    isPast = false;
    delete dialog.dataset.dragging;
    dialog.style.removeProperty("--drag");
    if (event.type === "pointerup" && shouldClose) dialog.close();
  };
  area.addEventListener("pointerdown", (event) => {
    if (!isDown && event.pointerType === "mouse") return;
    start = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    if (isDown) take(event);
  });
  area.addEventListener("pointermove", (event) => {
    if (!start) return;
    const { along, across } = moved(event);
    // The sidebar holds links, so a press becomes a drag only after a clear move to the side
    if (!isDragging && along > DRAG_START && along > Math.abs(across)) take(event);
    if (!isDragging) return;
    dialog.style.setProperty("--drag", `${Math.max(0, along) * (isDown ? 1 : -1)}px`);
    const wasPast = isPast;
    isPast = along > (isDown ? dialog.offsetHeight : dialog.offsetWidth) * CLOSE_DISTANCE;
    if (isPast && !wasPast) haptic("press");
  });
  area.addEventListener("pointerup", finish);
  area.addEventListener("pointercancel", finish);
}
