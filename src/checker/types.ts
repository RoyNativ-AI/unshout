export interface Finding {
  level: "error" | "warning";
  rule: string;
  where: string;
  message: string;
}

// What every check gets
export interface Page {
  isPhone: boolean;
  visible: HTMLElement[]; // everything a person can see, in page order
  add(level: Finding["level"], rule: string, element: Element, message: string): void;
}
