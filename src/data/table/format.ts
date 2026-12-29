import { make } from "../make.ts";
import type { TableColumn, TableRow } from "../types.ts";

const MONEY = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

// The type of a column says what its cells hold
export const textIn = (row: TableRow, key: string) => String(row[key]);
export const amountIn = (row: TableRow, key: string) => Number(row[key]);
export const asMoney = (amount: number) => MONEY.format(amount);

export const statusOf = (name: string, tones?: Record<string, string>) =>
  make("span", { className: "status", "data-tone": tones?.[name] ?? "" }, name);

export function show(row: TableRow, { key, type, tones }: TableColumn) {
  if (type === "money") return asMoney(amountIn(row, key));
  if (type === "date") return DATE.format(amountIn(row, key));
  return type === "choice" && tones ? statusOf(textIn(row, key), tones) : textIn(row, key);
}

export const valueForInput = (row: TableRow, { key, type }: TableColumn) =>
  type === "money" ? amountIn(row, key).toFixed(2) : textIn(row, key);

// What was typed, or null when it is empty or not a number
export function valueFrom(input: HTMLInputElement, { type }: TableColumn) {
  const value = type === "money" ? Number(input.value.replace(/[^\d.-]/g, "")) : input.value.trim();
  return value === "" || Number.isNaN(value) ? null : value;
}

export function sumOf(rows: TableRow[], columns: TableColumn[]) {
  const column = columns.find(({ type }) => type === "money");
  return column ? asMoney(rows.reduce((sum, row) => sum + amountIn(row, column.key), 0)) : "";
}
