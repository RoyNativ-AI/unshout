import { byKey } from "../../shared/dom.ts";
import { make } from "../make.ts";
import type { TableColumn, TableRow } from "../types.ts";
import type { createChoiceList } from "./choice-list.ts";
import { show, valueForInput, valueFrom } from "./format.ts";
import { type Change, columnOf, type RecordLine } from "./state.ts";

type Way = [across: number, down: number];

interface CellOptions {
  body: HTMLTableSectionElement;
  columns: TableColumn[];
  choiceList: ReturnType<typeof createChoiceList>;
  change: Change;
  open(row: TableRow, key: string): boolean; // true when a press opens the whole record instead
}

// Moving between cells and editing them, with the mouse and the keyboard
export function createCells({ body, columns, choiceList, change, open }: CellOptions) {
  let active: { row: TableRow; key: string } | null = null; // the cell the keyboard is on

  const cellOf = (row: TableRow, key: string) =>
    [...body.rows].find((line: RecordLine) => line.record === row)?.querySelector<HTMLElement>(`[data-key="${key}"]`);

  const focus = (row: TableRow, key: string) => {
    active = { row, key };
    for (const other of body.querySelectorAll<HTMLElement>("td[tabindex='0']")) other.tabIndex = -1;
    const cell = cellOf(row, key);
    if (!cell) return;
    cell.tabIndex = 0;
    cell.focus();
    cell.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const step = (row: TableRow, key: string, [across, down]: Way) => {
    const order = [...body.rows].flatMap((line: RecordLine) => (line.record ? [line.record] : []));
    const at = columns.findIndex((column) => column.key === key) + across;
    focus(order[order.indexOf(row) + down] ?? row, columns[Math.max(0, Math.min(columns.length - 1, at))].key);
  };

  const type = (cell: HTMLElement, row: TableRow, column: TableColumn, typed?: string) => {
    const { key, label } = column;
    const input = make("input", { className: "cell-input", value: typed ?? valueForInput(row, column), "aria-label": label });
    if (column.type === "money") input.inputMode = "decimal";
    let isOver = false;
    const finish = (isSaved: boolean) => {
      if (isOver) return;
      isOver = true;
      const value = valueFrom(input, column);
      cell.replaceChildren(show(row, column));
      if (isSaved && value !== null) change(row, key, value);
    };
    cell.replaceChildren(input);
    input.focus();
    if (typed === undefined) input.select();
    input.addEventListener("blur", () => finish(true));
    input.addEventListener("keydown", (event) => {
      event.stopPropagation();
      const way = byKey<Way>(event, { Enter: [0, 1], Tab: [event.shiftKey ? -1 : 1, 0], Escape: [0, 0] });
      if (!way) return;
      event.preventDefault();
      finish(event.key !== "Escape");
      step(row, key, way);
    });
  };

  const edit = (row: TableRow, key: string, typed?: string) => {
    const column = columnOf(columns, key);
    const cell = cellOf(row, key);
    if (!cell || column.type === "date") return;
    if (column.type !== "choice") return type(cell, row, column, typed);
    choiceList.open(cell, column, row[key], (value) => {
      change(row, key, value);
      focus(row, key);
    });
  };

  // The cell an event came from, unless it is being typed in
  const placeOf = (event: Event) => {
    const cell = event.target instanceof Element ? event.target.closest<HTMLElement>("td[data-key]") : null;
    const row = cell?.closest<RecordLine>("tr")?.record;
    if (!cell || !row || cell.querySelector("input")) return null;
    return { cell, row, key: cell.dataset.key ?? "", type: cell.dataset.type };
  };

  body.addEventListener("click", (event) => {
    const place = placeOf(event);
    if (!place || open(place.row, place.key)) return;
    const { row, key, type } = place;
    const wasActive = active?.row === row && active.key === key;
    focus(row, key);
    if (type === "choice" || (wasActive && type === "money")) edit(row, key);
  });
  body.addEventListener("dblclick", (event) => {
    const place = placeOf(event);
    if (place && place.type !== "choice") edit(place.row, place.key);
  });
  body.addEventListener("keydown", (event) => {
    const place = placeOf(event);
    if (!place || event.target !== place.cell) return;
    const { row, key, type } = place;
    const way = byKey<Way>(event, { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] });
    const isLetter = event.key.length === 1 && event.key !== " " && !event.metaKey && !event.ctrlKey && !event.altKey;
    if (way) step(row, key, way);
    else if (event.key === "Enter" || event.key === "F2") edit(row, key);
    else if (isLetter && type !== "choice") edit(row, key, event.key);
    else return;
    event.preventDefault();
  });

  // One cell can always be reached with the Tab key
  const keepReachable = () => {
    if (body.querySelector("td[tabindex='0']")) return;
    active = null;
    body.querySelector("td[data-key]")?.setAttribute("tabindex", "0");
  };

  return { focus, edit, keepReachable };
}
