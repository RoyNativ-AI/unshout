import type { Job } from "../types.ts";
import { describe, isDecorative, isVisible } from "./dom.ts";

const CHOOSER =
  "select, [role='combobox'], button[aria-haspopup]:not([aria-haspopup='dialog'], [aria-haspopup='false']), [role='button'][aria-haspopup], button[aria-expanded]";
const ALL = /^(all|any|every)\s+\p{L}/iu; // "All repos" is a choice, also when the button says nothing about a list
const FILLER = /^(all|any|every|select|choose|pick|filter|by|the|a|an|your|of|list)$/;
const MARK = "data-unshout-job";

// "All repos", "Repository" and "Choose a repo" are one subject
const subjectOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\s]/gu, " ")
    .split(/\s+/)
    .filter((word) => word && !FILLER.test(word))
    .map((word) =>
      word
        .replace(/^repositor(y|ies)$/, "repo")
        .replace(/ies$/, "y")
        .replace(/(?<=\w{3})s$/, ""),
    )
    .join(" ");

const round = (value: string) => Math.round(parseFloat(value) || 0);
const words = (element: Element | null | undefined) => (element instanceof HTMLElement ? element.innerText.trim() : "");
const labelOf = (element: Element) => {
  const ids = element.getAttribute("aria-labelledby")?.split(/\s+/) ?? [];
  const labels = element instanceof HTMLSelectElement || element instanceof HTMLInputElement ? [...(element.labels ?? [])] : [];
  return [element.getAttribute("aria-label") ?? "", ...ids.map((id) => words(document.getElementById(id))), ...labels.map(words)];
};

function lookOf(element: HTMLElement) {
  const { fontSize, borderTopLeftRadius, borderTopWidth, backgroundColor } = getComputedStyle(element);
  const { height } = element.getBoundingClientRect();
  const corner = Math.min(round(borderTopLeftRadius), Math.round(height / 2));
  const kind = element.matches("select") ? "the browser's own list" : element.matches("input") ? "a field" : "a button with a list";
  const isPlain = round(borderTopWidth) === 0 && /, 0\)$|transparent/.test(backgroundColor);
  return `${kind}, ${Math.round(height)}px high, ${corner}px corners, ${round(fontSize)}px text${isPlain ? ", no box" : ""}`;
}

function readChoosers(): Job[] {
  const jobs: Job[] = [];
  for (const element of document.body.querySelectorAll<HTMLElement>("select, button, input, [role='button'], [role='combobox']")) {
    if (!isVisible(element) || isDecorative(element) || element.closest("nav, dialog, [role='listbox'], [role='menu'], table, li"))
      continue;
    const text = element instanceof HTMLSelectElement ? (element.options[0]?.text ?? "") : words(element);
    if (!element.matches(CHOOSER) && !(element.matches("button, [role='button']") && ALL.test(text))) continue;
    // What is chosen now is only a name when it says "All ..."
    const names = [...labelOf(element), ALL.test(text) || element.matches("[aria-haspopup]") ? text : ""];
    const subjects = [...new Set(names.filter((name) => name.length < 40).map(subjectOf))].filter(Boolean);
    if (!subjects.length) continue;
    element.setAttribute(MARK, String(jobs.length));
    const canOpen = !element.matches("select") && element.matches(CHOOSER);
    const options = element instanceof HTMLSelectElement ? [...element.options].map((option) => option.text.trim()) : [];
    jobs.push({
      type: "choice",
      name: names.find(Boolean) ?? "",
      subjects,
      where: describe(element),
      look: lookOf(element),
      options,
      canOpen,
    });
  }
  return jobs;
}

// A title with its rows: the same subject shown as a table here and as cards there
function readLists(): Job[] {
  const jobs: Job[] = [];
  for (const title of document.body.querySelectorAll<HTMLElement>("h2, h3")) {
    if (!isVisible(title) || title.closest("dialog, nav")) continue;
    const box = title.closest("section, article, [class*='card'], [class*='panel']");
    const list = [...(box?.querySelectorAll<HTMLElement>("table, ul, ol, [role='list'], [role='table'], [role='grid']") ?? [])].find(
      isVisible,
    );
    const row = list && [...list.querySelectorAll<HTMLElement>("tbody tr, li, [role='listitem'], [role='row']")].find(isVisible);
    const subject = subjectOf(words(title));
    if (!list || !row || !subject) continue;
    const kind = list.matches("table, [role='table'], [role='grid']") ? "a table" : "a list";
    const look = `${kind}, rows ${Math.round(row.getBoundingClientRect().height / 4) * 4}px high, ${round(getComputedStyle(row).fontSize)}px text`;
    jobs.push({ type: "list", name: words(title), subjects: [subject], where: describe(title), look, options: [], canOpen: false });
  }
  return jobs;
}

export const collectJobs = (): Job[] => [...readChoosers(), ...readLists()];

// The list that is open now: how it looks, and what can be chosen in it
export function readOpenList(index: number) {
  const button = document.querySelector(`[${MARK}="${index}"]`);
  const named = document.getElementById(button?.getAttribute("aria-controls") ?? "");
  const open = [...document.querySelectorAll<HTMLElement>("[role='listbox'], [role='menu'], [popover], [role='dialog'], dialog[open]")];
  const panel = [named, ...open].find((element) => element && element !== button && isVisible(element));
  if (!panel) return null;
  const rows = [...panel.querySelectorAll<HTMLElement>("[role='option'], [role^='menuitem'], li, button")].filter(isVisible);
  if (!rows.length) return null;
  const search = panel.querySelector("input:not([type='checkbox'], [type='radio'], [type='hidden'])");
  const hasSearch = Boolean((search && isVisible(search)) || button?.matches("input"));
  const { fontSize } = getComputedStyle(rows[0]);
  const look = [
    `${round(getComputedStyle(panel).borderTopLeftRadius)}px corners`,
    `rows ${Math.round(rows[0].getBoundingClientRect().height)}px high`,
    `${round(fontSize)}px text`,
    hasSearch ? "with search" : "no search",
  ];
  // A menu of actions is not a list to choose from
  const count = panel.querySelectorAll("[role='option'], [role='menuitemradio'], [role='menuitemcheckbox']").length;
  return { look: look.join(", "), count, hasSearch, options: rows.map((row) => row.innerText.trim().split("\n")[0]).filter(Boolean) };
}
