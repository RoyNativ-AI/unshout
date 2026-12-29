import { need } from "../../shared/dom.ts";
import { make } from "../make.ts";
import type { TableColumn, TableRow } from "../types.ts";
import { statusOf, valueForInput, valueFrom } from "./format.ts";
import type { Change } from "./state.ts";

// The whole record in a sheet, so a phone needs no scrolling sideways to edit it
export function createRecordSheet(sheet: HTMLDialogElement, columns: TableColumn[], choice: TableColumn | undefined, change: Change) {
  const fieldOf = (row: TableRow, column: TableColumn) => {
    const id = `record-${column.key}`;
    const input = make("input", { className: "input", id, value: valueForInput(row, column) });
    if (column.type === "money") input.inputMode = "decimal";
    input.addEventListener("change", () => {
      const value = valueFrom(input, column);
      if (value !== null) change(row, column.key, value);
    });
    return make("div", { className: "form-row" }, make("label", { htmlFor: id }, column.label), input);
  };

  const choicesOf = (row: TableRow, { key, choices = [], tones }: TableColumn) =>
    choices.map((name) => {
      const input = make("input", { type: "radio", name: "record-choice", checked: row[key] === name });
      input.addEventListener("change", () => change(row, key, name));
      return make("label", {}, statusOf(name, tones), input);
    });

  return (row: TableRow) => {
    const typed = columns.filter(({ type }) => type === "text" || type === "money");
    need(sheet, "[data-fields]").replaceChildren(...typed.map((column) => fieldOf(row, column)));
    if (choice) need(sheet, "[data-choices]").replaceChildren(...choicesOf(row, choice));
    sheet.tabIndex = -1;
    sheet.showModal();
    sheet.focus({ focusVisible: false }); // not the first field, which would bring up the keyboard
  };
}
