import type { CellValue, TableColumn, TableRow } from "../types.ts";

export type Amounts = [from?: number, to?: number];
export type Filter = string | Set<string> | Amounts; // words or a period, chosen values, or an amount from and to
export type Sort = { key: string; isDown: boolean };
export type RecordLine = HTMLTableRowElement & { record?: TableRow };
export type Change = (row: TableRow, key: string, value: CellValue) => void;

// What is shown right now. The parts of the table share it, and call render() after they change it.
export interface TableState {
  words: string;
  filters: Map<string, Filter>; // by column key
  sort: Sort | null;
  isGrouped: boolean;
  picked: Set<TableRow>;
}

export function columnOf(columns: TableColumn[], key?: string): TableColumn {
  const column = columns.find((item) => item.key === key);
  if (!column) throw new Error(`No column with the key "${key}"`);
  return column;
}
