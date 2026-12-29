import { closest } from "../shared/dom.ts";

// Screens inside one sheet: a deeper screen replaces the current one, so no popup opens on a popup (A33).
// Other scripts can add screens later, and move with dialog.dispatchEvent(new CustomEvent("go", { detail: { name, isBack } })).
export function setUpScreens(dialog: HTMLDialogElement) {
  const openers = new Map<string, HTMLElement>(); // by the screen each one opened
  const list = () => [...dialog.querySelectorAll<HTMLElement>("[data-screen]")];
  const show = (name?: string) => {
    for (const screen of list()) screen.hidden = screen.dataset.screen !== name;
    dialog.scrollTop = 0;
    dialog.dispatchEvent(new CustomEvent("screenchange", { detail: { name } }));
  };
  const go = (name: string, isBack: boolean, opener?: HTMLElement) => {
    const left = list().find(({ hidden }) => !hidden)?.dataset.screen ?? "";
    if (opener && !isBack) openers.set(name, opener);
    dialog.dataset.moved = isBack ? "back" : "in";
    show(name);
    const screen = list().find(({ hidden }) => !hidden);
    // The row may have been drawn again with a new value while the deeper screen was open
    const known = openers.get(left);
    const row = known?.isConnected ? known : screen?.querySelector<HTMLElement>(`[data-go="${left}"]`);
    const target = (isBack && row) || screen?.querySelector<HTMLElement>(".screen-top button");
    target?.focus({ preventScroll: !isBack });
  };
  dialog.addEventListener("click", (event) => {
    const link = closest(event, "[data-go]");
    if (link?.dataset.go) go(link.dataset.go, Boolean(link.closest(".screen-top")), link);
  });
  dialog.addEventListener("go", (event) => {
    if (event instanceof CustomEvent) go(event.detail.name, event.detail.isBack === true);
  });
  dialog.addEventListener("close", () => {
    delete dialog.dataset.moved;
    const [first] = list();
    if (first) show(first.dataset.screen);
  });
}
