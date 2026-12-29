import { make } from "../data/make.ts";
import { type Choice, selectRow } from "./select-row.ts";

export type LiveChoices = Record<string, string>;
export type LiveField = {
  name: string;
  label: string; // "Table"
  many: string; // "tables"
  icon?: string; // for choices that bring none: "base", "table" or "view"
  // Asks your server, and your server asks the connected service with the saved key. chosen holds the rows above this one.
  load(chosen: LiveChoices, signal: AbortSignal): Promise<Choice[]>;
};
type Options = { fields: LiveField[]; saved?: LiveChoices; onChange?: (chosen: LiveChoices, isComplete: boolean) => void };

const FRESH = 10_000; // coming back to the page sooner than this does not ask again

// Rows that fill themselves from a connected service: base, then table, then view. Nobody types a name or an ID.
export function createLiveFields(host: HTMLElement, { fields, saved = {}, onChange }: Options) {
  const id = `live-${crypto.randomUUID()}`;
  const card = make("div", { className: "form-card", "aria-live": "polite" });
  const known = new Map<string, Choice[]>();
  let chosen: LiveChoices = { ...saved };
  let running = new AbortController();
  let loadedAt = 0;

  const textRow = (field: LiveField, text: string, ...more: Node[]) =>
    make(
      "div",
      { className: "form-row live-row" },
      make("span", { className: "label" }, field.label),
      make("span", { className: "live-state quiet" }, make("span", {}, text), ...more),
    );
  const show = (index: number, row: HTMLElement) => {
    const old = card.children[index];
    if (old) old.replaceWith(row);
    else card.append(row);
  };
  const tell = () =>
    onChange?.(
      { ...chosen },
      fields.every(({ name }) => chosen[name]),
    );

  const showChoices = (index: number, choices: Choice[]) => {
    const field = fields[index];
    show(
      index,
      selectRow({
        id: `${id}-${field.name}`,
        label: field.label,
        choices,
        chosen: chosen[field.name] ?? null,
        onChange(value) {
          if (value === chosen[field.name]) return;
          const above = fields.slice(0, index).map(({ name }) => [name, chosen[name]]);
          chosen = { ...Object.fromEntries(above), [field.name]: value }; // what is below belongs to the old choice
          for (let below = index + 1; below < fields.length; below++) show(below, waitFor(below));
          void fill(index + 1);
        },
      }),
    );
  };

  const waitFor = (index: number) => textRow(fields[index], `Choose a ${fields[index - 1].label.toLowerCase()} first`);

  // Loads one row after the other, since each one depends on the row above it
  async function fill(from: number, isQuiet = false) {
    running.abort();
    running = new AbortController();
    const { signal } = running;
    for (const [index, field] of fields.entries()) {
      if (index < from) continue;
      const parent = fields[index - 1];
      if (parent && !chosen[parent.name]) {
        show(index, waitFor(index));
        continue;
      }
      if (!isQuiet) show(index, textRow(field, "Loading", make("span", { className: "spinner", "aria-hidden": "true" })));
      try {
        const loaded = await field.load({ ...chosen }, signal);
        const choices = loaded.map((choice) => ({ icon: field.icon, ...choice }));
        if (signal.aborted) return;
        const isSame = isQuiet && JSON.stringify(choices) === JSON.stringify(known.get(field.name));
        known.set(field.name, choices);
        if (!choices.some(({ value }) => value === chosen[field.name])) delete chosen[field.name]; // it was removed there
        if (choices.length === 1) chosen[field.name] = choices[0].value; // nothing to choose
        if (!choices.length) show(index, textRow(field, `No ${field.many} yet`));
        else if (!isSame) showChoices(index, choices);
      } catch (error) {
        if (signal.aborted) return;
        known.delete(field.name);
        console.error(error);
        const again = make("button", { className: "button button-small", type: "button" }, make("span", {}, "Try again"));
        again.addEventListener("click", () => fill(index));
        show(index, textRow(field, "Did not load", again));
        for (const [below, other] of fields.entries())
          if (below > index) show(below, textRow(other, `Waiting for the ${field.label.toLowerCase()}`));
        break;
      }
    }
    loadedAt = Date.now();
    tell();
  }

  // Someone went to the other service to add a table, and came back
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !card.isConnected || card.querySelector(":popover-open") || Date.now() - loadedAt < FRESH) return;
    void fill(0, known.size === fields.length);
  });
  // Every row is there from the start, so the button under them does not move
  for (const index of fields.keys()) show(index, index ? waitFor(index) : textRow(fields[0], "Loading"));
  host.append(card);
  return fill(0);
}
