import { make } from "../data/make.ts";
import type { ChatSource } from "./types.ts";
import { fill, words } from "./words.ts";

const INLINE = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\[(\d{1,2})\]/g;

// Text of a model is never put in as HTML, only as text and a few known elements
function inline(text: string, sources: ChatSource[]) {
  const nodes: (Node | string)[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const [whole, bold, code, label, address, number] = match;
    const before = text.slice(last, match.index);
    const word = number ? (before.match(/\S+\s*$/)?.[0] ?? "") : "";
    nodes.push(before.slice(0, before.length - word.length));
    last = match.index + whole.length;
    if (bold) nodes.push(make("strong", {}, bold));
    else if (code) nodes.push(make("code", {}, code));
    else if (address) nodes.push(link(address, label));
    else {
      const source = sources[Number(number) - 1];
      if (!source) {
        nodes.push(word);
        continue; // it comes a moment later, and then the text is drawn again
      }
      const cite = link(source.url, number);
      cite.className = "chat-cite";
      cite.dataset.tip = source.title;
      cite.setAttribute("aria-label", fill(words.sourceName, { count: number, name: source.title }));
      nodes.push(make("span", { className: "chat-keep" }, word, cite)); // a number never stands alone on a line
    }
  }
  nodes.push(text.slice(last));
  return nodes;
}

const link = (address: string, text: string) => make("a", { href: address, target: "_blank", rel: "noopener noreferrer" }, text);

// A half of a mark at the end is not shown yet, so the text does not flicker between ** and bold
const hideHalf = (text: string) => {
  const line = text.slice(text.lastIndexOf("\n") + 1);
  const isOpen = (line.match(/\*\*/g)?.length ?? 0) % 2 === 1;
  const trimmed = text.replace(/\[[^\]]*$|\[[^\]]*\]\([^)]*$|(?<!\*)\*$/, "");
  return isOpen ? trimmed.replace(/\*\*(?=[^*]*$)/, "") : trimmed;
};

type Block = { key: string; draw(sources: ChatSource[]): HTMLElement };

function toBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  const add = (kind: string, lines: string[], draw: Block["draw"]) => blocks.push({ key: `${kind}\n${lines.join("\n")}`, draw });
  const lines = text.split("\n");
  for (let at = 0; at < lines.length; ) {
    const take = (is: (line: string) => boolean) => {
      const start = at;
      while (at < lines.length && is(lines[at])) at++;
      return lines.slice(start, at);
    };
    const line = lines[at];
    if (!line.trim()) at++;
    else if (line.startsWith("```")) {
      at++;
      const code = take((next) => !next.startsWith("```"));
      at++;
      add("code", code, () => make("pre", { dir: "ltr", tabIndex: 0 }, make("code", {}, code.join("\n"))));
    } else if (/^#{1,4} /.test(line)) {
      at++;
      add("title", [line], (sources) => make("h3", { dir: "auto" }, ...inline(line.replace(/^#+ /, ""), sources)));
    } else if (/^\s*(-|\*|\d+\.) /.test(line)) {
      const isNumbered = /^\s*\d/.test(line);
      const items = take((next) => /^\s*(-|\*|\d+\.) /.test(next));
      add("list", items, (sources) =>
        make(
          isNumbered ? "ol" : "ul",
          { dir: "auto", ...(isNumbered && { start: Number.parseInt(line, 10) }) },
          ...items.map((item) => make("li", {}, ...inline(item.replace(/^\s*(-|\*|\d+\.) /, ""), sources))),
        ),
      );
    } else if (line.startsWith("|")) {
      const rows = take((next) => next.startsWith("|")).filter((row) => !/^\|[\s:|-]+\|?$/.test(row));
      const cells = (row: string) => row.replace(/^\||\|$/g, "").split("|");
      add("table", rows, (sources) =>
        make(
          "div",
          { className: "chat-table", tabIndex: 0 },
          make(
            "table",
            { dir: "auto" },
            ...rows.map((row, index) =>
              make("tr", {}, ...cells(row).map((cell) => make(index ? "td" : "th", {}, ...inline(cell.trim(), sources)))),
            ),
          ),
        ),
      );
    } else {
      const words = take((next) => Boolean(next.trim()) && !/^(```|#{1,4} |\s*(-|\*|\d+\.) |\|)/.test(next));
      if (!words.length) words.push(lines[at++]);
      add("text", words, (sources) => make("p", { dir: "auto" }, ...inline(words.join(" "), sources)));
    }
  }
  return blocks;
}

// The words of an answer without its marks and source numbers
export const plainText = (host: Element) =>
  [...host.querySelectorAll("h3, p, li, tr, pre")]
    .map((part) => {
      const words = part.cloneNode(true) as Element;
      for (const cite of words.querySelectorAll(".chat-cite")) cite.remove();
      return [...(part.matches("tr") ? words.children : [words])].map((word) => word.textContent?.trim()).join(" ");
    })
    .join(" ");

// The end of the last part that cannot change any more: an empty line that is not inside code
function endOfReady(text: string) {
  let end = 0;
  let isCode = false;
  for (let at = 0; at < text.length; ) {
    const next = text.indexOf("\n", at);
    if (next < 0) break;
    const line = text.slice(at, next);
    if (line.startsWith("```")) isCode = !isCode;
    if (!line && !isCode) end = next + 1;
    at = next + 1;
  }
  return end;
}

// Only the last part is read and drawn again. So a long answer stays as fast as a short one, and what people select stays in place.
export function createText(host: HTMLElement) {
  let ready = 0; // how much of the text is finished
  let kept = 0; // and in how many blocks
  let sourceCount = 0;
  let shown: string[] = [];
  return (text: string, sources: ChatSource[], isWriting: boolean) => {
    if (sources.length !== sourceCount) {
      sourceCount = sources.length;
      ready = kept = 0;
      shown = [];
    }
    const draw = (part: string) => {
      const blocks = toBlocks(part);
      for (const [index, block] of blocks.entries()) {
        if (shown[kept + index] === block.key) continue;
        shown[kept + index] = block.key;
        const element = block.draw(sources);
        const old = host.children[kept + index];
        if (old) old.replaceWith(element);
        else host.append(element);
      }
      return blocks.length;
    };
    const end = ready + endOfReady(text.slice(ready));
    kept += draw(text.slice(ready, end));
    ready = end;
    const rest = text.slice(ready);
    const count = kept + draw(isWriting ? hideHalf(rest) : rest);
    shown.length = count;
    while (host.children.length > count) host.lastElementChild?.remove();
  };
}
