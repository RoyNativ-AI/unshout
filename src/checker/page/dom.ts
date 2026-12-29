export const describe = (element: Element) => {
  const parts: string[] = [];
  for (let node: Element | null = element; node && node !== document.documentElement && parts.length < 3; node = node.parentElement) {
    const name = node.localName;
    if (node.id) {
      parts.unshift(`${name}#${node.id}`);
      break;
    }
    const firstClass = typeof node.className === "string" ? node.className.trim().split(/\s+/)[0] : "";
    const twins = node.parentElement ? [...node.parentElement.children].filter((other) => other.localName === name) : [];
    const position = twins.length > 1 ? `:nth-of-type(${twins.indexOf(node) + 1})` : "";
    parts.unshift(`${name}${firstClass ? `.${firstClass}` : ""}${position}`);
  }
  return parts.join(" > ") || "html";
};

export const isVisible = (element: Element) => {
  const box = element.getBoundingClientRect();
  return box.width > 1 && box.height > 1 && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
};
export const ownText = (element: Element) =>
  [...element.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent)
    .join(" ")
    .trim();
export const isDecorative = (element: Element) => Boolean(element.closest("[aria-hidden='true']"));

export const lineCount = (element: Element) => {
  const boxes: DOMRect[] = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    if (walker.currentNode.parentElement?.closest("select")) continue; // the words of its open list
    const range = document.createRange();
    range.selectNodeContents(walker.currentNode);
    boxes.push(...[...range.getClientRects()].filter(({ width }) => width > 0));
  }
  const lines: { bottom: number }[] = [];
  for (const box of boxes.sort((a, b) => a.top - b.top)) {
    const last = lines.at(-1);
    const middle = (box.top + box.bottom) / 2;
    if (last && middle < last.bottom) last.bottom = Math.max(last.bottom, box.bottom);
    else lines.push({ bottom: box.bottom });
  }
  return lines.length;
};

export const wordBoxes = (element: Element) => {
  const boxes: DOMRect[] = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    for (const match of (walker.currentNode.textContent ?? "").matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(walker.currentNode, match.index);
      range.setEnd(walker.currentNode, match.index + match[0].length);
      boxes.push(range.getBoundingClientRect());
    }
  }
  return boxes.filter(({ width }) => width > 0);
};

// A page that presents a product to people who do not know it yet: a large headline, sections under it and a footer
export const isLanding = () => {
  const headline = document.querySelector("h1");
  return (
    headline !== null &&
    parseFloat(getComputedStyle(headline).fontSize) >= 28 &&
    [...document.querySelectorAll("h2")].filter(isVisible).length >= 3 &&
    document.querySelector("body > footer, body > * > footer") !== null
  );
};

export const POPUP = "dialog[open], [role='dialog'], [role='alertdialog']";
