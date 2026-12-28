// Behavior for data.css: a line chart and a table. No dependencies. Load it before the script that uses it.
//   const chart = createChart(element, { format });
//   chart.show([{ label, value, before }], { total, note, legend: [now, before] });   total is optional, the sum by default
//   const table = createTable(element, { columns, rows, groupBy, onChange });
// The markup is in examples/dashboard.html and examples/table.html.

const STILL = matchMedia("(prefers-reduced-motion: reduce)");
const SVG = "http://www.w3.org/2000/svg";

function make(name, props = {}, ...children) {
  const element = document.createElement(name);
  for (const [key, value] of Object.entries(props)) {
    if (key in element && key !== "role") element[key] = value;
    else element.setAttribute(key, value);
  }
  element.append(...children);
  return element;
}

function draw(name, props = {}, ...children) {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(props)) element.setAttribute(key, value);
  element.append(...children);
  return element;
}

// Calls step(0 to 1) until the move is over. A new move on the same thing replaces the old one.
function mover(length) {
  let frame;
  return (step) => {
    cancelAnimationFrame(frame);
    if (STILL.matches) return step(1);
    const start = performance.now();
    const next = () => {
      const time = Math.min(1, (performance.now() - start) / length);
      step(time === 1 ? 1 : 1 - Math.exp(-6 * time) * (1 + 6 * time)); // a spring with no bounce
      if (time < 1) frame = requestAnimationFrame(next);
    };
    next();
  };
}

