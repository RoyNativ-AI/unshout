declare namespace Live {
type Choice = { value: string; label: string; icon?: string };
type LiveChoices = Record<string, string>;
type LiveField = {
  name: string;
  label: string; // "Table"
  many: string; // "tables"
  icon?: string; // for choices that bring none: "base", "table" or "view"
  // Asks your server, and your server asks the connected service with the saved key. chosen holds the rows above this one.
  load(chosen: LiveChoices, signal: AbortSignal): Promise<Choice[]>;
};
}
declare function createLiveFields(
  host: HTMLElement,
  options: { fields: Live.LiveField[]; saved?: Live.LiveChoices; onChange?: (chosen: Live.LiveChoices, isComplete: boolean) => void },
): Promise<void>;
