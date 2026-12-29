import { byKey, need } from "../shared/dom.ts";
import { draw, make } from "./make.ts";
import { mover } from "./motion.ts";
import type { ChartOptions, ChartPoint, ChartTexts } from "./types.ts";

type ChartFrame = { now: number[]; before: number[]; top: number; sum: number };

export function createChart(root: HTMLElement, { format, onRead = () => {} }: ChartOptions) {
  const value = root.querySelector(".chart-value");
  const note = need(root, ".chart-note");
  const plot = need(root, ".chart-plot");
  const days = need(root, ".chart-days");
  const legend = need(root, ".chart-legend");
  const readers = need(root, ".for-readers");
  const [grid, before, now, point] = [
    draw("g", { class: "chart-grid" }),
    draw("path", { class: "chart-before" }),
    draw("path", { class: "chart-now" }),
    draw("g", { class: "chart-point" }),
  ];
  const [cross, dotBefore, dotNow] = [draw("line"), draw("circle", { r: 5 }), draw("circle", { r: 6 })];
  point.append(cross, dotBefore, dotNow);
  plot.append(draw("svg", { "aria-hidden": "true" }, grid, before, now, point));
  const move = mover(700);
  const TOP = 8;
  const AXIS = 44; // room for the numbers at the end of the lines, so they never touch the data
  const width = () => plot.clientWidth - AXIS;
  let points: ChartPoint[] = [];
  let texts: ChartTexts = { note: "", legend: ["", ""] };
  let shown: ChartFrame | null = null; // what is on the screen right now, so the next move starts there
  let reading = -1;

  const total = () => texts.total ?? points.reduce((sum, item) => sum + item.value, 0);
  const niceTop = (highest: number) => {
    const size = 10 ** Math.floor(Math.log10(Math.max(1, highest)));
    return [1, 2, 4, 6, 8, 10].map((step) => step * size).find((step) => step >= highest) ?? 10 * size;
  };
  const sample = (list: number[], place: number) => {
    const at = place * (list.length - 1);
    const low = Math.floor(at);
    return list[low] + ((list[low + 1] ?? list[low]) - list[low]) * (at - low);
  };
  const x = (index: number) => (points.length > 1 ? (index / (points.length - 1)) * width() : width() / 2);
  const y = (amount: number, top: number) => TOP + (1 - amount / top) * (plot.clientHeight - TOP - 1);
  const path = (list: number[], top: number) => {
    // A soft line that never rises above or falls below its own points (monotone cubic)
    const at = list.map((amount, index) => [x(index), y(amount, top)]);
    if (at.length === 1) return `M${at[0]}h0.01`;
    const slopes = at.slice(1).map(([left, height], index) => (height - at[index][1]) / (left - at[index][0]));
    const lean = at.map((_, index) => {
      const [a, b] = [slopes[index - 1] ?? slopes[index], slopes[index] ?? slopes[index - 1]];
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    });
    return at
      .map(([left, height], index) => {
        if (!index) return `M${left},${height}`;
        const [before, third] = [at[index - 1], (left - at[index - 1][0]) / 3];
        return `C${before[0] + third},${before[1] + lean[index - 1] * third} ${left - third},${height - lean[index] * third} ${left},${height}`;
      })
      .join("");
  };

  const paint = ({ now: values, before: earlier, top, sum }: ChartFrame) => {
    now.setAttribute("d", path(values, top));
    before.setAttribute("d", path(earlier, top));
    if (value && reading < 0) value.textContent = format(sum);
  };
  const paintGrid = (top: number) => {
    grid.replaceChildren(
      ...[top, top / 2, 0].flatMap((amount) => {
        const height = y(amount, top);
        const line = draw("line", { x1: 0, x2: width(), y1: height, y2: height });
        return amount ? [line, draw("text", { x: plot.clientWidth, y: height + 4, "text-anchor": "end" }, format(amount, true))] : [line];
      }),
    );
  };

  const read = (index: number) => {
    reading = index;
    const isReading = index >= 0;
    root.toggleAttribute("data-reading", isReading);
    onRead(index);
    if (!isReading) {
      if (value) value.textContent = format(total());
      note.textContent = texts.note;
      plot.setAttribute("aria-valuetext", `${texts.legend[0]}: ${format(total())}`);
      return;
    }
    const item = points[index];
    if (!item || !shown) return;
    const left = x(index);
    for (const [key, amount] of Object.entries({ x1: left, x2: left, y1: TOP, y2: plot.clientHeight }))
      cross.setAttribute(key, String(amount));
    for (const [dot, amount] of [
      [dotBefore, item.before],
      [dotNow, item.value],
    ] as const) {
      dot.setAttribute("cx", String(left));
      dot.setAttribute("cy", String(y(amount, shown.top)));
    }
    if (value) value.textContent = format(item.value);
    note.textContent = `${item.label}, ${format(item.before)} before`;
    plot.setAttribute("aria-valuenow", String(index));
    plot.setAttribute("aria-valuetext", `${item.label}: ${format(item.value)}, ${format(item.before)} before`);
  };

  plot.tabIndex = 0;
  for (const [name, text] of Object.entries({ role: "slider", "aria-valuemin": 0, "aria-valuenow": 0 }))
    plot.setAttribute(name, String(text));
  const readAt = (event: PointerEvent) => {
    const box = plot.getBoundingClientRect();
    read(Math.max(0, Math.min(points.length - 1, Math.round(((event.clientX - box.left) / width()) * (points.length - 1)))));
  };
  plot.addEventListener("pointerdown", readAt);
  plot.addEventListener("pointermove", readAt);
  for (const name of ["pointerleave", "pointercancel", "blur"]) plot.addEventListener(name, () => read(-1));
  plot.addEventListener("pointerup", (event) => event.pointerType !== "mouse" && read(-1));
  plot.addEventListener("keydown", (event) => {
    const last = points.length - 1;
    const next = byKey(event, {
      ArrowLeft: reading < 0 ? last : Math.max(0, reading - 1),
      ArrowRight: Math.min(last, reading + 1),
      Home: 0,
      End: last,
      Escape: -1,
    });
    if (next === undefined) return;
    event.preventDefault();
    read(next);
  });
  new ResizeObserver(() => {
    if (!shown) return;
    paintGrid(shown.top);
    paint(shown);
  }).observe(plot);

  return {
    show(next: ChartPoint[], { note: text, legend: names, total: whole }: ChartTexts) {
      points = next;
      texts = { note: text, legend: names, total: whole };
      const top = niceTop(Math.max(...points.flatMap((item) => [item.value, item.before])));
      const goal = { now: points.map((item) => item.value), before: points.map((item) => item.before), top, sum: total() };
      const flat = points.map(() => 0);
      const last = shown;
      const stretch = (list: number[], highest: number) =>
        flat.map((_, index) => (sample(list, points.length > 1 ? index / (points.length - 1) : 0) / highest) * top);
      const from = last
        ? { now: stretch(last.now, last.top), before: stretch(last.before, last.top), sum: last.sum }
        : { now: flat, before: flat, sum: 0 };
      plot.setAttribute("aria-valuemax", String(points.length - 1));
      read(-1);
      legend.replaceChildren(...names.map((name) => make("span", {}, make("i"), make("b", {}, name))));
      const middle = Math.floor((points.length - 1) / 2);
      days.replaceChildren(...[...new Set([0, middle, points.length - 1])].map((index) => make("span", {}, points[index].label)));
      readers.replaceChildren(
        make(
          "table",
          {},
          make("tr", {}, ...["Time", ...names].map((name) => make("th", {}, name))),
          ...points.map((item) =>
            make("tr", {}, make("td", {}, item.label), make("td", {}, format(item.value)), make("td", {}, format(item.before))),
          ),
        ),
      );
      paintGrid(top);
      const mix = (a: number[], b: number[], time: number) => a.map((amount, index) => amount + (b[index] - amount) * time);
      move((time) => {
        shown =
          time === 1
            ? goal
            : {
                now: mix(from.now, goal.now, time),
                before: mix(from.before, goal.before, time),
                top,
                sum: from.sum + (goal.sum - from.sum) * time,
              };
        paint(shown);
      });
    },
  };
}
