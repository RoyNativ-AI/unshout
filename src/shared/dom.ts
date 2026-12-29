// A part of the markup that must be there. A clear message is better than "null" when it was left out.
export function need<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`Missing in the markup: ${selector}`);
  return found;
}

export const closest = (event: Event, selector: string) =>
  event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;
export const isOutside = (event: Event, panel: Element) => !(event.target instanceof Node && panel.contains(event.target));

// What a key does here, or undefined when it does nothing
export const byKey = <T>(event: KeyboardEvent, actions: Record<string, T>): T | undefined => actions[event.key];

export const indexOfFocused = (items: HTMLElement[]) => items.findIndex((item) => item.matches(":focus"));
