import { make } from "../data/make.ts";
import { icon, isIcon } from "../shared/icons.ts";
import { setUpSelect } from "./select.ts";

export type Choice = { value: string; label: string; icon?: string }; // icon: "base", "table", "view", a picture address, or a short code

type Options = {
  id: string;
  label: string;
  choices: Choice[];
  chosen: string | null;
  empty?: string; // shown until something is chosen
  onChange: (value: string) => void;
};

export function choiceIcon(value: string) {
  if (isIcon(value)) return make("span", { className: "option-icon", "aria-hidden": "true" }, icon(value));
  const isPicture = /[/.]/.test(value);
  return make(
    "span",
    { className: `option-icon${isPicture ? "" : " option-code"}`, "aria-hidden": "true" },
    isPicture ? make("img", { src: value, alt: "", width: 24, height: 24 }) : value,
  );
}

// One dropdown as a row of a form card
export function selectRow({ id, label, choices, chosen, empty = "Choose", onChange }: Options) {
  const now = choices.find(({ value }) => value === chosen);
  const field = make("input", { type: "hidden", value: now?.value ?? "" });
  const value = make("span", { className: `select-value${now ? "" : " quiet"}`, id: `${id}-value` }, now?.label ?? empty);
  const row = make(
    "div",
    { className: "form-row" },
    make("span", { className: "label", id: `${id}-label` }, label),
    field,
    make(
      "button",
      {
        className: "select-trigger",
        type: "button",
        "aria-haspopup": "listbox",
        "aria-expanded": "false",
        "aria-labelledby": `${id}-label ${id}-value`,
      },
      value,
      icon("down", 18),
    ),
    make(
      "div",
      { className: "select-panel", popover: "auto", role: "listbox", "aria-labelledby": `${id}-label` },
      ...choices.map((choice) =>
        make(
          "div",
          { className: "option", role: "option", "aria-selected": String(choice === now), "data-value": choice.value },
          ...(choice.icon ? [choiceIcon(choice.icon)] : []),
          make("span", { className: "option-label" }, choice.label),
        ),
      ),
    ),
  );
  setUpSelect(row);
  field.addEventListener("change", () => {
    value.classList.remove("quiet");
    onChange(field.value);
  });
  return row;
}
