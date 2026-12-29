import { byKey, closest, indexOfFocused } from "../shared/dom.ts";
import { GAP } from "./place.ts";

const HAS_MOUSE = matchMedia("(hover: hover)");
const MEDIA = /^(image|video)\/|^\.(jpe?g|png|webp|gif|heic|avif|mp4|mov)$/i;

// The plus button. It returns nothing: chosen files go to add().
export function setUpAddMenu(root: HTMLElement, input: HTMLInputElement, add: (files: File[]) => void) {
  const trigger = root.querySelector<HTMLButtonElement>("[data-add]");
  const menu = root.querySelector<HTMLElement>(".add-menu");
  if (!trigger || !menu) return;
  const kinds = input.accept
    .split(",")
    .map((kind) => kind.trim())
    .filter(Boolean);
  const media = kinds.length ? kinds.filter((kind) => MEDIA.test(kind)) : ["image/*", "video/*"];
  const others = kinds.filter((kind) => !MEDIA.test(kind));
  const accepts: Record<string, string> = {
    camera: media.includes("image/*") ? "image/*" : media.join(),
    photos: media.join(),
    files: others.join() || input.accept,
  };
  const items = [...menu.querySelectorAll<HTMLElement>("[data-source]")];
  for (const item of items) item.hidden = item.dataset.source !== "files" && !media.length;

  // Its own picker, so choosing here never replaces the files that were already added.
  const picker = document.createElement("input");
  picker.type = "file";
  picker.hidden = true;
  picker.addEventListener("change", () => {
    add([...(picker.files ?? [])]);
    picker.value = "";
  });
  root.append(picker);

  trigger.popoverTargetElement = menu;
  trigger.setAttribute("aria-haspopup", "menu");
  menu.addEventListener("beforetoggle", (event) => {
    if (event.newState !== "open") return;
    if (HAS_MOUSE.matches || !media.length) {
      event.preventDefault(); // a computer has one place to choose from, so there is no menu
      input.click();
      return;
    }
    const box = trigger.getBoundingClientRect();
    const isBelow = box.top < innerHeight / 2;
    const isAtEnd = box.left + box.width / 2 > innerWidth / 2;
    menu.style.inset = `${isBelow ? `${box.bottom + GAP}px` : "auto"} ${isAtEnd ? `${document.documentElement.clientWidth - box.right}px` : "auto"} ${isBelow ? "auto" : `${innerHeight - box.top + GAP}px`} ${isAtEnd ? "auto" : `${box.left}px`}`;
    menu.style.transformOrigin = `${isAtEnd ? "calc(100% - 22px)" : "22px"} ${isBelow ? "-22px" : "calc(100% + 22px)"}`;
  });
  menu.addEventListener("click", (event) => {
    const source = closest(event, "[data-source]")?.dataset.source;
    if (!source) return;
    menu.hidePopover();
    picker.accept = accepts[source];
    picker.multiple = input.multiple && source !== "camera";
    picker.toggleAttribute("capture", source === "camera");
    picker.click();
  });
  menu.addEventListener("keydown", (event) => {
    const shown = items.filter((item) => !item.hidden);
    const now = indexOfFocused(shown);
    const target = byKey(event, { ArrowDown: now + 1, ArrowUp: now < 0 ? shown.length - 1 : now - 1, Home: 0, End: shown.length - 1 });
    if (target === undefined) return;
    event.preventDefault();
    shown[(target + shown.length) % shown.length].focus();
  });
  menu.addEventListener(
    "toggle",
    (event) => event.newState === "open" && items.find((item) => !item.hidden)?.focus({ focusVisible: trigger.matches(":focus-visible") }),
  );
}
