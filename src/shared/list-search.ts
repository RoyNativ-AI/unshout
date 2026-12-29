import { make } from "../data/make.ts";
import { icon } from "./icons.ts";

export const LONG = 8; // a longer list gets a search

type Setup = {
  options: HTMLElement[];
  labelOf: (option: HTMLElement) => string;
  choose: (option: HTMLElement) => void;
  listProps?: Record<string, unknown>;
  name?: string;
};

// "Málaga" is found by "malaga"
const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

// 0 is the best: the label starts with what was typed, then one of its words does, then it is somewhere inside
function rank(label: string, wanted: string) {
  if (label.startsWith(wanted)) return 0;
  const parts = wanted.split(/\s+/);
  if (!parts.every((part) => label.includes(part))) return -1;
  const words = label.split(/[^\p{L}\p{N}]+/u);
  return parts.every((part) => words.some((word) => word.startsWith(part))) ? 1 : 2;
}

// A search over a long list, like the ones that open with Command K. The text cursor stays in the search all the time:
// the first match is marked, the arrows move the mark, and Enter chooses it.
export function createListSearch({ options, labelOf, choose, listProps = {}, name = "Search" }: Setup) {
  const id = `list-${crypto.randomUUID()}`;
  const list = make("div", { className: "list-options", id, role: "listbox", ...listProps }, ...options);
  const input = make("input", {
    className: "select-search",
    type: "search",
    placeholder: "Search",
    autocomplete: "off",
    spellcheck: false,
    enterKeyHint: "done",
    role: "combobox",
    "aria-label": name,
    "aria-controls": id,
    "aria-expanded": "true",
    "aria-autocomplete": "list",
  });
  const box = make("label", { className: "list-search" }, icon("search", 20), input);
  const nothing = make("p", { className: "select-nothing quiet", role: "status" });
  const labels = new Map(options.map((option) => [option, plain(labelOf(option))]));
  let marked: HTMLElement | null = null;

  const mark = (option: HTMLElement | null) => {
    marked?.removeAttribute("data-marked");
    marked = option;
    if (!option) return input.removeAttribute("aria-activedescendant");
    option.id ||= `${id}-${options.indexOf(option)}`;
    option.dataset.marked = "";
    input.setAttribute("aria-activedescendant", option.id);
    option.scrollIntoView({ block: "nearest" });
  };
  const shown = () => ([...list.children] as HTMLElement[]).filter((option) => !option.hidden && option.ariaDisabled !== "true");

  const filter = () => {
    const wanted = plain(input.value);
    const ranks = new Map(options.map((option) => [option, wanted ? rank(labels.get(option) ?? "", wanted) : 0]));
    for (const option of options) option.hidden = ranks.get(option) === -1;
    list.append(...options.toSorted((a, b) => (ranks.get(a) ?? 0) - (ranks.get(b) ?? 0))); // equal ones keep their order
    const [first] = shown();
    nothing.textContent = options.every(({ hidden }) => hidden) ? `Nothing found for "${input.value.trim()}"` : "";
    list.scrollTop = 0;
    mark(wanted ? (first ?? null) : null);
  };

  input.addEventListener("input", filter);
  input.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    const items = shown();
    const at = marked ? items.indexOf(marked) : -1;
    if (event.key === "ArrowDown") mark(items[at + 1] ?? items[0] ?? null);
    else if (event.key === "ArrowUp") mark(items.at(at < 1 ? -1 : at - 1) ?? null);
    else if (event.key === "Enter") {
      if (marked) choose(marked);
    } else {
      // Letters belong to the search, and the list around it must not act on them
      if (event.key !== "Tab" && event.key !== "Escape") event.stopPropagation();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  });

  return {
    parts: [box, nothing, list] as const,
    list,
    input,
    mark,
    // Shows everything again, or what was found before the list was drawn anew
    search(text = "") {
      input.value = text;
      filter();
    },
  };
}
