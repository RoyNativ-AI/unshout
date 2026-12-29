import { closest, need } from "../shared/dom.ts";
import { haptic } from "../shared/haptic.ts";

const DRAG_START = 8; // pixels
const TRAVEL = 480; // milliseconds
const LIFTED = 220;

// Tabs that switch between screens of one page: <a href="#orders"> shows the element with id="orders".
// Links to other pages stay regular links.
export function setUpTabs(tabs: HTMLElement) {
  const links = [...tabs.querySelectorAll<HTMLAnchorElement>("a")];
  const pill = need(tabs, ".tabs-pill");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const scrolled = new Map<HTMLElement, number>();
  const screenOf = (link: HTMLAnchorElement) => {
    const id = link.getAttribute("href")?.match(/^#(.+)/)?.[1];
    return id ? document.getElementById(id) : null;
  };
  const screens = links.map(screenOf).filter((screen) => screen !== null);
  const middleOf = (element: Element) => {
    const { left, width } = element.getBoundingClientRect();
    return left + width / 2;
  };
  let landing: ReturnType<typeof setTimeout> | undefined;

  // A move that is still running would win over the finger
  const stopTravel = () => {
    for (const animation of pill.getAnimations()) if (!(animation instanceof CSSTransition)) animation.cancel();
  };

  // The pill starts from where it is now, also when it is caught in the middle of a move
  const travel = (change: () => void) => {
    const from = middleOf(pill);
    pill.style.translate = "";
    stopTravel();
    change();
    clearTimeout(landing);
    if (calm.matches) return;
    const distance = from - middleOf(pill);
    if (Math.abs(distance) < 1) return tabs.removeAttribute("data-lifted");
    tabs.dataset.lifted = "";
    const easing = getComputedStyle(tabs).getPropertyValue("--spring").trim() || "ease-out";
    pill.animate({ translate: [`${distance}px 0`, "0 0"] }, { duration: TRAVEL, easing });
    landing = setTimeout(() => tabs.removeAttribute("data-lifted"), LIFTED);
  };

  const show = (screen: HTMLElement) => {
    const before = screens.find(({ hidden }) => !hidden);
    if (before) scrolled.set(before, scrollY);
    travel(() => {
      for (const other of screens) other.hidden = other !== screen;
      for (const link of document.querySelectorAll<HTMLAnchorElement>("nav a")) {
        const target = screenOf(link);
        if (!target) continue;
        if (target === screen) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      }
    });
    scrollTo(0, before === screen ? 0 : (scrolled.get(screen) ?? 0)); // each tab keeps its place, a second press goes to the top
    tabs.dispatchEvent(new CustomEvent("tabchange", { detail: { id: screen.id } }));
  };

  document.addEventListener("click", (event) => {
    const link = closest(event, "a[href^='#']");
    const screen = link instanceof HTMLAnchorElement ? screenOf(link) : null;
    if (!screen || !screens.includes(screen)) return;
    event.preventDefault();
    if (screen.hidden) history.pushState(null, "", `#${screen.id}`);
    show(screen);
  });

  // The address says which screen is open, so a refresh, a shared link and the back button all find it
  const first = screens.find(({ hidden }) => !hidden);
  const linked = () => screens.find(({ id }) => id === location.hash.slice(1)) ?? first;
  addEventListener("popstate", () => {
    const screen = linked();
    if (screen?.hidden) show(screen);
  });

  // The pill can be dragged from tab to tab
  let start: number | null = null;
  let isDragging = false;
  let under: Element | null = null; // the tab the pill is on while it is dragged
  tabs.addEventListener("dragstart", (event) => event.preventDefault());
  tabs.addEventListener("pointerdown", ({ clientX }) => {
    start = clientX;
  });
  tabs.addEventListener("pointermove", (event) => {
    if (start === null) return;
    if (!isDragging && Math.abs(event.clientX - start) < DRAG_START) return;
    if (!isDragging) {
      isDragging = true;
      clearTimeout(landing);
      stopTravel();
      tabs.setPointerCapture(event.pointerId);
      tabs.dataset.lifted = "";
    }
    const [first, last] = [middleOf(links[0]), middleOf(links[links.length - 1])];
    const current = links.find((link) => link.getAttribute("aria-current") === "page") ?? links[0];
    const at = Math.min(Math.max(event.clientX, first), last);
    pill.style.translate = `${at - middleOf(current)}px 0`;
    const next = links.reduce((best, link) => (Math.abs(middleOf(link) - at) < Math.abs(middleOf(best) - at) ? link : best));
    if (next !== (under ?? current)) haptic("tick");
    under = next;
  });
  const finish = (event: PointerEvent) => {
    const wasDragging = isDragging;
    start = null;
    isDragging = false;
    under = null;
    if (!wasDragging) return;
    const away = (link: Element) => Math.abs(middleOf(link) - middleOf(pill));
    const nearest = links.reduce((best, link) => (away(link) < away(best) ? link : best));
    const isChosen = nearest.getAttribute("aria-current") === "page";
    if (event.type === "pointerup" && !isChosen) nearest.click();
    else travel(() => {});
  };
  tabs.addEventListener("pointerup", finish);
  tabs.addEventListener("pointercancel", finish);

  // A refresh stays on the screen and starts at its top
  if (!screens.length) return;
  history.scrollRestoration = "manual";
  const opened = linked();
  if (opened?.hidden) show(opened);
  const toTop = () => scrollTo({ top: 0, behavior: "instant" });
  if (document.readyState === "complete") toTop();
  else addEventListener("load", () => requestAnimationFrame(toTop), { once: true });
}
