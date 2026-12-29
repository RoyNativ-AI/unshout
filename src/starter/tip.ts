import { closest } from "../shared/dom.ts";

const WAIT = 450; // milliseconds of rest before the first hint
const STAY = 120; // enough time to move onto the hint itself
const GAP = 8;
const EDGE = 12;

// One hint for the whole page. On hover it waits, and while people move between neighbors it follows at once.
export function setUpTips() {
  const tip = document.createElement("div");
  tip.className = "tip";
  tip.popover = "manual";
  tip.setAttribute("role", "tooltip");
  document.body.append(tip);
  let owner: HTMLElement | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const show = (target: HTMLElement) => {
    clearTimeout(timer);
    if (!target.isConnected) return;
    owner = target;
    tip.textContent = target.dataset.tip ?? "";
    if (!tip.matches(":popover-open")) tip.showPopover();
    place(tip, target);
  };
  const hide = () => {
    clearTimeout(timer);
    owner = null;
    if (tip.matches(":popover-open")) tip.hidePopover();
  };

  document.addEventListener("pointerover", (event) => {
    if (event.pointerType !== "mouse") return;
    const target = closest(event, "[data-tip]");
    if (target === owner && target) return clearTimeout(timer);
    if (event.target === tip) return clearTimeout(timer);
    clearTimeout(timer);
    if (target) timer = setTimeout(() => show(target), owner ? 0 : WAIT);
    else if (owner) timer = setTimeout(hide, STAY);
  });
  document.addEventListener("focusin", (event) => {
    const target = closest(event, "[data-tip]");
    if (target?.matches(":focus-visible")) show(target);
  });
  document.addEventListener("focusout", hide);
  document.addEventListener("scroll", hide, { capture: true, passive: true });
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || !owner) return;
      event.preventDefault(); // Escape closes the hint first, and the sheet under it stays
      hide();
    },
    true,
  );
  // A press on a word opens its hint, also with a finger. A press on anything else closes it.
  document.addEventListener("click", (event) => {
    const word = closest(event, ".term[data-tip]");
    if (word) show(word);
    else hide();
  });

  // Screen readers get the same words, unless the name of the button already says them
  for (const target of document.querySelectorAll<HTMLElement>("[data-tip]")) {
    if (target.getAttribute("aria-label") !== target.dataset.tip) target.setAttribute("aria-description", target.dataset.tip ?? "");
  }
}

// Beside a row of a sidebar, above anything else, and below when there is no room
function place(tip: HTMLElement, target: HTMLElement) {
  const box = target.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = tip;
  const canFitBeside = target.closest("nav") !== null && box.right + GAP + width < innerWidth - EDGE;
  const middle = box.left + box.width / 2 - width / 2;
  const left = canFitBeside ? box.right + GAP : Math.min(Math.max(middle, EDGE), innerWidth - width - EDGE);
  const above = box.top - height - GAP;
  const top = canFitBeside ? box.top + (box.height - height) / 2 : above > EDGE ? above : box.bottom + GAP;
  tip.style.translate = `${Math.round(left)}px ${Math.round(top)}px`;
  tip.style.inset = "0 auto auto 0";
}
