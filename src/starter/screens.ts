import { closest } from "../shared/dom.ts";

// Screens inside one sheet: a deeper screen replaces the current one, so no popup opens on a popup (A33).
export function setUpScreens(dialog: HTMLDialogElement) {
  const screens = [...dialog.querySelectorAll<HTMLElement>("[data-screen]")];
  if (screens.length < 2) return;
  const show = (name?: string) => {
    for (const screen of screens) screen.hidden = screen.dataset.screen !== name;
  };
  let opener: HTMLElement | null = null;
  dialog.addEventListener("click", (event) => {
    const link = closest(event, "[data-go]");
    if (!link) return;
    const isBack = Boolean(link.closest(".screen-top"));
    dialog.dataset.moved = isBack ? "back" : "in";
    show(link.dataset.go);
    dialog.scrollTop = 0;
    if (isBack) opener?.focus();
    else dialog.querySelector<HTMLElement>("[data-screen]:not([hidden]) .screen-top button")?.focus();
    opener = isBack ? null : link;
  });
  dialog.addEventListener("close", () => {
    delete dialog.dataset.moved;
    show(screens[0].dataset.screen);
  });
}
