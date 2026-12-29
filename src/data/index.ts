/*! Behavior for data.css: a line chart and a table. No dependencies. Load it before the script that uses it.
  const chart = createChart(element, { format });
  chart.show([{ label, value, before }], { total, note, legend: [now, before] });   total is optional, the sum by default
  const table = createTable(element, { columns, rows, groupBy, onChange });
  make("strong", { className: "quiet" }, "text") builds an element, and mover(700)((time) => ...) runs a move from 0 to 1.
The types are in data.d.ts, and the markup is in examples/dashboard.html and examples/table.html. */

import { createChart } from "./chart.ts";
import { make } from "./make.ts";
import { mover } from "./motion.ts";
import { createTable } from "./table/table.ts";

Object.assign(window, { createChart, createTable, make, mover });
