import { byKey, closest, indexOfFocused, need } from "../shared/dom.ts";
import { buildMonth, type Format } from "./calendar.ts";
import { dayOf, endOf, periodOf } from "./period.ts";
import { follow, place, prepare } from "./place.ts";

type View = "presets" | "dates";

export function setUpRange(root: HTMLElement) {
  const find = <T extends Element = HTMLElement>(selector: string) => need<T>(root, selector);
  const trigger = find<HTMLButtonElement>(".select-trigger");
  const [value, panel, presets, dates, month] = [".select-value", ".range-panel", ".range-presets", ".range-dates", ".month"].map(
    (selector) => find(selector),
  );
  const [fromTime, toTime] = [
    "#range-from, .range-dates .form-row:first-child input",
    "#range-to, .range-dates .form-row:last-child input",
  ].map((selector) => find<HTMLInputElement>(selector));
  const language = root.closest<HTMLElement>("[lang]")?.lang || navigator.language;
  const format: Format = (options) => new Intl.DateTimeFormat(language, options);
  const locale: Intl.Locale & { weekInfo?: { firstDay: number } } = new Intl.Locale(language); // older Safari has weekInfo
  const firstDay = (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 7;
  const onlyPast = root.dataset.end === "now";
  let start = dayOf(new Date());
  let end = start;
  let isChoosingEnd = false;
  let shown = start;
  let focused = start;

  panel.dataset.title = root.querySelector(".label")?.textContent.trim() ?? "";

  const send = (period: string, from: Date, to: Date, text: string) => {
    const pressed = root.querySelector(period === "custom" ? ".range-open" : `[data-range-value="${period}"]`);
    for (const option of presets.querySelectorAll(".option")) option.setAttribute("aria-pressed", String(option === pressed));
    value.textContent = text;
    const fields = { period, from: from.toISOString(), to: to.toISOString() };
    for (const [name, text] of Object.entries(fields)) {
      const field = root.querySelector<HTMLInputElement>(`input[type=hidden][name="${name}"]`);
      if (field) field.value = text;
    }
    panel.hidePopover();
    root.dispatchEvent(new CustomEvent("rangechange", { detail: { period, from, to } }));
  };

  const draw = () => {
    const today = dayOf(new Date());
    month.replaceChildren(...buildMonth({ shown, start, end, focused, onlyPast, firstDay, format }));
    find(".month-name").textContent = format({ month: "long", year: "numeric" }).format(shown);
    find<HTMLButtonElement>('[data-month="1"]').disabled = onlyPast && new Date(shown.getFullYear(), shown.getMonth() + 1, 1) > today;
    const short = format({ day: "numeric", month: "short", year: "numeric" });
    find("[data-day=from]").textContent = short.format(start);
    find("[data-day=to]").textContent = short.format(end);
  };

  const show = (view: View) => {
    presets.hidden = view !== "presets";
    dates.hidden = view !== "dates";
    if (panel.matches(":popover-open")) place(panel, trigger);
  };
  const goTo = (day: Date) => {
    if (onlyPast && day > dayOf(new Date())) return;
    focused = day;
    shown = day;
    draw();
    if (panel.matches(":popover-open")) place(panel, trigger); // months differ in height
    month.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  };

  trigger.popoverTargetElement = panel;
  panel.addEventListener("beforetoggle", (event) => {
    const isOpening = event.newState === "open";
    trigger.setAttribute("aria-expanded", String(isOpening));
    if (isOpening) {
      prepare(panel, trigger);
      show("presets");
    }
  });
  panel.addEventListener("toggle", (event) => {
    if (event.newState !== "open") return;
    place(panel, trigger);
    (root.querySelector<HTMLElement>('.option[aria-pressed="true"]') ?? find(".option")).focus({ preventScroll: true });
  });
  presets.addEventListener("click", (event) => {
    const option = closest(event, ".option");
    if (!option) return;
    if (option.matches(".range-open")) {
      isChoosingEnd = false;
      show("dates");
      goTo(end);
      return;
    }
    const { rangeValue = "" } = option.dataset;
    const { from, to } = periodOf(rangeValue);
    send(rangeValue, from, to, option.textContent.trim());
  });
  presets.addEventListener("keydown", (event) => {
    const step = byKey(event, { ArrowDown: 1, ArrowUp: -1 });
    if (!step) return;
    event.preventDefault();
    const options = [...presets.querySelectorAll<HTMLElement>(".option")];
    options[indexOfFocused(options) + step]?.focus();
  });
  find(".range-back").addEventListener("click", () => {
    show("presets");
    find(".range-open").focus();
  });
  dates.addEventListener("click", (event) => {
    const step = Number(closest(event, "[data-month]")?.dataset.month ?? 0);
    if (step) {
      shown = new Date(shown.getFullYear(), shown.getMonth() + step, 1);
      const isVisible = focused.getMonth() === shown.getMonth() && focused.getFullYear() === shown.getFullYear();
      if (!isVisible) focused = shown;
      draw();
    }
    const day = closest(event, ".day");
    if (!day) return;
    const picked = new Date(Number(day.dataset.time));
    if (isChoosingEnd) [start, end] = picked < start ? [picked, start] : [start, picked];
    else start = end = picked;
    isChoosingEnd = !isChoosingEnd;
    goTo(picked);
  });
  month.addEventListener("keydown", (event) => {
    const forward = getComputedStyle(month).direction === "rtl" ? -1 : 1;
    const step = byKey(event, { ArrowRight: forward, ArrowLeft: -forward, ArrowDown: 7, ArrowUp: -7 });
    const months = byKey(event, { PageUp: -1, PageDown: 1 });
    if (!step && !months) return;
    event.preventDefault();
    if (step) return goTo(dayOf(focused, step));
    if (!months) return;
    const last = new Date(focused.getFullYear(), focused.getMonth() + months + 1, 0).getDate();
    goTo(new Date(focused.getFullYear(), focused.getMonth() + months, Math.min(focused.getDate(), last)));
  });
  find(".range-apply").addEventListener("click", () => {
    const at = (day: Date, time: string) =>
      new Date(`${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}T${time}`);
    let [from, to] = [at(start, fromTime.value || "00:00"), at(end, toTime.value || "23:59")];
    if (from > to) [from, to] = [to, from];
    const thisYear = from.getFullYear() === new Date().getFullYear() && to.getFullYear() === from.getFullYear();
    const isWholeDays = (fromTime.value || "00:00") === "00:00" && (toTime.value || "23:59") === "23:59";
    const text = format({
      day: "numeric",
      month: "short",
      ...(!thisYear && { year: "numeric" }),
      ...(!isWholeDays && { hour: "numeric", minute: "2-digit" }),
    });
    const isOneDay = +dayOf(from) === +dayOf(to) && isWholeDays;
    if (isWholeDays) to = endOf(to);
    send("custom", from, to, isOneDay ? text.format(from) : `${text.format(from)} ${root.dataset.to ?? "to"} ${text.format(to)}`);
  });
  follow(panel, trigger);
}
