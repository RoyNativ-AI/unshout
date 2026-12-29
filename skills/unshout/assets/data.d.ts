interface ChartPoint {
  label: string;
  value: number;
  before: number;
}

interface ChartTexts {
  note: string;
  legend: [now: string, before: string];
  total?: number;
}

interface ChartOptions {
  format(amount: number, isShort?: boolean): string;
  onRead?(index: number): void; // the point under the finger, or -1 when nothing is read
}

type CellValue = string | number | Date;
type TableRow = Record<string, CellValue>;

interface TableColumn {
  key: string;
  label: string;
  type: "text" | "choice" | "money" | "date";
  choices?: string[];
  tones?: Record<string, string>; // a color for each choice
  icons?: Record<string, string>; // an SVG for each choice
  icon?: string; // an SVG for the column itself, instead of the one for its type
}

interface TableOptions {
  columns: TableColumn[];
  rows: TableRow[];
  groupBy?: string;
  onChange?(row: TableRow, key: string, value: CellValue): void;
}

declare function createChart(root: HTMLElement, options: ChartOptions): { show(points: ChartPoint[], texts: ChartTexts): void };
declare function createTable(root: HTMLElement, options: TableOptions): { render(): void };
declare function make<K extends keyof HTMLElementTagNameMap>(name: K, props?: Record<string, unknown>, ...children: (Node | string)[]): HTMLElementTagNameMap[K];
declare function mover(length: number): (step: (time: number) => void) => void;
