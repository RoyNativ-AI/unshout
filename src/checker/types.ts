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

// Something with one subject, such as choosing a repo, or the list of all repos
export interface Job {
  type: "choice" | "list";
  name: string;
  subjects: string[];
  where: string;
  look: string;
  options: string[];
  canOpen: boolean;
  open?: string; // how its open list looks
}

// What every check gets
export interface Page {
  isPhone: boolean;
  visible: HTMLElement[]; // everything a person can see, in page order
  add(level: Finding["level"], rule: string, element: Element, message: string): void;
}
