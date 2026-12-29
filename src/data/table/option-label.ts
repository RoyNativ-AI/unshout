import { make } from "../make.ts";
import type { TableColumn } from "../types.ts";

const textOf = (text: string) => make("span", { className: "option-label" }, text);

// An icon and its words. Every list in the table is made of these (A29).
export function labelWithIcon(text: string, svg = "") {
  if (!svg) return [textOf(text)];
  const icon = make("span", { className: "option-icon", "aria-hidden": "true" });
  icon.innerHTML = svg;
  return [icon, textOf(text)];
}

// A choice has the colored dot of its status, or the icon given with the column
export function labelOfChoice(name: string, { tones, icons }: TableColumn) {
  if (!tones) return labelWithIcon(name, icons?.[name]);
  const dot = make("span", { className: "status", "data-tone": tones[name] ?? "" });
  return [make("span", { className: "option-icon", "aria-hidden": "true" }, dot), textOf(name)];
}
