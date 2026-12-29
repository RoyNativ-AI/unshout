"use strict";
(() => {
  // src/shared/dom.ts
  function need(root, selector) {
    const found = root.querySelector(selector);
    if (!found) throw new Error(`Missing in the markup: ${selector}`);
    return found;
  }
  var byKey = (event, actions) => actions[event.key];
  var indexOfFocused = (items) => items.findIndex((item) => item.matches(":focus"));

  // src/data/make.ts
  var SVG = "http://www.w3.org/2000/svg";
  function make(name, props = {}, ...children) {
    const element = document.createElement(name);
    for (const [key, value] of Object.entries(props)) {
      if (key in element && key !== "role") Object.assign(element, { [key]: value });
      else element.setAttribute(key, String(value));
    }
    element.append(...children);
    return element;
  }
  function draw(name, props = {}, ...children) {
    const element = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(props)) element.setAttribute(key, String(value));
    element.append(...children);
    return element;
  }

  // src/data/motion.ts
  var STILL = matchMedia("(prefers-reduced-motion: reduce)");
  function mover(length) {
    let frame = 0;
    return (step) => {
      cancelAnimationFrame(frame);
      if (STILL.matches) return step(1);
      const start = performance.now();
      const next = () => {
        const time = Math.min(1, (performance.now() - start) / length);
        step(time === 1 ? 1 : 1 - Math.exp(-6 * time) * (1 + 6 * time));
        if (time < 1) frame = requestAnimationFrame(next);
      };
      next();
    };
  }

  // src/data/chart.ts
  function createChart(root, { format, onRead = () => {
  } }) {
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
      draw("g", { class: "chart-point" })
    ];
    const [cross, dotBefore, dotNow] = [draw("line"), draw("circle", { r: 5 }), draw("circle", { r: 6 })];
    point.append(cross, dotBefore, dotNow);
    plot.append(draw("svg", { "aria-hidden": "true" }, grid, before, now, point));
    const move = mover(700);
    const TOP = 8;
    const AXIS = 44;
    const width = () => plot.clientWidth - AXIS;
    let points = [];
    let texts = { note: "", legend: ["", ""] };
    let shown = null;
    let reading = -1;
    const total = () => texts.total ?? points.reduce((sum, item) => sum + item.value, 0);
    const niceTop = (highest) => {
      const size = 10 ** Math.floor(Math.log10(Math.max(1, highest)));
      return [1, 2, 4, 6, 8, 10].map((step) => step * size).find((step) => step >= highest) ?? 10 * size;
    };
    const sample = (list, place) => {
      const at = place * (list.length - 1);
      const low = Math.floor(at);
      return list[low] + ((list[low + 1] ?? list[low]) - list[low]) * (at - low);
    };
    const x = (index) => points.length > 1 ? index / (points.length - 1) * width() : width() / 2;
    const y = (amount, top) => TOP + (1 - amount / top) * (plot.clientHeight - TOP - 1);
    const path = (list, top) => {
      const at = list.map((amount, index) => [x(index), y(amount, top)]);
      if (at.length === 1) return `M${at[0]}h0.01`;
      const slopes = at.slice(1).map(([left, height], index) => (height - at[index][1]) / (left - at[index][0]));
      const lean = at.map((_, index) => {
        const [a, b] = [slopes[index - 1] ?? slopes[index], slopes[index] ?? slopes[index - 1]];
        return a * b <= 0 ? 0 : 2 * a * b / (a + b);
      });
      return at.map(([left, height], index) => {
        if (!index) return `M${left},${height}`;
        const [before2, third] = [at[index - 1], (left - at[index - 1][0]) / 3];
        return `C${before2[0] + third},${before2[1] + lean[index - 1] * third} ${left - third},${height - lean[index] * third} ${left},${height}`;
      }).join("");
    };
    const paint = ({ now: values, before: earlier, top, sum }) => {
      now.setAttribute("d", path(values, top));
      before.setAttribute("d", path(earlier, top));
      if (value && reading < 0) value.textContent = format(sum);
    };
    const paintGrid = (top) => {
      grid.replaceChildren(
        ...[top, top / 2, 0].flatMap((amount) => {
          const height = y(amount, top);
          const line = draw("line", { x1: 0, x2: width(), y1: height, y2: height });
          return amount ? [line, draw("text", { x: plot.clientWidth, y: height + 4, "text-anchor": "end" }, format(amount, true))] : [line];
        })
      );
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
      if (!item || !shown) return;
      const left = x(index);
      for (const [key, amount] of Object.entries({ x1: left, x2: left, y1: TOP, y2: plot.clientHeight }))
        cross.setAttribute(key, String(amount));
      for (const [dot, amount] of [
        [dotBefore, item.before],
        [dotNow, item.value]
      ]) {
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
    const readAt = (event) => {
      const box = plot.getBoundingClientRect();
      read(Math.max(0, Math.min(points.length - 1, Math.round((event.clientX - box.left) / width() * (points.length - 1)))));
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
        Escape: -1
      });
      if (next === void 0) return;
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
        const last = shown;
        const stretch = (list, highest) => flat.map((_, index) => sample(list, points.length > 1 ? index / (points.length - 1) : 0) / highest * top);
        const from = last ? { now: stretch(last.now, last.top), before: stretch(last.before, last.top), sum: last.sum } : { now: flat, before: flat, sum: 0 };
        plot.setAttribute("aria-valuemax", String(points.length - 1));
        read(-1);
        legend.replaceChildren(...names.map((name) => make("span", {}, make("i"), make("b", {}, name))));
        const middle = Math.floor((points.length - 1) / 2);
        days.replaceChildren(...[.../* @__PURE__ */ new Set([0, middle, points.length - 1])].map((index) => make("span", {}, points[index].label)));
        readers.replaceChildren(
          make(
            "table",
            {},
            make("tr", {}, ...["Time", ...names].map((name) => make("th", {}, name))),
            ...points.map(
              (item) => make("tr", {}, make("td", {}, item.label), make("td", {}, format(item.value)), make("td", {}, format(item.before)))
            )
          )
        );
        paintGrid(top);
        const mix = (a, b, time) => a.map((amount, index) => amount + (b[index] - amount) * time);
        move((time) => {
          shown = time === 1 ? goal : {
            now: mix(from.now, goal.now, time),
            before: mix(from.before, goal.before, time),
            top,
            sum: from.sum + (goal.sum - from.sum) * time
          };
          paint(shown);
        });
      }
    };
  }

  // src/data/table/format.ts
  var MONEY = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  var DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
  var textIn = (row, key) => String(row[key]);
  var amountIn = (row, key) => Number(row[key]);
  var asMoney = (amount) => MONEY.format(amount);
  var statusOf = (name, tones) => make("span", { className: "status", "data-tone": tones?.[name] ?? "" }, name);
  function show(row, { key, type, tones }) {
    if (type === "money") return asMoney(amountIn(row, key));
    if (type === "date") return DATE.format(amountIn(row, key));
    return type === "choice" && tones ? statusOf(textIn(row, key), tones) : textIn(row, key);
  }
  var valueForInput = (row, { key, type }) => type === "money" ? amountIn(row, key).toFixed(2) : textIn(row, key);
  function valueFrom(input, { type }) {
    const value = type === "money" ? Number(input.value.replace(/[^\d.-]/g, "")) : input.value.trim();
    return value === "" || Number.isNaN(value) ? null : value;
  }
  function sumOf(rows, columns) {
    const column = columns.find(({ type }) => type === "money");
    return column ? asMoney(rows.reduce((sum, row) => sum + amountIn(row, column.key), 0)) : "";
  }

  // src/data/table/state.ts
  function columnOf(columns, key) {
    const column = columns.find((item) => item.key === key);
    if (!column) throw new Error(`No column with the key "${key}"`);
    return column;
  }

  // src/data/table/cells.ts
  function createCells({ body, columns, choiceList, change, open }) {
    let active = null;
    const cellOf = (row, key) => [...body.rows].find((line) => line.record === row)?.querySelector(`[data-key="${key}"]`);
    const focus = (row, key) => {
      active = { row, key };
      for (const other of body.querySelectorAll("td[tabindex='0']")) other.tabIndex = -1;
      const cell = cellOf(row, key);
      if (!cell) return;
      cell.tabIndex = 0;
      cell.focus();
      cell.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    const step = (row, key, [across, down]) => {
      const order = [...body.rows].flatMap((line) => line.record ? [line.record] : []);
      const at = columns.findIndex((column) => column.key === key) + across;
      focus(order[order.indexOf(row) + down] ?? row, columns[Math.max(0, Math.min(columns.length - 1, at))].key);
    };
    const type = (cell, row, column, typed) => {
      const { key, label } = column;
      const input = make("input", { className: "cell-input", value: typed ?? valueForInput(row, column), "aria-label": label });
      if (column.type === "money") input.inputMode = "decimal";
      let isOver = false;
      const finish = (isSaved) => {
        if (isOver) return;
        isOver = true;
        const value = valueFrom(input, column);
        cell.replaceChildren(show(row, column));
        if (isSaved && value !== null) change(row, key, value);
      };
      cell.replaceChildren(input);
      input.focus();
      if (typed === void 0) input.select();
      input.addEventListener("blur", () => finish(true));
      input.addEventListener("keydown", (event) => {
        event.stopPropagation();
        const way = byKey(event, { Enter: [0, 1], Tab: [event.shiftKey ? -1 : 1, 0], Escape: [0, 0] });
        if (!way) return;
        event.preventDefault();
        finish(event.key !== "Escape");
        step(row, key, way);
      });
    };
    const edit = (row, key, typed) => {
      const column = columnOf(columns, key);
      const cell = cellOf(row, key);
      if (!cell || column.type === "date") return;
      if (column.type !== "choice") return type(cell, row, column, typed);
      choiceList.open(cell, column, row[key], (value) => {
        change(row, key, value);
        focus(row, key);
      });
    };
    const placeOf = (event) => {
      const cell = event.target instanceof Element ? event.target.closest("td[data-key]") : null;
      const row = cell?.closest("tr")?.record;
      if (!cell || !row || cell.querySelector("input")) return null;
      return { cell, row, key: cell.dataset.key ?? "", type: cell.dataset.type };
    };
    body.addEventListener("click", (event) => {
      const place = placeOf(event);
      if (!place || open(place.row, place.key)) return;
      const { row, key, type: type2 } = place;
      const wasActive = active?.row === row && active.key === key;
      focus(row, key);
      if (type2 === "choice" || wasActive && type2 === "money") edit(row, key);
    });
    body.addEventListener("dblclick", (event) => {
      const place = placeOf(event);
      if (place && place.type !== "choice") edit(place.row, place.key);
    });
    body.addEventListener("keydown", (event) => {
      const place = placeOf(event);
      if (!place || event.target !== place.cell) return;
      const { row, key, type: type2 } = place;
      const way = byKey(event, { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] });
      const isLetter = event.key.length === 1 && event.key !== " " && !event.metaKey && !event.ctrlKey && !event.altKey;
      if (way) step(row, key, way);
      else if (event.key === "Enter" || event.key === "F2") edit(row, key);
      else if (isLetter && type2 !== "choice") edit(row, key, event.key);
      else return;
      event.preventDefault();
    });
    const keepReachable = () => {
      if (body.querySelector("td[tabindex='0']")) return;
      active = null;
      body.querySelector("td[data-key]")?.setAttribute("tabindex", "0");
    };
    return { focus, edit, keepReachable };
  }

  // src/shared/icons.ts
  var PATHS = {
    base: "M128,26C75.29,26,34,49.72,34,80v96c0,30.28,41.29,54,94,54s94-23.72,94-54V80C222,49.72,180.71,26,128,26Zm0,12c44.45,0,82,19.23,82,42s-37.55,42-82,42S46,102.77,46,80,83.55,38,128,38Zm82,138c0,22.77-37.55,42-82,42s-82-19.23-82-42V154.79C62,171.16,92.37,182,128,182s66-10.84,82-27.21Zm0-48c0,22.77-37.55,42-82,42s-82-19.23-82-42V106.79C62,123.16,92.37,134,128,134s66-10.84,82-27.21Z",
    table: "M224,50H32a6,6,0,0,0-6,6V192a14,14,0,0,0,14,14H216a14,14,0,0,0,14-14V56A6,6,0,0,0,224,50ZM38,110H82v36H38Zm56,0H218v36H94ZM218,62V98H38V62ZM38,192V158H82v36H40A2,2,0,0,1,38,192Zm178,2H94V158H218v34A2,2,0,0,1,216,194Z",
    view: "M245.48,125.57c-.34-.78-8.66-19.23-27.24-37.81C201,70.54,171.38,50,128,50S55,70.54,37.76,87.76c-18.58,18.58-26.9,37-27.24,37.81a6,6,0,0,0,0,4.88c.34.77,8.66,19.22,27.24,37.8C55,185.47,84.62,206,128,206s73-20.53,90.24-37.75c18.58-18.58,26.9-37,27.24-37.8A6,6,0,0,0,245.48,125.57ZM128,194c-31.38,0-58.78-11.42-81.45-33.93A134.77,134.77,0,0,1,22.69,128,134.56,134.56,0,0,1,46.55,95.94C69.22,73.42,96.62,62,128,62s58.78,11.42,81.45,33.94A134.56,134.56,0,0,1,233.31,128C226.94,140.21,195,194,128,194Zm0-112a46,46,0,1,0,46,46A46.06,46.06,0,0,0,128,82Zm0,80a34,34,0,1,1,34-34A34,34,0,0,1,128,162Z",
    card: "M224,50H32A14,14,0,0,0,18,64V192a14,14,0,0,0,14,14H224a14,14,0,0,0,14-14V64A14,14,0,0,0,224,50ZM32,62H224a2,2,0,0,1,2,2V90H30V64A2,2,0,0,1,32,62ZM224,194H32a2,2,0,0,1-2-2V102H226v90A2,2,0,0,1,224,194Zm-18-26a6,6,0,0,1-6,6H168a6,6,0,0,1,0-12h32A6,6,0,0,1,206,168Zm-64,0a6,6,0,0,1-6,6H120a6,6,0,0,1,0-12h16A6,6,0,0,1,142,168Z",
    bill: "M182,104a6,6,0,0,1-6,6H80a6,6,0,0,1,0-12h96A6,6,0,0,1,182,104Zm-6,26H80a6,6,0,0,0,0,12h96a6,6,0,0,0,0-12Zm54-74V208a6,6,0,0,1-2.85,5.1,5.93,5.93,0,0,1-3.15.9,6,6,0,0,1-2.68-.63L192,198.71l-29.32,14.66a6,6,0,0,1-5.36,0L128,198.71,98.68,213.37a6,6,0,0,1-5.36,0L64,198.71,34.68,213.37A6,6,0,0,1,26,208V56A14,14,0,0,1,40,42H216A14,14,0,0,1,230,56Zm-12,0a2,2,0,0,0-2-2H40a2,2,0,0,0-2,2V198.29l23.32-11.66a6,6,0,0,1,5.36,0L96,201.29l29.32-14.66a6,6,0,0,1,5.36,0L160,201.29l29.32-14.66a6,6,0,0,1,5.36,0L218,198.29Z",
    plan: "M237.28,97.87A14.18,14.18,0,0,0,224.76,88l-60.25-4.87-23.22-56.2a14.37,14.37,0,0,0-26.58,0L91.49,83.11,31.24,88a14.18,14.18,0,0,0-12.52,9.89A14.43,14.43,0,0,0,23,113.32L69,152.93l-14,59.25a14.4,14.4,0,0,0,5.59,15,14.1,14.1,0,0,0,15.91.6L128,196.12l51.58,31.71a14.1,14.1,0,0,0,15.91-.6,14.4,14.4,0,0,0,5.59-15l-14-59.25L233,113.32A14.43,14.43,0,0,0,237.28,97.87Zm-12.14,6.37-48.69,42a6,6,0,0,0-1.92,5.92l14.88,62.79a2.35,2.35,0,0,1-.95,2.57,2.24,2.24,0,0,1-2.6.1L131.14,184a6,6,0,0,0-6.28,0L70.14,217.61a2.24,2.24,0,0,1-2.6-.1,2.35,2.35,0,0,1-1-2.57l14.88-62.79a6,6,0,0,0-1.92-5.92l-48.69-42a2.37,2.37,0,0,1-.73-2.65,2.28,2.28,0,0,1,2.07-1.65l63.92-5.16a6,6,0,0,0,5.06-3.69l24.63-59.6a2.35,2.35,0,0,1,4.38,0l24.63,59.6a6,6,0,0,0,5.06,3.69l63.92,5.16a2.28,2.28,0,0,1,2.07,1.65A2.37,2.37,0,0,1,225.14,104.24Z",
    plus: "M222,128a6,6,0,0,1-6,6H134v82a6,6,0,0,1-12,0V134H40a6,6,0,0,1,0-12h82V40a6,6,0,0,1,12,0v82h82A6,6,0,0,1,222,128Z",
    minus: "M222,128a6,6,0,0,1-6,6H40a6,6,0,0,1,0-12H216A6,6,0,0,1,222,128Z",
    search: "M228.24,219.76l-51.38-51.38a86.15,86.15,0,1,0-8.48,8.48l51.38,51.38a6,6,0,0,0,8.48-8.48ZM38,112a74,74,0,1,1,74,74A74.09,74.09,0,0,1,38,112Z",
    check: "M228.24,76.24l-128,128a6,6,0,0,1-8.48,0l-56-56a6,6,0,0,1,8.48-8.48L96,191.51,219.76,67.76a6,6,0,0,1,8.48,8.48Z",
    next: "M180.24,132.24l-80,80a6,6,0,0,1-8.48-8.48L167.51,128,91.76,52.24a6,6,0,0,1,8.48-8.48l80,80A6,6,0,0,1,180.24,132.24Z",
    back: "M164.24,203.76a6,6,0,1,1-8.48,8.48l-80-80a6,6,0,0,1,0-8.48l80-80a6,6,0,0,1,8.48,8.48L88.49,128Z",
    down: "M212.24,100.24l-80,80a6,6,0,0,1-8.48,0l-80-80a6,6,0,0,1,8.48-8.48L128,167.51l75.76-75.75a6,6,0,0,1,8.48,8.48Z",
    close: "M204.24,195.76a6,6,0,1,1-8.48,8.48L128,136.49,60.24,204.24a6,6,0,0,1-8.48-8.48L119.51,128,51.76,60.24a6,6,0,0,1,8.48-8.48L128,119.51l67.76-67.75a6,6,0,0,1,8.48,8.48L136.49,128Z",
    bag: "M234.47,70.73A14.09,14.09,0,0,0,223.92,66H174V64a46,46,0,0,0-92,0v2H32.08a14,14,0,0,0-14,15.64l14.25,120a14.06,14.06,0,0,0,14,12.36H209.67a14.06,14.06,0,0,0,14-12.36l14.25-120A14,14,0,0,0,234.47,70.73ZM94,64a34,34,0,0,1,68,0v2H94ZM211.73,200.23a2,2,0,0,1-2.06,1.77H46.33a2,2,0,0,1-2.06-1.77L30,80.23a1.92,1.92,0,0,1,.49-1.53,2.07,2.07,0,0,1,1.58-.7H223.92a2.07,2.07,0,0,1,1.58.7,1.92,1.92,0,0,1,.49,1.53Z",
    trash: "M216,50H174V40a22,22,0,0,0-22-22H104A22,22,0,0,0,82,40V50H40a6,6,0,0,0,0,12H50V208a14,14,0,0,0,14,14H192a14,14,0,0,0,14-14V62h10a6,6,0,0,0,0-12ZM94,40a10,10,0,0,1,10-10h48a10,10,0,0,1,10,10V50H94ZM194,208a2,2,0,0,1-2,2H64a2,2,0,0,1-2-2V62H194ZM110,104v64a6,6,0,0,1-12,0V104a6,6,0,0,1,12,0Zm48,0v64a6,6,0,0,1-12,0V104a6,6,0,0,1,12,0Z"
  };
  var drawIcon = (path, size = 24) => draw(
    "svg",
    { width: size, height: size, viewBox: "0 0 256 256", fill: "currentColor", "aria-hidden": "true" },
    draw("path", { d: path })
  );
  var icon = (name, size = 24) => drawIcon(PATHS[name], size);

  // src/shared/list-search.ts
  var LONG = 8;
  var plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  function rank(label, wanted) {
    if (label.startsWith(wanted)) return 0;
    const parts = wanted.split(/\s+/);
    if (!parts.every((part) => label.includes(part))) return -1;
    const words = label.split(/[^\p{L}\p{N}]+/u);
    return parts.every((part) => words.some((word) => word.startsWith(part))) ? 1 : 2;
  }
  function createListSearch({ options, labelOf, choose, listProps = {}, name = "Search" }) {
    const id = `list-${crypto.randomUUID()}`;
    const list = make("div", { className: "list-options", id, role: "listbox", ...listProps }, ...options);
    const input = make("input", {
      className: "select-search",
      type: "search",
      placeholder: "Search",
      autocomplete: "off",
      spellcheck: false,
      enterKeyHint: "done",
      role: "combobox",
      "aria-label": name,
      "aria-controls": id,
      "aria-expanded": "true",
      "aria-autocomplete": "list"
    });
    const box = make("label", { className: "list-search" }, icon("search", 20), input);
    const nothing = make("p", { className: "select-nothing quiet", role: "status" });
    const labels = new Map(options.map((option) => [option, plain(labelOf(option))]));
    let marked = null;
    const mark = (option) => {
      marked?.removeAttribute("data-marked");
      marked = option;
      if (!option) return input.removeAttribute("aria-activedescendant");
      option.id ||= `${id}-${options.indexOf(option)}`;
      option.dataset.marked = "";
      input.setAttribute("aria-activedescendant", option.id);
      option.scrollIntoView({ block: "nearest" });
    };
    const shown = () => [...list.children].filter((option) => !option.hidden && option.ariaDisabled !== "true");
    const filter = () => {
      const wanted = plain(input.value);
      const ranks = new Map(options.map((option) => [option, wanted ? rank(labels.get(option) ?? "", wanted) : 0]));
      for (const option of options) option.hidden = ranks.get(option) === -1;
      list.append(...options.toSorted((a, b) => (ranks.get(a) ?? 0) - (ranks.get(b) ?? 0)));
      const [first] = shown();
      nothing.textContent = options.every(({ hidden }) => hidden) ? `Nothing found for "${input.value.trim()}"` : "";
      list.scrollTop = 0;
      mark(wanted ? first ?? null : null);
    };
    input.addEventListener("input", filter);
    input.addEventListener("keydown", (event) => {
      if (event.isComposing) return;
      const items = shown();
      const at = marked ? items.indexOf(marked) : -1;
      if (event.key === "ArrowDown") mark(items[at + 1] ?? items[0] ?? null);
      else if (event.key === "ArrowUp") mark(items.at(at < 1 ? -1 : at - 1) ?? null);
      else if (event.key === "Enter") {
        if (marked) choose(marked);
      } else {
        if (event.key !== "Tab" && event.key !== "Escape") event.stopPropagation();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
    });
    return {
      parts: [box, nothing, list],
      list,
      input,
      mark,
      // Shows everything again, or what was found before the list was drawn anew
      search(text = "") {
        input.value = text;
        filter();
      }
    };
  }

  // src/data/table/option-label.ts
  var textOf = (text) => make("span", { className: "option-label" }, text);
  function labelWithIcon(text, svg = "") {
    if (!svg) return [textOf(text)];
    const icon3 = make("span", { className: "option-icon", "aria-hidden": "true" });
    icon3.innerHTML = svg;
    return [icon3, textOf(text)];
  }
  function labelOfChoice(name, { tones, icons }) {
    if (!tones) return labelWithIcon(name, icons?.[name]);
    const dot = make("span", { className: "status", "data-tone": tones[name] ?? "" });
    return [make("span", { className: "option-icon", "aria-hidden": "true" }, dot), textOf(name)];
  }

  // src/data/table/choice-list.ts
  var GAP = 6;
  var EDGE = 12;
  var PHONE = matchMedia("(max-width: 767px)");
  function createChoiceList(root) {
    const panel = make("div", { className: "select-panel choice-panel", popover: "auto", role: "listbox" });
    panel.dataset.attached = "";
    root.append(panel);
    let anchor = null;
    const close = () => {
      if (panel.matches(":popover-open")) panel.hidePopover();
    };
    const place = (beside) => {
      const box = beside.getBoundingClientRect();
      const isBelow = box.bottom + panel.offsetHeight + GAP + EDGE < innerHeight;
      panel.style.left = `${Math.max(EDGE, Math.min(box.left, innerWidth - panel.offsetWidth - EDGE))}px`;
      panel.style.top = `${isBelow ? box.bottom + GAP : box.top - panel.offsetHeight - GAP}px`;
    };
    const open = (beside, column, current, done) => {
      anchor = beside;
      const options = (column.choices ?? []).map((name) => {
        const option = make(
          "div",
          { className: "option", role: "option", tabIndex: -1, "aria-selected": name === current },
          ...labelOfChoice(name, column)
        );
        option.addEventListener("click", () => {
          panel.hidePopover();
          done(name);
        });
        return option;
      });
      const isLong = options.length > LONG;
      const search = isLong ? createListSearch({
        options,
        labelOf: ({ textContent }) => textContent ?? "",
        choose: (option) => option.click(),
        listProps: { "aria-label": column.label }
      }) : null;
      panel.setAttribute("role", search ? "dialog" : "listbox");
      panel.toggleAttribute("data-long", isLong);
      panel.replaceChildren(...search?.parts ?? options);
      panel.style.minHeight = "";
      panel.showPopover();
      place(beside);
      if (search) panel.style.minHeight = `${panel.offsetHeight}px`;
      const chosen = panel.querySelector("[aria-selected='true']");
      search?.mark(chosen);
      (search && !PHONE.matches ? search.input : chosen ?? need(panel, ".option")).focus({ focusVisible: false });
    };
    panel.addEventListener("keydown", (event) => {
      const options = [...panel.querySelectorAll(".option")];
      const at = indexOfFocused(options);
      const next = byKey(event, { ArrowDown: options[at + 1], ArrowUp: options[at - 1], Home: options[0], End: options.at(-1) });
      if (next) next.focus();
      else if (event.key === "Enter" || event.key === " ") options[at]?.click();
      else if (event.key === "Escape") {
        panel.hidePopover();
        anchor?.focus();
      } else return;
      event.preventDefault();
      event.stopPropagation();
    });
    return { open, close };
  }

  // src/data/table/icons.ts
  var icon2 = (size, path) => `<svg width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true"><path d="${path}"/></svg>`;
  var ARROW_UP = icon2(
    12,
    "M204.24,116.24a6,6,0,0,1-8.48,0L134,54.49V216a6,6,0,0,1-12,0V54.49L60.24,116.24a6,6,0,0,1-8.48-8.48l72-72a6,6,0,0,1,8.48,0l72,72A6,6,0,0,1,204.24,116.24Z"
  );
  var BACK = icon2(18, "M165.66,202.34a8,8,0,0,1-11.32,11.32l-80-80a8,8,0,0,1,0-11.32l80-80a8,8,0,0,1,11.32,11.32L91.31,128Z");
  var FORWARD = icon2(
    18,
    "M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z"
  );
  var SORT_UP = icon2(
    24,
    "M126,128a6,6,0,0,1-6,6H48a6,6,0,0,1,0-12h72A6,6,0,0,1,126,128ZM48,70H184a6,6,0,0,0,0-12H48a6,6,0,0,0,0,12Zm56,116H48a6,6,0,0,0,0,12h56a6,6,0,0,0,0-12Zm124.24-22.24a6,6,0,0,0-8.48,0L190,193.51V112a6,6,0,0,0-12,0v81.51l-29.76-29.75a6,6,0,0,0-8.48,8.48l40,40a6,6,0,0,0,8.48,0l40-40A6,6,0,0,0,228.24,163.76Z"
  );
  var SORT_DOWN = icon2(
    24,
    "M42,128a6,6,0,0,1,6-6h72a6,6,0,0,1,0,12H48A6,6,0,0,1,42,128Zm6-58h56a6,6,0,0,0,0-12H48a6,6,0,0,0,0,12ZM184,186H48a6,6,0,0,0,0,12H184a6,6,0,0,0,0-12ZM228.24,83.76l-40-40a6,6,0,0,0-8.48,0l-40,40a6,6,0,0,0,8.48,8.48L178,62.49V144a6,6,0,0,0,12,0V62.49l29.76,29.75a6,6,0,0,0,8.48-8.48Z"
  );
  var TEXT = icon2(
    24,
    "M206,56V88a6,6,0,0,1-12,0V62H134V194h26a6,6,0,0,1,0,12H96a6,6,0,0,1,0-12h26V62H62V88a6,6,0,0,1-12,0V56a6,6,0,0,1,6-6H200A6,6,0,0,1,206,56Z"
  );
  var CHOICE = icon2(
    24,
    "M82,64a6,6,0,0,1,6-6H216a6,6,0,0,1,0,12H88A6,6,0,0,1,82,64Zm134,58H88a6,6,0,0,0,0,12H216a6,6,0,0,0,0-12Zm0,64H88a6,6,0,0,0,0,12H216a6,6,0,0,0,0-12ZM44,54A10,10,0,1,0,54,64,10,10,0,0,0,44,54Zm0,128a10,10,0,1,0,10,10A10,10,0,0,0,44,182Zm0-64a10,10,0,1,0,10,10A10,10,0,0,0,44,118Z"
  );
  var MONEY2 = icon2(
    24,
    "M152,122H134V54h10a34,34,0,0,1,34,34,6,6,0,0,0,12,0,46.06,46.06,0,0,0-46-46H134V24a6,6,0,0,0-12,0V42H112a46,46,0,0,0,0,92h10v68H104a34,34,0,0,1-34-34,6,6,0,0,0-12,0,46.06,46.06,0,0,0,46,46h18v18a6,6,0,0,0,12,0V214h18a46,46,0,0,0,0-92Zm-40,0a34,34,0,0,1,0-68h10v68Zm40,80H134V134h18a34,34,0,0,1,0,68Z"
  );
  var DATE2 = icon2(
    24,
    "M208,34H182V24a6,6,0,0,0-12,0V34H86V24a6,6,0,0,0-12,0V34H48A14,14,0,0,0,34,48V208a14,14,0,0,0,14,14H208a14,14,0,0,0,14-14V48A14,14,0,0,0,208,34ZM48,46H74V56a6,6,0,0,0,12,0V46h84V56a6,6,0,0,0,12,0V46h26a2,2,0,0,1,2,2V82H46V48A2,2,0,0,1,48,46ZM208,210H48a2,2,0,0,1-2-2V94H210V208A2,2,0,0,1,208,210Z"
  );
  var TODAY = icon2(
    24,
    "M122,40V16a6,6,0,0,1,12,0V40a6,6,0,0,1-12,0Zm68,88a62,62,0,1,1-62-62A62.07,62.07,0,0,1,190,128Zm-12,0a50,50,0,1,0-50,50A50.06,50.06,0,0,0,178,128ZM59.76,68.24a6,6,0,1,0,8.48-8.48l-16-16a6,6,0,0,0-8.48,8.48Zm0,119.52-16,16a6,6,0,1,0,8.48,8.48l16-16a6,6,0,1,0-8.48-8.48ZM192,70a6,6,0,0,0,4.24-1.76l16-16a6,6,0,0,0-8.48-8.48l-16,16A6,6,0,0,0,192,70Zm4.24,117.76a6,6,0,0,0-8.48,8.48l16,16a6,6,0,0,0,8.48-8.48ZM46,128a6,6,0,0,0-6-6H16a6,6,0,0,0,0,12H40A6,6,0,0,0,46,128Zm82,82a6,6,0,0,0-6,6v24a6,6,0,0,0,12,0V216A6,6,0,0,0,128,210Zm112-88H216a6,6,0,0,0,0,12h24a6,6,0,0,0,0-12Z"
  );
  var WEEK = icon2(
    24,
    "M208,34H182V24a6,6,0,0,0-12,0V34H86V24a6,6,0,0,0-12,0V34H48A14,14,0,0,0,34,48V208a14,14,0,0,0,14,14H208a14,14,0,0,0,14-14V48A14,14,0,0,0,208,34ZM48,46H74V56a6,6,0,0,0,12,0V46h84V56a6,6,0,0,0,12,0V46h26a2,2,0,0,1,2,2V82H46V48A2,2,0,0,1,48,46ZM208,210H48a2,2,0,0,1-2-2V94H210V208A2,2,0,0,1,208,210Zm-70-78a10,10,0,1,1-10-10A10,10,0,0,1,138,132Zm44,0a10,10,0,1,1-10-10A10,10,0,0,1,182,132ZM94,172a10,10,0,1,1-10-10A10,10,0,0,1,94,172Zm44,0a10,10,0,1,1-10-10A10,10,0,0,1,138,172Zm44,0a10,10,0,1,1-10-10A10,10,0,0,1,182,172Z"
  );
  var MONTH = icon2(
    24,
    "M208,34H182V24a6,6,0,0,0-12,0V34H86V24a6,6,0,0,0-12,0V34H48A14,14,0,0,0,34,48V208a14,14,0,0,0,14,14H208a14,14,0,0,0,14-14V48A14,14,0,0,0,208,34ZM48,46H74V56a6,6,0,0,0,12,0V46h84V56a6,6,0,0,0,12,0V46h26a2,2,0,0,1,2,2V82H46V48A2,2,0,0,1,48,46ZM208,210H48a2,2,0,0,1-2-2V94H210V208A2,2,0,0,1,208,210Zm-98-90v64a6,6,0,0,1-12,0V129.71l-7.32,3.66a6,6,0,1,1-5.36-10.74l16-8A6,6,0,0,1,110,120Zm59.57,29.25L148,178h20a6,6,0,0,1,0,12H136a6,6,0,0,1-4.8-9.6L160,142a10,10,0,1,0-16.65-11A6,6,0,1,1,133,125a22,22,0,1,1,36.62,24.26Z"
  );

  // src/data/table/query.ts
  var PERIODS = { Today: 0, "Last 7 days": 6, "Last 30 days": 29 };
  var isEmpty = (filter) => !filter || filter instanceof Set && filter.size === 0 || Array.isArray(filter) && filter.every((amount) => amount === void 0);
  function passes(row, { key, type }, filter) {
    if (!filter) return true;
    if (filter instanceof Set) return filter.has(textIn(row, key));
    const amount = amountIn(row, key);
    if (typeof filter !== "string") return amount >= (filter[0] ?? -Infinity) && amount <= (filter[1] ?? Infinity);
    if (type === "text") return textIn(row, key).toLowerCase().includes(filter.toLowerCase());
    const from = /* @__PURE__ */ new Date();
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - PERIODS[filter]);
    return amount >= +from;
  }
  function compare(a, b, columns, { key, isDown }) {
    const { type, choices = [] } = columnOf(columns, key);
    const rank2 = (row) => type === "choice" ? choices.indexOf(textIn(row, key)) : amountIn(row, key);
    return (type === "text" ? textIn(a, key).localeCompare(textIn(b, key)) : rank2(a) - rank2(b)) * (isDown ? -1 : 1);
  }
  function findRows(rows, columns, { words, filters, sort }) {
    const wanted = words.trim().toLowerCase();
    const kept = rows.filter((row) => !wanted || columns.some(({ key }) => textIn(row, key).toLowerCase().includes(wanted))).filter((row) => columns.every((column) => passes(row, column, filters.get(column.key))));
    return sort ? kept.sort((a, b) => compare(a, b, columns, sort)) : kept;
  }
  function groupRows(rows, { key, choices = [] }) {
    return choices.map((name) => ({ name, inside: rows.filter((row) => row[key] === name) })).filter(({ inside }) => inside.length);
  }
  function describeFilter(filter) {
    if (!filter) return "";
    if (typeof filter === "string") return filter;
    if (filter instanceof Set) return filter.size === 1 ? [...filter][0] : `${filter.size} chosen`;
    const [from, to] = filter;
    if (from !== void 0 && to !== void 0) return `${asMoney(from)} to ${asMoney(to)}`;
    return from !== void 0 ? `From ${asMoney(from)}` : `Up to ${asMoney(to ?? 0)}`;
  }

  // src/data/table/filter-panel.ts
  var PHONE2 = matchMedia("(max-width: 767px)");
  var GAP2 = 6;
  var EDGE2 = 12;
  var TALLEST = 560;
  var SAME_PRESS = 300;
  var ORDER = {
    text: ["A to Z", "Z to A"],
    choice: ["First to last", "Last to first"],
    money: ["Lowest first", "Highest first"],
    date: ["Oldest first", "Newest first"]
  };
  var TYPE_ICONS = { text: TEXT, choice: CHOICE, money: MONEY2, date: DATE2 };
  var PERIOD_ICONS = { Today: TODAY, "Last 7 days": WEEK, "Last 30 days": MONTH };
  function optionOf(label, press) {
    const option = make("button", { className: "option", type: "button" }, ...label);
    option.addEventListener("click", press);
    return option;
  }
  function toggleOf(label, isOn, press) {
    const option = optionOf(label, press);
    option.setAttribute("aria-pressed", String(isOn));
    return option;
  }
  function createFilterPanel(root, columns, state, render) {
    const panel = make("div", { className: "select-panel filter-panel", popover: "auto", role: "dialog" });
    root.append(panel);
    let anchor = null;
    let closedAt = -Infinity;
    const setFilter = ({ key }, filter) => {
      if (!filter || isEmpty(filter)) state.filters.delete(key);
      else state.filters.set(key, filter);
      render();
    };
    const sortingFor = ({ key, type }, again) => ORDER[type].map((text, index) => {
      const isDown = index === 1;
      const isOn = state.sort?.key === key && state.sort.isDown === isDown;
      return toggleOf(labelWithIcon(text, isDown ? SORT_DOWN : SORT_UP), isOn, () => {
        state.sort = isOn ? null : { key, isDown };
        render();
        again(index);
      });
    });
    const choicesFor = (column, again) => {
      const filter = state.filters.get(column.key);
      const isChoice = column.type === "choice";
      const names = isChoice ? column.choices ?? [] : Object.keys(PERIODS);
      return names.map((name, index) => {
        const isOn = filter instanceof Set ? filter.has(name) : filter === name;
        const label = isChoice ? labelOfChoice(name, column) : labelWithIcon(name, PERIOD_ICONS[name]);
        return toggleOf(label, isOn, () => {
          if (isChoice) {
            const chosen = new Set(filter instanceof Set ? filter : []);
            if (!chosen.delete(name)) chosen.add(name);
            setFilter(column, chosen);
          } else setFilter(column, isOn ? null : name);
          again(ORDER[column.type].length + index);
        });
      });
    };
    const inputsFor = (column, changed) => {
      const filter = state.filters.get(column.key);
      const isText = column.type === "text";
      const inputs = (isText ? ["Contains"] : ["From", "To"]).map((name, index) => {
        const value = typeof filter === "string" ? filter : Array.isArray(filter) ? filter[index] ?? "" : "";
        const input = make("input", {
          className: "input",
          id: `filter-${column.key}-${index}`,
          inputMode: isText ? "text" : "decimal",
          value
        });
        return { name, input };
      });
      const amountOf = (text = "") => text === "" || Number.isNaN(Number(text)) ? void 0 : Number(text);
      const read = () => {
        const [first, second] = inputs.map(({ input }) => input.value.trim());
        setFilter(column, isText ? first : [amountOf(first), amountOf(second)]);
        changed();
      };
      for (const { input } of inputs) input.addEventListener("input", read);
      const rows = inputs.map(({ name, input }) => make("div", { className: "form-row" }, make("label", { htmlFor: input.id }, name), input));
      return make("div", { className: "form-card" }, ...rows);
    };
    const backButton = () => {
      const back = make("button", { className: "icon-button icon-button-plain", type: "button", "aria-label": "Back to the columns" });
      back.innerHTML = BACK;
      back.addEventListener("click", showColumns);
      return back;
    };
    const showColumn = (column, hasBack) => {
      const again = (focused) => {
        const isTyping = document.activeElement === search?.input;
        const [text, scrolled] = [search?.input.value, search?.list.scrollTop ?? 0];
        const next = showColumn(column, hasBack);
        const option = panel.querySelectorAll(".option")[focused];
        if (text) next?.search(text);
        if (next) next.list.scrollTop = scrolled;
        if (isTyping) {
          next?.input.focus();
          next?.mark(option);
        } else option.focus({ focusVisible: false, preventScroll: Boolean(next) });
      };
      const clear = make("button", { className: "button", type: "button" }, make("span", {}, "Clear filter"));
      const updateClear = () => {
        clear.hidden = !state.filters.has(column.key);
      };
      clear.addEventListener("click", () => {
        setFilter(column, null);
        again(0);
      });
      updateClear();
      const hasChoices = column.type === "choice" || column.type === "date";
      const choices = hasChoices ? choicesFor(column, again) : [];
      const search = choices.length > LONG ? createListSearch({
        options: choices,
        labelOf: ({ textContent }) => textContent ?? "",
        choose: (option) => option.click(),
        listProps: { role: "group" }
      }) : null;
      panel.setAttribute("aria-label", `Sort and filter, ${column.label}`);
      panel.replaceChildren(
        make("div", { className: "filter-top" }, ...hasBack ? [backButton()] : [], make("strong", {}, column.label)),
        ...sortingFor(column, again),
        make("span", { className: "filter-name" }, "Show only"),
        ...search?.parts ?? (hasChoices ? choices : [inputsFor(column, updateClear)]),
        clear
      );
      return search;
    };
    const showColumns = () => {
      const options = columns.map((column) => {
        const option = optionOf(labelWithIcon(column.label, column.icon ?? TYPE_ICONS[column.type]), () => {
          showColumn(column, true);
          need(panel, "button").focus({ focusVisible: false });
        });
        option.append(make("span", { className: "quiet" }, describeFilter(state.filters.get(column.key))));
        option.insertAdjacentHTML("beforeend", FORWARD);
        return option;
      });
      panel.setAttribute("aria-label", "Sort and filter");
      panel.replaceChildren(make("div", { className: "filter-top" }, make("strong", {}, "Sort and filter")), ...options);
    };
    const open = (button) => {
      panel.showPopover({ source: button });
      panel.style.cssText = "";
      if (!PHONE2.matches) {
        const box = button.getBoundingClientRect();
        panel.style.left = `${Math.max(EDGE2, Math.min(box.left, innerWidth - panel.offsetWidth - EDGE2))}px`;
        const top = box.bottom + GAP2;
        panel.style.top = `${top}px`;
        const room = innerHeight - top - EDGE2;
        if (room < TALLEST) panel.style.maxHeight = `${room}px`;
      }
      need(panel, "button").focus({ focusVisible: false });
    };
    panel.addEventListener("beforetoggle", (event) => {
      if (event.newState === "closed") closedAt = performance.now();
    });
    const toggle = (button, fill) => {
      if (anchor === button && performance.now() - closedAt < SAME_PRESS) return;
      anchor = button;
      fill();
      open(button);
    };
    return {
      toggleAll: (button) => toggle(button, showColumns),
      toggleColumn: (button, column) => toggle(button, () => showColumn(column, false))
    };
  }

  // src/data/table/lines.ts
  var classOf = (index) => index === 0 ? "main-cell" : "";
  function createLines({ columns, tones, countOf, onSort, onPickAll, onPick }) {
    const made = /* @__PURE__ */ new Map();
    const main = columns[0];
    const pickBox = (change, props = {}) => {
      const box = make("input", { type: "checkbox", ...props });
      box.addEventListener("change", () => change(box.checked));
      return box;
    };
    const headLine = () => {
      const cells = columns.map((column, index) => {
        const mark = make("span", { className: "filter-mark" }, make("span", { className: "for-readers" }, ", filtered"));
        const button = make("button", { type: "button", "aria-haspopup": "dialog" }, make("span", {}, column.label), mark);
        button.insertAdjacentHTML("beforeend", ARROW_UP);
        button.addEventListener("click", () => onSort(button, column));
        return make("th", { scope: "col", className: classOf(index), "data-type": column.type, "data-sort": column.key }, button);
      });
      const all = pickBox(onPickAll, { className: "all", "aria-label": "Select all" });
      return make("tr", {}, make("th", { className: "pick", scope: "col" }, make("label", {}, all)), ...cells);
    };
    const newLine = (row) => {
      const box = pickBox((isPicked) => onPick(row, isPicked));
      const cells = columns.map(
        ({ key, type }, index) => make("td", { tabIndex: -1, className: classOf(index), "data-key": key, "data-type": type })
      );
      const line = make("tr", {}, make("td", { className: "pick" }, make("label", {}, make("span"), box)), ...cells);
      return Object.assign(line, { record: row });
    };
    const recordLine = (row, number) => {
      const line = made.get(row) ?? newLine(row);
      made.set(row, line);
      columns.forEach((column, index) => {
        const cell = line.children[index + 1];
        if (!cell.querySelector("input")) cell.replaceChildren(show(row, column));
      });
      need(line, ".pick span").textContent = String(number);
      need(line, ".pick input").setAttribute("aria-label", `Select ${textIn(row, main.key)}`);
      return line;
    };
    const wideLine = (...content) => make("tr", { className: "group-row" }, make("td", { colSpan: columns.length + 1 }, ...content));
    const bodyLines = (groups) => {
      let number = 0;
      const lines = groups.flatMap(({ name, inside }) => {
        const records = inside.map((row) => recordLine(row, ++number));
        if (name === null) return records;
        const total = make("span", { className: "quiet" }, `${countOf(inside.length)}, ${sumOf(inside, columns)}`);
        return [wideLine(make("span", { className: "group-name" }, statusOf(name, tones), total)), ...records];
      });
      return lines.length ? lines : [wideLine("Nothing matches")];
    };
    const footLine = (kept, all) => {
      const count = kept.length === all ? countOf(all) : `${kept.length} of ${countOf(all)}`;
      const cells = columns.map(({ type }, index) => {
        const text = index === 0 ? count : type === "money" ? sumOf(kept, columns) : "";
        return make("td", { className: classOf(index), "data-type": type }, text);
      });
      return make("tr", {}, make("td", { className: "pick" }), ...cells);
    };
    return { headLine, bodyLines, footLine };
  }
  function markHead(head, { filters, sort }) {
    for (const cell of head.querySelectorAll("[data-sort]")) {
      const key = cell.dataset.sort ?? "";
      cell.toggleAttribute("data-filtered", filters.has(key));
      cell.setAttribute("aria-sort", sort?.key !== key ? "none" : sort.isDown ? "descending" : "ascending");
    }
  }

  // src/data/table/record-sheet.ts
  function createRecordSheet(sheet, columns, choice, change) {
    const fieldOf = (row, column) => {
      const id = `record-${column.key}`;
      const input = make("input", { className: "input", id, value: valueForInput(row, column) });
      if (column.type === "money") input.inputMode = "decimal";
      input.addEventListener("change", () => {
        const value = valueFrom(input, column);
        if (value !== null) change(row, column.key, value);
      });
      return make("div", { className: "form-row" }, make("label", { htmlFor: id }, column.label), input);
    };
    const choicesOf = (row, { key, choices = [], tones }) => choices.map((name) => {
      const input = make("input", { type: "radio", name: "record-choice", checked: row[key] === name });
      input.addEventListener("change", () => change(row, key, name));
      return make("label", {}, statusOf(name, tones), input);
    });
    return (row) => {
      const typed = columns.filter(({ type }) => type === "text" || type === "money");
      need(sheet, "[data-fields]").replaceChildren(...typed.map((column) => fieldOf(row, column)));
      if (choice) need(sheet, "[data-choices]").replaceChildren(...choicesOf(row, choice));
      sheet.tabIndex = -1;
      sheet.showModal();
      sheet.focus({ focusVisible: false });
    };
  }

  // src/data/table/slide.ts
  var LENGTH = 450;
  var topOf = (line) => line.getBoundingClientRect().top;
  function slideRows(body, update) {
    const before = new Map([...body.rows].map((line) => [line.record, topOf(line)]));
    update();
    if (STILL.matches || !body.offsetParent) return;
    const easing = getComputedStyle(body).getPropertyValue("--spring");
    for (const line of body.rows) {
      const from = line.record && before.get(line.record);
      const distance = from === void 0 ? 0 : from - topOf(line);
      if (Math.abs(distance) > 1)
        line.animate([{ transform: `translateY(${distance}px)` }, { transform: "none" }], { duration: LENGTH, easing });
    }
  }

  // src/data/table/table.ts
  var PHONE3 = matchMedia("(max-width: 767px)");
  function emptyValue({ type, choices = [] }) {
    if (type === "money") return 0;
    if (type === "date") return /* @__PURE__ */ new Date();
    return type === "choice" ? choices[0] ?? "" : "";
  }
  function createTable(root, { columns, rows, groupBy, onChange = () => {
  } }) {
    const find = (selector) => root.querySelector(selector);
    const [groupButton, filterButton, addButton, bar] = ["[data-group]", "[data-filter]", "[data-add-row]", ".table-bar"].map(find);
    const setButton = bar?.querySelector("[data-set]");
    const search = root.querySelector("[data-search]");
    const sheet = root.querySelector("[data-record]");
    const frame = need(root, ".table-frame");
    const main = columns[0];
    const choice = columns.find(({ key }) => key === groupBy);
    const { one = "record", many = "records", name = "Records" } = root.dataset;
    const state = { words: "", filters: /* @__PURE__ */ new Map(), sort: null, isGrouped: false, picked: /* @__PURE__ */ new Set() };
    const [head, body, foot] = [make("thead"), make("tbody"), make("tfoot")];
    const table = make("table", { className: "data-table", role: "grid", "aria-label": name }, head, body, foot);
    frame.append(table);
    const found = () => findRows(rows, columns, state);
    const render = () => {
      const kept = found();
      const groups = state.isGrouped && choice ? groupRows(kept, choice) : [{ name: null, inside: kept }];
      slideRows(body, () => {
        body.replaceChildren(...lines.bodyLines(groups));
        foot.replaceChildren(lines.footLine(kept, rows.length));
        cells.keepReachable();
        markHead(head, state);
        filterButton?.setAttribute("aria-pressed", String(state.filters.size > 0));
        renderPicked();
      });
    };
    const renderPicked = () => {
      const { picked } = state;
      const kept = found();
      table.toggleAttribute("data-picking", picked.size > 0);
      for (const line of body.rows) {
        if (line.record) need(line, ".pick input").checked = picked.has(line.record);
      }
      need(head, ".all").checked = kept.length > 0 && kept.every((row) => picked.has(row));
      if (!bar) return;
      if (picked.size) need(bar, "[data-count]").textContent = `${picked.size} selected`;
      bar.hidden = !picked.size;
    };
    const change = (row, key, value) => {
      if (row[key] === value) return;
      row[key] = value;
      onChange(row, key, value);
      render();
    };
    const pick = (changed, isPicked) => {
      for (const row of changed) {
        if (isPicked) state.picked.add(row);
        else state.picked.delete(row);
      }
      renderPicked();
    };
    const choiceList = createChoiceList(root);
    const filterPanel = createFilterPanel(root, columns, state, render);
    const openRecord = sheet && createRecordSheet(sheet, columns, choice, change);
    const cells = createCells({
      body,
      columns,
      choiceList,
      change,
      open: (row, key) => {
        if (!openRecord || key !== main.key || !PHONE3.matches) return false;
        openRecord(row);
        return true;
      }
    });
    const lines = createLines({
      columns,
      tones: choice?.tones,
      countOf: (count) => `${count} ${count === 1 ? one : many}`,
      onSort: filterPanel.toggleColumn,
      onPickAll: (isPicked) => pick(found(), isPicked),
      onPick: (row, isPicked) => pick([row], isPicked)
    });
    frame.addEventListener("scroll", choiceList.close);
    search?.addEventListener("input", () => {
      state.words = search.value;
      render();
    });
    filterButton?.addEventListener("click", () => filterPanel.toggleAll(filterButton));
    groupButton?.addEventListener("click", () => {
      state.isGrouped = !state.isGrouped;
      groupButton.setAttribute("aria-pressed", String(state.isGrouped));
      render();
    });
    addButton?.addEventListener("click", () => {
      const row = Object.fromEntries(columns.map((column) => [column.key, emptyValue(column)]));
      if (search) search.value = "";
      Object.assign(state, { words: "", sort: null });
      state.filters.clear();
      rows.push(row);
      render();
      cells.focus(row, main.key);
      cells.edit(row, main.key);
    });
    setButton?.addEventListener("click", () => {
      if (!choice) return;
      choiceList.open(setButton, choice, null, (value) => {
        for (const row of state.picked) {
          row[choice.key] = value;
          onChange(row, choice.key, value);
        }
        state.picked.clear();
        render();
      });
    });
    bar?.querySelector("[data-clear]")?.addEventListener("click", () => {
      state.picked.clear();
      renderPicked();
    });
    head.replaceChildren(lines.headLine());
    render();
    return { render };
  }

  // src/data/index.ts
  /*! Behavior for data.css: a line chart and a table. No dependencies. Load it before the script that uses it.
    const chart = createChart(element, { format });
    chart.show([{ label, value, before }], { total, note, legend: [now, before] });   total is optional, the sum by default
    const table = createTable(element, { columns, rows, groupBy, onChange });
    make("strong", { className: "quiet" }, "text") builds an element, and mover(700)((time) => ...) runs a move from 0 to 1.
  The types are in data.d.ts, and the markup is in examples/dashboard.html and examples/table.html. */
  Object.assign(window, { createChart, createTable, make, mover });
})();
