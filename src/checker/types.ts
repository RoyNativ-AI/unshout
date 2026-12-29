export interface Finding {
  level: "error" | "warning";
  rule: string;
  where: string;
  message: string;
}

// A button, a field or a title, and how it looks
export interface Part {
  kind: string;
  where: string;
  look: string;
}

// What every check gets
export interface Page {
  isPhone: boolean;
  visible: HTMLElement[]; // everything a person can see, in page order
  add(level: Finding["level"], rule: string, element: Element, message: string): void;
}
