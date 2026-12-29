export interface ChartPoint {
  label: string;
  value: number;
  before: number;
}

export interface ChartTexts {
  note: string;
  legend: [now: string, before: string];
  total?: number;
}

export interface ChartOptions {
  format(amount: number, isShort?: boolean): string;
  onRead?(index: number): void; // the point under the finger, or -1 when nothing is read
}

export type CellValue = string | number | Date;
export type TableRow = Record<string, CellValue>;

export interface TableColumn {
  key: string;
  label: string;
  type: "text" | "choice" | "money" | "date";
  choices?: string[];
  tones?: Record<string, string>; // a color for each choice
  icons?: Record<string, string>; // an SVG for each choice
  icon?: string; // an SVG for the column itself, instead of the one for its type
}

export interface TableOptions {
  columns: TableColumn[];
  rows: TableRow[];
  groupBy?: string;
  onChange?(row: TableRow, key: string, value: CellValue): void;
}
