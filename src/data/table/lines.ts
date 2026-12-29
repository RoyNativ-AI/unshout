import { need } from "../../shared/dom.ts";
import { make } from "../make.ts";
import type { TableColumn, TableRow } from "../types.ts";
import { show, statusOf, sumOf, textIn } from "./format.ts";
import { ARROW_UP } from "./icons.ts";
import type { RecordLine, TableState } from "./state.ts";

export type Group = { name: string | null; inside: TableRow[] };

interface LineOptions {
  columns: TableColumn[];
  tones?: Record<string, string>;
  countOf(count: number): string;
  onSort(button: HTMLElement, column: TableColumn): void;
  onPickAll(isPicked: boolean): void;
  onPick(row: TableRow, isPicked: boolean): void;
}

const classOf = (index: number) => (index === 0 ? "main-cell" : "");

// Builds the lines of the table: the column names, the records, the groups and the totals
export function createLines({ columns, tones, countOf, onSort, onPickAll, onPick }: LineOptions) {
  const made = new Map<TableRow, RecordLine>();
  const main = columns[0];

  const pickBox = (change: (isPicked: boolean) => void, props: Record<string, unknown> = {}) => {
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

  const newLine = (row: TableRow): RecordLine => {
    const box = pickBox((isPicked) => onPick(row, isPicked));
    const cells = columns.map(({ key, type }, index) =>
      make("td", { tabIndex: -1, className: classOf(index), "data-key": key, "data-type": type }),
    );
    const line = make("tr", {}, make("td", { className: "pick" }, make("label", {}, make("span"), box)), ...cells);
    return Object.assign(line, { record: row });
  };

  const recordLine = (row: TableRow, number: number) => {
    const line = made.get(row) ?? newLine(row);
    made.set(row, line);
    columns.forEach((column, index) => {
      const cell = line.children[index + 1];
      if (!cell.querySelector("input")) cell.replaceChildren(show(row, column)); // not while someone types in it
    });
    need(line, ".pick span").textContent = String(number);
    need(line, ".pick input").setAttribute("aria-label", `Select ${textIn(row, main.key)}`);
    return line;
  };

  const wideLine = (...content: (Node | string)[]) =>
    make("tr", { className: "group-row" }, make("td", { colSpan: columns.length + 1 }, ...content));

  const bodyLines = (groups: Group[]) => {
    let number = 0;
    const lines = groups.flatMap(({ name, inside }) => {
      const records: HTMLElement[] = inside.map((row) => recordLine(row, ++number));
      if (name === null) return records;
      const total = make("span", { className: "quiet" }, `${countOf(inside.length)}, ${sumOf(inside, columns)}`);
      return [wideLine(make("span", { className: "group-name" }, statusOf(name, tones), total)), ...records];
    });
    return lines.length ? lines : [wideLine("Nothing matches")];
  };

  const footLine = (kept: TableRow[], all: number) => {
    const count = kept.length === all ? countOf(all) : `${kept.length} of ${countOf(all)}`;
    const cells = columns.map(({ type }, index) => {
      const text = index === 0 ? count : type === "money" ? sumOf(kept, columns) : "";
      return make("td", { className: classOf(index), "data-type": type }, text);
    });
    return make("tr", {}, make("td", { className: "pick" }), ...cells);
  };

  return { headLine, bodyLines, footLine };
}

// Shows on the column names what is sorted and filtered
export function markHead(head: HTMLElement, { filters, sort }: TableState) {
  for (const cell of head.querySelectorAll<HTMLElement>("[data-sort]")) {
    const key = cell.dataset.sort ?? "";
    cell.toggleAttribute("data-filtered", filters.has(key));
    cell.setAttribute("aria-sort", sort?.key !== key ? "none" : sort.isDown ? "descending" : "ascending");
  }
}
