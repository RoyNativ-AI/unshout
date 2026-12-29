import { need } from "../../shared/dom.ts";
import { make } from "../make.ts";
import type { CellValue, TableColumn, TableOptions, TableRow } from "../types.ts";
import { createCells } from "./cells.ts";
import { createChoiceList } from "./choice-list.ts";
import { createFilterPanel } from "./filter-panel.ts";
import { createLines, markHead } from "./lines.ts";
import { findRows, groupRows } from "./query.ts";
import { createRecordSheet } from "./record-sheet.ts";
import { slideRows } from "./slide.ts";
import type { RecordLine, TableState } from "./state.ts";

const PHONE = matchMedia("(max-width: 767px)");

function emptyValue({ type, choices = [] }: TableColumn): CellValue {
  if (type === "money") return 0;
  if (type === "date") return new Date();
  return type === "choice" ? (choices[0] ?? "") : "";
}

export function createTable(root: HTMLElement, { columns, rows, groupBy, onChange = () => {} }: TableOptions) {
  const find = (selector: string) => root.querySelector<HTMLElement>(selector);
  const [groupButton, filterButton, addButton, bar] = ["[data-group]", "[data-filter]", "[data-add-row]", ".table-bar"].map(find);
  const setButton = bar?.querySelector<HTMLElement>("[data-set]");
  const search = root.querySelector<HTMLInputElement>("[data-search]");
  const sheet = root.querySelector<HTMLDialogElement>("[data-record]");
  const frame = need(root, ".table-frame");
  const main = columns[0];
  const choice = columns.find(({ key }) => key === groupBy);
  const { one = "record", many = "records", name = "Records" } = root.dataset;
  const state: TableState = { words: "", filters: new Map(), sort: null, isGrouped: false, picked: new Set() };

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
    for (const line of body.rows as HTMLCollectionOf<RecordLine>) {
      if (line.record) need<HTMLInputElement>(line, ".pick input").checked = picked.has(line.record);
    }
    need<HTMLInputElement>(head, ".all").checked = kept.length > 0 && kept.every((row) => picked.has(row));
    if (!bar) return;
    if (picked.size) need(bar, "[data-count]").textContent = `${picked.size} selected`;
    bar.hidden = !picked.size;
  };

  const change = (row: TableRow, key: string, value: CellValue) => {
    if (row[key] === value) return;
    row[key] = value;
    onChange(row, key, value);
    render();
  };

  const pick = (changed: TableRow[], isPicked: boolean) => {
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
      if (!openRecord || key !== main.key || !PHONE.matches) return false;
      openRecord(row);
      return true;
    },
  });
  const lines = createLines({
    columns,
    tones: choice?.tones,
    countOf: (count) => `${count} ${count === 1 ? one : many}`,
    onSort: filterPanel.toggleColumn,
    onPickAll: (isPicked) => pick(found(), isPicked),
    onPick: (row, isPicked) => pick([row], isPicked),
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
    const row: TableRow = Object.fromEntries(columns.map((column) => [column.key, emptyValue(column)]));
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