function createChart(root, { format, onRead = () => {} }) {
  const value = root.querySelector(".chart-value");
  const note = root.querySelector(".chart-note");
  const plot = root.querySelector(".chart-plot");
  const days = root.querySelector(".chart-days");
  const legend = root.querySelector(".chart-legend");
  const readers = root.querySelector(".for-readers");
  const [grid, before, now, point] = [draw("g", { class: "chart-grid" }), draw("path", { class: "chart-before" }), draw("path", { class: "chart-now" }), draw("g", { class: "chart-point" })];
  const [cross, dotBefore, dotNow] = [draw("line"), draw("circle", { r: 5 }), draw("circle", { r: 6 })];
  point.append(cross, dotBefore, dotNow);
  plot.append(draw("svg", { "aria-hidden": "true" }, grid, before, now, point));
  const move = mover(700);
  const TOP = 8;
  const AXIS = 44; // room for the numbers at the end of the lines, so they never touch the data
  const width = () => plot.clientWidth - AXIS;
  let points = [];
  let texts = {};
  let shown = null; // what is on the screen right now, so the next move starts there
  let reading = -1;

  const total = () => texts.total ?? points.reduce((sum, item) => sum + item.value, 0);
  const niceTop = (highest) => {
    const size = 10 ** Math.floor(Math.log10(Math.max(1, highest)));
    return [1, 2, 4, 6, 8, 10].map((step) => step * size).find((step) => step >= highest) ?? 10 * size;
  };
  const sample = (list, part) => {
    const at = part * (list.length - 1);
    const low = Math.floor(at);
    return list[low] + ((list[low + 1] ?? list[low]) - list[low]) * (at - low);
  };
  const x = (index) => (points.length > 1 ? (index / (points.length - 1)) * width() : width() / 2);
  const y = (amount, top) => TOP + (1 - amount / top) * (plot.clientHeight - TOP - 1);
  const path = (list, top) => {
    // A soft line that never rises above or falls below its own points (monotone cubic)
    const at = list.map((amount, index) => [x(index), y(amount, top)]);
    if (at.length === 1) return `M${at[0]}h0.01`;
    const slopes = at.slice(1).map(([left, height], index) => (height - at[index][1]) / (left - at[index][0]));
    const lean = at.map((_, index) => {
      const [a, b] = [slopes[index - 1] ?? slopes[index], slopes[index] ?? slopes[index - 1]];
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    });
    return at.map(([left, height], index) => {
      if (!index) return `M${left},${height}`;
      const [before, third] = [at[index - 1], (left - at[index - 1][0]) / 3];
      return `C${before[0] + third},${before[1] + lean[index - 1] * third} ${left - third},${height - lean[index] * third} ${left},${height}`;
    }).join("");
  };

  const paint = ({ now: values, before: earlier, top, sum }) => {
    now.setAttribute("d", path(values, top));
    before.setAttribute("d", path(earlier, top));
    if (value && reading < 0) value.textContent = format(sum);
  };
  const paintGrid = (top) => {
    grid.replaceChildren(...[top, top / 2, 0].flatMap((amount) => {
      const height = y(amount, top);
      const line = draw("line", { x1: 0, x2: width(), y1: height, y2: height });
      return amount ? [line, draw("text", { x: plot.clientWidth, y: height + 4, "text-anchor": "end" }, format(amount, true))] : [line];
    }));
  };

  const read = (index) => {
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
    const left = x(index);
    for (const [key, amount] of [["x1", left], ["x2", left], ["y1", TOP], ["y2", plot.clientHeight]]) cross.setAttribute(key, amount);
    for (const [dot, amount] of [[dotBefore, item.before], [dotNow, item.value]]) {
      dot.setAttribute("cx", left);
      dot.setAttribute("cy", y(amount, shown.top));
    }
    if (value) value.textContent = format(item.value);
    note.textContent = `${item.label}, ${format(item.before)} before`;
    plot.setAttribute("aria-valuenow", index);
    plot.setAttribute("aria-valuetext", `${item.label}: ${format(item.value)}, ${format(item.before)} before`);
  };

  plot.tabIndex = 0;
  for (const [name, text] of Object.entries({ role: "slider", "aria-valuemin": 0, "aria-valuenow": 0 })) plot.setAttribute(name, text);
  const readAt = (event) => {
    const box = plot.getBoundingClientRect();
    read(Math.max(0, Math.min(points.length - 1, Math.round(((event.clientX - box.left) / width()) * (points.length - 1)))));
  };
  plot.addEventListener("pointerdown", readAt);
  plot.addEventListener("pointermove", readAt);
  for (const name of ["pointerleave", "pointercancel", "blur"]) plot.addEventListener(name, () => read(-1));
  plot.addEventListener("pointerup", (event) => event.pointerType !== "mouse" && read(-1));
  plot.addEventListener("keydown", (event) => {
    const last = points.length - 1;
    const next = { ArrowLeft: reading < 0 ? last : Math.max(0, reading - 1), ArrowRight: Math.min(last, reading + 1), Home: 0, End: last, Escape: -1 }[event.key];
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
    show(next, { note: text, legend: names, total: whole }) {
      points = next;
      texts = { note: text, legend: names, total: whole };
      const top = niceTop(Math.max(...points.flatMap((item) => [item.value, item.before])));
      const goal = { now: points.map((item) => item.value), before: points.map((item) => item.before), top, sum: total() };
      const flat = points.map(() => 0);
      const from = shown
        ? { now: flat.map((_, index) => (sample(shown.now, points.length > 1 ? index / (points.length - 1) : 0) / shown.top) * top), before: flat.map((_, index) => (sample(shown.before, points.length > 1 ? index / (points.length - 1) : 0) / shown.top) * top), sum: shown.sum }
        : { now: flat, before: flat, sum: 0 };
      plot.setAttribute("aria-valuemax", points.length - 1);
      read(-1);
      legend.replaceChildren(...names.map((name) => make("span", {}, make("i"), make("b", {}, name))));
      const middle = Math.floor((points.length - 1) / 2);
      days.replaceChildren(...[...new Set([0, middle, points.length - 1])].map((index) => make("span", {}, points[index].label)));
      readers.replaceChildren(make("table", {}, make("tr", {}, ...["Time", ...names].map((name) => make("th", {}, name))), ...points.map((item) => make("tr", {}, make("td", {}, item.label), make("td", {}, format(item.value)), make("td", {}, format(item.before))))));
      paintGrid(top);
      const mix = (a, b, part) => a.map((amount, index) => amount + (b[index] - amount) * part);
      move((part) => {
        shown = part === 1 ? goal : { now: mix(from.now, goal.now, part), before: mix(from.before, goal.before, part), top, sum: from.sum + (goal.sum - from.sum) * part };
        paint(shown);
      });
    },
  };
}

function createTable(root, { columns, rows, groupBy, onChange = () => {} }) {
  const frame = root.querySelector(".table-frame");
  const search = root.querySelector("[data-search]");
  const group = root.querySelector("[data-group]");
  const addButton = root.querySelector("[data-add-row]");
  const bar = root.querySelector(".table-bar");
  const record = root.querySelector("[data-record]");
  const main = columns[0];
  const choice = columns.find(({ key }) => key === groupBy);
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
  const ARROW = '<svg width="12" height="12" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M204.24,116.24a6,6,0,0,1-8.48,0L134,54.49V216a6,6,0,0,1-12,0V54.49L60.24,116.24a6,6,0,0,1-8.48-8.48l72-72a6,6,0,0,1,8.48,0l72,72A6,6,0,0,1,204.24,116.24Z"/></svg>';
  const PHONE = matchMedia("(max-width: 767px)");
  const CHECKED = "aria-pressed";
  const PERIODS = { Today: 0, "Last 7 days": 6, "Last 30 days": 29 };
  const ORDER = { text: ["A to Z", "Z to A"], choice: ["First to last", "Last to first"], money: ["Lowest first", "Highest first"], date: ["Oldest first", "Newest first"] };
  const filters = new Map(); // column key: chosen values, words, [from, to] or a period
  const filterButton = root.querySelector("[data-filter]");
  const picked = new Set();
  const nodes = new Map();
  let sort = null;
  let isGrouped = false;
  let active = null; // { row, key }, the cell the keyboard is on
  let choosing = null;

  const table = make("table", { className: "data-table", role: "grid" });
  table.setAttribute("aria-label", root.dataset.name ?? "Records");
  const [head, body, foot] = [make("thead"), make("tbody"), make("tfoot")];
  table.append(head, body, foot);
  frame.append(table);
  const panel = make("div", { className: "select-panel choice-panel", popover: "auto", role: "listbox" });
  panel.dataset.attached = "";
  const filterPanel = make("div", { className: "select-panel filter-panel", popover: "auto", role: "dialog" });
  root.append(panel, filterPanel);

  const show = (row, column) => {
    const value = row[column.key];
    if (column.type === "money") return money.format(value);
    if (column.type === "date") return date.format(value);
    if (column.type === "choice" && column.tones) return make("span", { className: "status", "data-tone": column.tones[value] ?? "" }, value);
    return value;
  };
  const valueOf = (row, column) => (column.type === "money" ? row[column.key].toFixed(2) : row[column.key]);
  const compare = (a, b) => {
    const { key } = sort;
    const column = columns.find((item) => item.key === key);
    const rank = (row) => (column.type === "choice" ? column.choices.indexOf(row[key]) : row[key]);
    const [first, second] = [rank(a), rank(b)];
    return (typeof first === "string" ? first.localeCompare(second) : first - second) * (sort.isDown ? -1 : 1);
  };
  const passes = (row, column) => {
    const filter = filters.get(column.key);
    if (!filter) return true;
    const value = row[column.key];
    if (column.type === "choice") return filter.has(value);
    if (column.type === "text") return value.toLowerCase().includes(filter.toLowerCase());
    if (column.type === "money") return value >= (filter[0] ?? -Infinity) && value <= (filter[1] ?? Infinity);
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - PERIODS[filter]);
    return value >= from;
  };
  const describe = (column) => {
    const filter = filters.get(column.key);
    if (!filter) return "";
    if (column.type === "choice") return filter.size === 1 ? [...filter][0] : `${filter.size} chosen`;
    if (column.type !== "money") return filter;
    const [from, to] = filter.map((amount) => amount !== undefined && money.format(amount));
    return from && to ? `${from} to ${to}` : from ? `From ${from}` : `Up to ${to}`;
  };
  const setFilter = (column, value) => {
    const isEmpty = !value || value.size === 0 || (Array.isArray(value) && value.every((amount) => amount === undefined));
    if (isEmpty) filters.delete(column.key);
    else filters.set(column.key, value);
    render();
  };
  const found = () => {
    const words = search?.value.trim().toLowerCase() ?? "";
    const kept = rows.filter((row) => (!words || columns.some((column) => String(row[column.key]).toLowerCase().includes(words))) && columns.every((column) => passes(row, column)));
    return sort ? [...kept].sort(compare) : kept;
  };
  const groupsOf = (kept) => (isGrouped ? choice.choices.map((name) => [name, kept.filter((row) => row[choice.key] === name)]).filter(([, inside]) => inside.length) : [[null, kept]]);
  const sumOf = (inside) => {
    const column = columns.find(({ type }) => type === "money");
    return column ? money.format(inside.reduce((sum, row) => sum + row[column.key], 0)) : "";
  };
  const countOf = (count) => `${count} ${count === 1 ? (root.dataset.one ?? "record") : (root.dataset.many ?? "records")}`;

  const change = (row, key, value) => {
    if (row[key] === value) return;
    row[key] = value;
    onChange(row, key, value);
    render();
  };

  const cellOf = (row, key) => nodes.get(row)?.querySelector(`[data-key="${key}"]`);
  const focus = (row, key) => {
    active = { row, key };
    const cell = cellOf(row, key);
    table.querySelectorAll("td[tabindex='0']").forEach((other) => (other.tabIndex = -1));
    if (!cell) return;
    cell.tabIndex = 0;
    cell.focus();
    cell.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  // Opens a list of choices beside a cell, a button or for all chosen rows
  const choose = (anchor, column, current, done) => {
    choosing = anchor;
    panel.replaceChildren(...column.choices.map((name) => {
      const option = make("div", { className: "option", role: "option", tabIndex: -1 }, make("span", { className: `option-label${column.tones ? " status" : ""}`, "data-tone": column.tones?.[name] ?? "" }, name));
      option.setAttribute("aria-selected", String(name === current));
      option.addEventListener("click", () => {
        panel.hidePopover();
        done(name);
      });
      return option;
    }));
    panel.showPopover();
    const box = anchor.getBoundingClientRect();
    const isBelow = box.bottom + panel.offsetHeight + 16 < innerHeight;
    panel.style.left = `${Math.max(12, Math.min(box.left, innerWidth - panel.offsetWidth - 12))}px`;
    panel.style.top = `${isBelow ? box.bottom + 6 : box.top - panel.offsetHeight - 6}px`;
    (panel.querySelector("[aria-selected='true']") ?? panel.firstElementChild).focus({ focusVisible: false });
  };
  panel.addEventListener("keydown", (event) => {
    const options = [...panel.children];
    const at = options.indexOf(document.activeElement);
    const next = { ArrowDown: options[at + 1], ArrowUp: options[at - 1], Home: options[0], End: options.at(-1) }[event.key];
    if (next) next.focus();
    else if (event.key === "Enter" || event.key === " ") options[at]?.click();
    else if (event.key === "Escape") {
      panel.hidePopover();
      choosing?.focus();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  });
  frame.addEventListener("scroll", () => panel.matches(":popover-open") && panel.hidePopover());

  // Sorting and filtering for one column. On a phone the same panel is a sheet, with the list of columns first.
  const option = (text, isOn, press, tone) => {
    const item = make("button", { className: "option", type: "button" }, make("span", { className: `option-label${tone === undefined ? "" : " status"}`, "data-tone": tone ?? "" }, text));
    item.setAttribute(CHECKED, String(isOn));
    item.addEventListener("click", press);
    return item;
  };
  const showColumn = (column, hasBack) => {
    const again = () => showColumn(column, hasBack);
    const title = make("div", { className: "filter-top" }, make("strong", {}, column.label));
    if (hasBack) {
      const back = make("button", { className: "icon-button icon-button-plain", type: "button" });
      back.setAttribute("aria-label", "Back to the columns");
      back.innerHTML = '<svg width="18" height="18" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M165.66,202.34a8,8,0,0,1-11.32,11.32l-80-80a8,8,0,0,1,0-11.32l80-80a8,8,0,0,1,11.32,11.32L91.31,128Z"/></svg>';
      back.addEventListener("click", showColumns);
      title.prepend(back);
    }
    const sorting = ORDER[column.type].map((text, index) => {
      const isOn = sort?.key === column.key && sort.isDown === Boolean(index);
      return option(text, isOn, () => {
        sort = isOn ? null : { key: column.key, isDown: Boolean(index) };
        render();
        again();
        filterPanel.querySelectorAll(".option")[index].focus({ focusVisible: false });
      });
    });

    const filter = filters.get(column.key);
    let fields;
    if (column.type === "choice" || column.type === "date") {
      const names = column.type === "choice" ? column.choices : Object.keys(PERIODS);
      fields = names.map((name, index) => option(name, column.type === "choice" ? Boolean(filter?.has(name)) : filter === name, () => {
        if (column.type === "choice") {
          const chosen = new Set(filter);
          if (!chosen.delete(name)) chosen.add(name);
          setFilter(column, chosen);
        } else setFilter(column, filter === name ? null : name);
        again();
        filterPanel.querySelectorAll(".option")[ORDER[column.type].length + index].focus({ focusVisible: false });
      }, column.tones ? (column.tones[name] ?? "") : undefined));
    } else {
      const inputs = (column.type === "text" ? ["Contains"] : ["From", "To"]).map((name, index) => {
        const input = make("input", { className: "input", id: `filter-${column.key}-${index}`, value: column.type === "text" ? (filter ?? "") : (filter?.[index] ?? "") });
        if (column.type === "money") input.inputMode = "decimal";
        return [name, input];
      });
      const read = () => {
        const values = inputs.map(([, input]) => input.value.trim());
        const amounts = values.map((text) => (text === "" || Number.isNaN(Number(text)) ? undefined : Number(text)));
        setFilter(column, column.type === "text" ? values[0] : amounts);
        clear.hidden = !filters.has(column.key);
      };
      fields = [make("div", { className: "form-card" }, ...inputs.map(([name, input]) => {
        input.addEventListener("input", read);
        return make("div", { className: "form-row" }, make("label", { htmlFor: input.id }, name), input);
      }))];
    }
    const clear = make("button", { className: "button", type: "button", hidden: !filters.has(column.key) }, make("span", {}, "Clear filter"));
    clear.addEventListener("click", () => {
      setFilter(column, null);
      again();
      filterPanel.querySelector(".option").focus({ focusVisible: false });
    });
    filterPanel.setAttribute("aria-label", `Sort and filter, ${column.label}`);
    filterPanel.replaceChildren(title, ...sorting, make("span", { className: "filter-name" }, "Show only"), ...fields, clear);
  };
  const showColumns = () => {
    const items = columns.map((column) => {
      const item = option(column.label, false, () => {
        showColumn(column, true);
        filterPanel.querySelector("button").focus({ focusVisible: false });
      });
      item.removeAttribute(CHECKED);
      item.append(make("span", { className: "quiet" }, describe(column)));
      item.insertAdjacentHTML("beforeend", '<svg width="18" height="18" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z"/></svg>');
      return item;
    });
    filterPanel.setAttribute("aria-label", "Sort and filter");
    filterPanel.replaceChildren(make("div", { className: "filter-top" }, make("strong", {}, "Sort and filter")), ...items);
  };
  const openFilter = (anchor) => {
    filterPanel.showPopover({ source: anchor });
    if (!PHONE.matches) {
      const box = anchor.getBoundingClientRect();
      filterPanel.style.left = `${Math.max(12, Math.min(box.left, innerWidth - filterPanel.offsetWidth - 12))}px`;
      filterPanel.style.top = `${box.bottom + 6}px`;
    } else filterPanel.style.cssText = "";
    filterPanel.querySelector("button")?.focus({ focusVisible: false });
  };
  // The page would close the panel on the press and open it again on the release, so a second press only closes it.
  let closedAt = -Infinity;
  filterPanel.addEventListener("beforetoggle", (event) => event.newState === "closed" && (closedAt = performance.now()));
  const toggleFilter = (anchor, fill) => {
    if (filterPanel.anchor === anchor && performance.now() - closedAt < 300) return;
    filterPanel.anchor = anchor;
    fill();
    openFilter(anchor);
  };
  filterButton?.addEventListener("click", () => toggleFilter(filterButton, showColumns));

  const edit = (row, key, typed) => {
    const column = columns.find((item) => item.key === key);
    const cell = cellOf(row, key);
    if (!cell || column.type === "date") return;
    if (column.type === "choice") {
      choose(cell, column, row[key], (value) => {
        change(row, key, value);
        focus(row, key);
      });
      return;
    }
    const input = make("input", { className: "cell-input", value: typed ?? valueOf(row, column) });
    input.setAttribute("aria-label", column.label);
    if (column.type === "money") input.inputMode = "decimal";
    let isOver = false;
    const finish = (isSaved) => {
      if (isOver) return;
      isOver = true;
      const value = column.type === "money" ? Number(input.value.replace(/[^\d.-]/g, "")) : input.value.trim();
      cell.replaceChildren(show(row, column));
      if (isSaved && value !== "" && !Number.isNaN(value)) change(row, key, value);
    };
    cell.replaceChildren(input);
    input.focus();
    if (typed === undefined) input.select();
    input.addEventListener("blur", () => finish(true));
    input.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (!["Enter", "Escape", "Tab"].includes(event.key)) return;
      event.preventDefault();
      finish(event.key !== "Escape");
      if (event.key === "Escape") return focus(row, key);
      step(row, key, event.key === "Enter" ? [0, 1] : [event.shiftKey ? -1 : 1, 0]);
    });
  };

  const step = (row, key, [across, down]) => {
    const order = [...body.querySelectorAll("tr:not(.group-row)")].map((line) => line.record);
    const next = order[order.indexOf(row) + down] ?? row;
    const at = columns.findIndex((column) => column.key === key);
    focus(next, columns[Math.max(0, Math.min(columns.length - 1, at + across))].key);
  };

  body.addEventListener("click", (event) => {
    const cell = event.target.closest("td[data-key]");
    if (!cell || cell.querySelector("input")) return;
    const { record: row } = cell.parentElement;
    if (record && cell.dataset.key === main.key && PHONE.matches) return openRecord(row); // the whole record, without scrolling sideways
    const wasActive = active?.row === row && active.key === cell.dataset.key && cell.dataset.type !== "text";
    focus(row, cell.dataset.key);
    if (cell.dataset.type === "choice" || (wasActive && cell.dataset.type !== "date")) edit(row, cell.dataset.key);
  });
  body.addEventListener("dblclick", (event) => {
    const cell = event.target.closest("td[data-key]");
    if (cell && !cell.querySelector("input") && cell.dataset.type !== "choice") edit(cell.parentElement.record, cell.dataset.key);
  });
  body.addEventListener("keydown", (event) => {
    const cell = event.target.closest("td[data-key]");
    if (!cell || event.target !== cell) return;
    const { record: row } = cell.parentElement;
    const { key } = cell.dataset;
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (way) step(row, key, way);
    else if (event.key === "Enter" || event.key === "F2") edit(row, key);
    else if (event.key.length === 1 && event.key !== " " && !event.metaKey && !event.ctrlKey && !event.altKey && cell.dataset.type !== "choice") edit(row, key, event.key);
    else return;
    event.preventDefault();
  });

  const pick = (row, isPicked) => {
    if (isPicked) picked.add(row);
    else picked.delete(row);
    paintPicked();
  };
  const paintPicked = () => {
    table.toggleAttribute("data-picking", picked.size > 0);
    for (const [row, line] of nodes) line.querySelector(".pick input").checked = picked.has(row);
    const all = head.querySelector(".all");
    const kept = found();
    if (all) {
      all.checked = kept.length > 0 && kept.every((row) => picked.has(row));
    }
    if (!bar) return;
    if (picked.size) bar.querySelector("[data-count]").textContent = `${picked.size} selected`;
    bar.hidden = !picked.size;
  };

  const paintHead = () => {
    const all = make("input", { type: "checkbox", className: "all" });
    all.setAttribute("aria-label", "Select all");
    all.addEventListener("change", () => {
      found().forEach((row) => (all.checked ? picked.add(row) : picked.delete(row)));
      paintPicked();
    });
    head.replaceChildren(make("tr", {}, make("th", { className: "pick", scope: "col" }, make("label", {}, all)), ...columns.map((column) => {
      const button = make("button", { type: "button" }, make("span", {}, column.label), make("span", { className: "filter-mark" }, make("span", { className: "for-readers" }, ", filtered")));
      button.insertAdjacentHTML("beforeend", ARROW);
      const cell = make("th", { scope: "col", className: column === main ? "main-cell" : "" }, button);
      cell.dataset.type = column.type;
      cell.dataset.sort = column.key;
      button.setAttribute("aria-haspopup", "dialog");
      button.addEventListener("click", () => toggleFilter(button, () => showColumn(column, false)));
      return cell;
    })));
  };

  const lineOf = (row) => {
    let line = nodes.get(row);
    if (!line) {
      const box = make("input", { type: "checkbox" });
      box.addEventListener("change", () => pick(row, box.checked));
      line = make("tr", {}, make("td", { className: "pick" }, make("label", {}, make("span", {}), box)), ...columns.map((column) => {
        const cell = make("td", { tabIndex: -1, className: column === main ? "main-cell" : "" });
        cell.dataset.key = column.key;
        cell.dataset.type = column.type;
        return cell;
      }));
      line.record = row;
      nodes.set(row, line);
    }
    columns.forEach((column, index) => {
      const cell = line.children[index + 1];
      if (!cell.querySelector("input")) cell.replaceChildren(show(row, column));
    });
    line.querySelector(".pick input").setAttribute("aria-label", `Select ${row[main.key]}`);
    return line;
  };

  const render = () => {
    const wasAt = new Map([...body.children].filter((line) => line.record).map((line) => [line.record, line.getBoundingClientRect().top]));
    const kept = found();
    const groups = groupsOf(kept);
    let number = 0;
    const lines = groups.flatMap(([name, inside]) => {
      const own = inside.map((row) => {
        const line = lineOf(row);
        line.querySelector(".pick span").textContent = ++number;
        return line;
      });
      if (!name) return own;
      const title = make("td", { colSpan: columns.length + 1 }, make("span", { className: "group-name" }, make("span", { className: "status", "data-tone": choice.tones?.[name] ?? "" }, name), make("span", { className: "quiet" }, `${countOf(inside.length)}, ${sumOf(inside)}`)));
      return [make("tr", { className: "group-row" }, title), ...own];
    });
    if (!lines.length) lines.push(make("tr", { className: "group-row" }, make("td", { colSpan: columns.length + 1 }, "Nothing matches")));
    body.replaceChildren(...lines);
    if (active && !body.querySelector("td[tabindex='0']")) active = null;
    if (!active) body.querySelector("td[data-key]")?.setAttribute("tabindex", "0");
    head.querySelectorAll("[data-sort]").forEach((cell) => cell.toggleAttribute("data-filtered", filters.has(cell.dataset.sort)));
    filterButton?.setAttribute("aria-pressed", String(filters.size > 0));
    head.querySelectorAll("[data-sort]").forEach((cell) => cell.setAttribute("aria-sort", sort?.key === cell.dataset.sort ? (sort.isDown ? "descending" : "ascending") : "none"));
    foot.replaceChildren(make("tr", {}, make("td", { className: "pick" }), ...columns.map((column, index) => {
      const cell = make("td", { className: index ? "" : "main-cell" }, index ? (column.type === "money" ? sumOf(kept) : "") : kept.length === rows.length ? countOf(rows.length) : `${kept.length} of ${countOf(rows.length)}`);
      cell.dataset.type = column.type;
      return cell;
    })));
    paintPicked();

    // Rows slide to their new place instead of jumping
    if (STILL.matches || !table.offsetParent) return;
    for (const line of body.children) {
      const from = wasAt.get(line.record);
      const distance = from === undefined ? 0 : from - line.getBoundingClientRect().top;
      if (Math.abs(distance) > 1) line.animate([{ transform: `translateY(${distance}px)` }, { transform: "none" }], { duration: 450, easing: getComputedStyle(root).getPropertyValue("--spring") });
    }
  };

  const openRecord = (row) => {
    record.querySelector("[data-fields]").replaceChildren(...columns.filter(({ type }) => type === "text" || type === "money").map((column) => {
      const id = `record-${column.key}`;
      const input = make("input", { className: "input", id, value: valueOf(row, column) });
      if (column.type === "money") input.inputMode = "decimal";
      input.addEventListener("change", () => {
        const value = column.type === "money" ? Number(input.value.replace(/[^\d.-]/g, "")) : input.value.trim();
        if (value !== "" && !Number.isNaN(value)) change(row, column.key, value);
      });
      return make("div", { className: "form-row" }, make("label", { htmlFor: id }, column.label), input);
    }));
    record.querySelector("[data-choices]").replaceChildren(...(choice?.choices ?? []).map((name) => {
      const input = make("input", { type: "radio", name: "record-choice", checked: row[choice.key] === name });
      input.addEventListener("change", () => change(row, choice.key, name));
      return make("label", {}, make("span", { className: "status", "data-tone": choice.tones?.[name] ?? "" }, name), input);
    }));
    record.tabIndex = -1;
    record.showModal();
    record.focus({ focusVisible: false }); // not the first field, which would bring up the keyboard
  };

  search?.addEventListener("input", render);
  group?.addEventListener("click", () => {
    isGrouped = !isGrouped;
    group.setAttribute("aria-pressed", String(isGrouped));
    render();
  });
  addButton?.addEventListener("click", () => {
    const row = Object.fromEntries(columns.map(({ key, type, choices }) => [key, type === "money" ? 0 : type === "date" ? new Date() : type === "choice" ? choices[0] : ""]));
    if (search) search.value = "";
    filters.clear();
    sort = null;
    rows.push(row);
    render();
    focus(row, main.key);
    edit(row, main.key);
  });
  bar?.querySelector("[data-set]")?.addEventListener("click", (event) => {
    choose(event.currentTarget, choice, null, (value) => {
      for (const row of picked) {
        row[choice.key] = value;
        onChange(row, choice.key, value);
      }
      picked.clear();
      render();
    });
  });
  bar?.querySelector("[data-clear]")?.addEventListener("click", () => {
    picked.clear();
    paintPicked();
  });

  paintHead();
  render();
  return { render };
}
