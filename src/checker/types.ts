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

// What helps people find things on a screen, to compare a new design with the old one
export interface Screen {
  photos: number;
  logos: number;
  colors: string[]; // the families of color in the content, such as red and green
  actions: string[];
  known: string[]; // every name on the page, also in the menu and in closed lists
  cards: number;
  rows: number; // repeated things on the first screen
}
