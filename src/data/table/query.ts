import type { TableColumn, TableRow } from "../types.ts";
import { amountIn, asMoney, textIn } from "./format.ts";
import { columnOf, type Filter, type Sort, type TableState } from "./state.ts";

export const PERIODS: Record<string, number> = { Today: 0, "Last 7 days": 6, "Last 30 days": 29 };

export const isEmpty = (filter: Filter | null) =>
  !filter || (filter instanceof Set && filter.size === 0) || (Array.isArray(filter) && filter.every((amount) => amount === undefined));

function passes(row: TableRow, { key, type }: TableColumn, filter?: Filter) {
  if (!filter) return true;
  if (filter instanceof Set) return filter.has(textIn(row, key));
  const amount = amountIn(row, key);
  if (typeof filter !== "string") return amount >= (filter[0] ?? -Infinity) && amount <= (filter[1] ?? Infinity);
  if (type === "text") return textIn(row, key).toLowerCase().includes(filter.toLowerCase());
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  from.setDate(from.getDate() - PERIODS[filter]);
  return amount >= +from;
}

function compare(a: TableRow, b: TableRow, columns: TableColumn[], { key, isDown }: Sort) {
  const { type, choices = [] } = columnOf(columns, key);
  const rank = (row: TableRow) => (type === "choice" ? choices.indexOf(textIn(row, key)) : amountIn(row, key));
  return (type === "text" ? textIn(a, key).localeCompare(textIn(b, key)) : rank(a) - rank(b)) * (isDown ? -1 : 1);
}

export function findRows(rows: TableRow[], columns: TableColumn[], { words, filters, sort }: TableState) {
  const wanted = words.trim().toLowerCase();
  const kept = rows
    .filter((row) => !wanted || columns.some(({ key }) => textIn(row, key).toLowerCase().includes(wanted)))
    .filter((row) => columns.every((column) => passes(row, column, filters.get(column.key))));
  return sort ? kept.sort((a, b) => compare(a, b, columns, sort)) : kept;
}

export function groupRows(rows: TableRow[], { key, choices = [] }: TableColumn) {
  return choices.map((name) => ({ name, inside: rows.filter((row) => row[key] === name) })).filter(({ inside }) => inside.length);
}

// The filter in words, for the list of columns
export function describeFilter(filter?: Filter) {
  if (!filter) return "";
  if (typeof filter === "string") return filter;
  if (filter instanceof Set) return filter.size === 1 ? [...filter][0] : `${filter.size} chosen`;
  const [from, to] = filter;
  if (from !== undefined && to !== undefined) return `${asMoney(from)} to ${asMoney(to)}`;
  return from !== undefined ? `From ${asMoney(from)}` : `Up to ${asMoney(to ?? 0)}`;
}
