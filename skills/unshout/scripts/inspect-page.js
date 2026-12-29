"use strict";
var unshout = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/checker/page/index.ts
  var index_exports = {};
  __export(index_exports, {
    collectJobs: () => collectJobs,
    collectParts: () => collectParts,
    inspectPage: () => inspectPage,
    readData: () => readData,
    readOpenList: () => readOpenList,
    readScreen: () => readScreen
  });

  // src/checker/page/dom.ts
  var describe = (element) => {
    const parts = [];
    for (let node = element; node && node !== document.documentElement && parts.length < 3; node = node.parentElement) {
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
  var isVisible = (element) => {
    const box = element.getBoundingClientRect();
    return box.width > 1 && box.height > 1 && element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  var ownText = (element) => [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join(" ").trim();
  var isDecorative = (element) => Boolean(element.closest("[aria-hidden='true']"));
  var lineCount = (element) => {
    const boxes = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (walker.currentNode.parentElement?.closest("select")) continue;
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      boxes.push(...[...range.getClientRects()].filter(({ width }) => width > 0));
    }
    const lines = [];
    for (const box of boxes.sort((a, b) => a.top - b.top)) {
      const last = lines.at(-1);
      const middle = (box.top + box.bottom) / 2;
      if (last && middle < last.bottom) last.bottom = Math.max(last.bottom, box.bottom);
      else lines.push({ bottom: box.bottom });
    }
    return lines.length;
  };
  var wordBoxes = (element) => {
    const boxes = [];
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
  var isLanding = () => {
    const headline = document.querySelector("h1");
    return headline !== null && parseFloat(getComputedStyle(headline).fontSize) >= 28 && [...document.querySelectorAll("h2")].filter(isVisible).length >= 3 && document.querySelector("body > footer, body > * > footer") !== null;
  };
  var POPUP = "dialog[open], [role='dialog'], [role='alertdialog']";

  // src/checker/page/data.ts
  var NOT_DATA = "nav, footer, dialog:not([open]), [popover], [role='menu'], [role='listbox'], pre, code, svg *";
  var MIN_CHART = 100;
  var pathOf = (element) => {
    const parent = element.parentElement;
    return parent ? `${pathOf(parent)}/${[...parent.children].indexOf(element)}` : "";
  };
  function shownValue(element) {
    const { width, height } = element.getBoundingClientRect();
    const isLarge = width >= MIN_CHART && height >= MIN_CHART / 2;
    if (element instanceof SVGSVGElement) return isLarge ? element.innerHTML : null;
    if (element instanceof HTMLCanvasElement) {
      try {
        return isLarge ? element.toDataURL() : null;
      } catch {
        return null;
      }
    }
    const text = ownText(element);
    return /\d/.test(text) ? text : null;
  }
  function readData(filter) {
    const section = filter && isLanding() ? document.querySelector(filter)?.closest("section") : null;
    const data = {};
    for (const element of (section ?? document.body).querySelectorAll("*")) {
      if (element.matches(NOT_DATA) || element.closest(NOT_DATA) || !isVisible(element)) continue;
      const isChart = element.matches("svg, canvas");
      if (isDecorative(element) && !isChart) continue;
      const value = shownValue(element);
      if (value !== null) data[pathOf(element)] = { where: describe(element), value, isChart };
    }
    return data;
  }

  // src/checker/page/jobs.ts
  var CHOOSER = "select, [role='combobox'], button[aria-haspopup]:not([aria-haspopup='dialog'], [aria-haspopup='false']), [role='button'][aria-haspopup], button[aria-expanded]";
  var ALL = /^(all|any|every)\s+\p{L}/iu;
  var FILLER = /^(all|any|every|select|choose|pick|filter|by|the|a|an|your|of|list)$/;
  var MARK = "data-unshout-job";
  var subjectOf = (text) => text.toLowerCase().replace(/[^\p{L}\s]/gu, " ").split(/\s+/).filter((word) => word && !FILLER.test(word)).map(
    (word) => word.replace(/^repositor(y|ies)$/, "repo").replace(/ies$/, "y").replace(/(?<=\w{3})s$/, "")
  ).join(" ");
  var round = (value) => Math.round(parseFloat(value) || 0);
  var words = (element) => element instanceof HTMLElement ? element.innerText.trim() : "";
  var labelOf = (element) => {
    const ids = element.getAttribute("aria-labelledby")?.split(/\s+/) ?? [];
    const labels = element instanceof HTMLSelectElement || element instanceof HTMLInputElement ? [...element.labels ?? []] : [];
    return [element.getAttribute("aria-label") ?? "", ...ids.map((id) => words(document.getElementById(id))), ...labels.map(words)];
  };
  function lookOf(element) {
    const { fontSize, borderTopLeftRadius, borderTopWidth, backgroundColor } = getComputedStyle(element);
    const { height } = element.getBoundingClientRect();
    const corner = Math.min(round(borderTopLeftRadius), Math.round(height / 2));
    const kind = element.matches("select") ? "the browser's own list" : element.matches("input") ? "a field" : "a button with a list";
    const isPlain = round(borderTopWidth) === 0 && /, 0\)$|transparent/.test(backgroundColor);
    return `${kind}, ${Math.round(height)}px high, ${corner}px corners, ${round(fontSize)}px text${isPlain ? ", no box" : ""}`;
  }
  function readChoosers() {
    const jobs = [];
    for (const element of document.body.querySelectorAll("select, button, input, [role='button'], [role='combobox']")) {
      if (!isVisible(element) || isDecorative(element) || element.closest("nav, dialog, [role='listbox'], [role='menu'], table, li"))
        continue;
      const text = element instanceof HTMLSelectElement ? element.options[0]?.text ?? "" : words(element);
      if (!element.matches(CHOOSER) && !(element.matches("button, [role='button']") && ALL.test(text))) continue;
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
        canOpen
      });
    }
    return jobs;
  }
  function readLists() {
    const jobs = [];
    for (const title of document.body.querySelectorAll("h2, h3")) {
      if (!isVisible(title) || title.closest("dialog, nav")) continue;
      const box = title.closest("section, article, [class*='card'], [class*='panel']");
      const list = [...box?.querySelectorAll("table, ul, ol, [role='list'], [role='table'], [role='grid']") ?? []].find(
        isVisible
      );
      const row = list && [...list.querySelectorAll("tbody tr, li, [role='listitem'], [role='row']")].find(isVisible);
      const subject = subjectOf(words(title));
      if (!list || !row || !subject) continue;
      const kind = list.matches("table, [role='table'], [role='grid']") ? "a table" : "a list";
      const look = `${kind}, rows ${Math.round(row.getBoundingClientRect().height / 4) * 4}px high, ${round(getComputedStyle(row).fontSize)}px text`;
      jobs.push({ type: "list", name: words(title), subjects: [subject], where: describe(title), look, options: [], canOpen: false });
    }
    return jobs;
  }
  var collectJobs = () => [...readChoosers(), ...readLists()];
  function readOpenList(index) {
    const button = document.querySelector(`[${MARK}="${index}"]`);
    const named = document.getElementById(button?.getAttribute("aria-controls") ?? "");
    const open = [...document.querySelectorAll("[role='listbox'], [role='menu'], [popover], [role='dialog'], dialog[open]")];
    const panel = [named, ...open].find((element) => element && element !== button && isVisible(element));
    if (!panel) return null;
    const rows = [...panel.querySelectorAll("[role='option'], [role^='menuitem'], li, button")].filter(isVisible);
    if (!rows.length) return null;
    const search = panel.querySelector("input:not([type='checkbox'], [type='radio'], [type='hidden'])");
    const hasSearch = Boolean(search && isVisible(search) || button?.matches("input"));
    const { fontSize } = getComputedStyle(rows[0]);
    const look = [
      `${round(getComputedStyle(panel).borderTopLeftRadius)}px corners`,
      `rows ${Math.round(rows[0].getBoundingClientRect().height)}px high`,
      `${round(fontSize)}px text`,
      hasSearch ? "with search" : "no search"
    ];
    const count = panel.querySelectorAll("[role='option'], [role='menuitemradio'], [role='menuitemcheckbox']").length;
    return { look: look.join(", "), count, hasSearch, options: rows.map((row) => row.innerText.trim().split("\n")[0]).filter(Boolean) };
  }

  // src/checker/page/parts.ts
  var DATE = /\b(today|yesterday|last \d+|last (hour|week|month|year)|this (week|month|year)|between dates|date range)\b/i;
  var FIELD = "input:not([type]), input:is([type='text'], [type='email'], [type='search'], [type='password'], [type='number'], [type='tel']), textarea";
  var hasFill = (element) => !/^(transparent|rgba\(.*, 0\))$/.test(getComputedStyle(element).backgroundColor);
  function kindOf(element) {
    const isButton = element.matches("button, [role='button'], [role='combobox'], select");
    const words2 = `${element.innerText ?? ""} ${element.getAttribute("aria-label") ?? ""}`;
    if (element.matches("input[type='date'], input[type='datetime-local'], input[type='month']")) return "Date control";
    if (isButton && DATE.test(words2) && words2.length < 60 && !element.closest("[role='menu'], [role='listbox'], dialog"))
      return "Date control";
    if (element.matches("select, [role='combobox'], button[aria-haspopup='listbox']")) return "Dropdown";
    if (element.matches(FIELD)) return element.localName === "textarea" ? null : "Field";
    if (isButton && element.innerText?.trim() && hasFill(element)) return "Button";
    if (element.localName === "h1") return "Page title";
    if (element.localName === "th") return "Table header";
    return null;
  }
  function collectParts() {
    const parts = [];
    for (const element of document.body.querySelectorAll("*")) {
      const kind = kindOf(element);
      if (!kind || !isVisible(element) || isDecorative(element)) continue;
      if (element.closest("table")?.parentElement?.clientWidth === 1) continue;
      const text = [element, ...element.querySelectorAll("*")].find((node) => ownText(node)) ?? element;
      if (kind === "Table header" && !ownText(text)) continue;
      const { fontSize, fontWeight, fontFamily } = getComputedStyle(text);
      const { height } = element.getBoundingClientRect();
      const corner = Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, height / 2);
      const isText = kind === "Page title" || kind === "Table header";
      const font = fontFamily.split(",")[0].replace(/["']/g, "").trim();
      const shape = isText ? "" : `${Math.round(height)}px high, ${Math.round(corner)}px corners, `;
      parts.push({ kind, where: describe(element), look: `${shape}${Math.round(parseFloat(fontSize))}px ${font} ${fontWeight}` });
    }
    return parts;
  }

  // src/checker/page/color.ts
  var pen = createPen();
  function createPen() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("This browser cannot draw on a canvas");
    return context;
  }
  var toRgba = (color) => {
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = color;
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  var blend = ([r, g, b, a], under) => [r, g, b].map((channel, i) => channel * a + under[i] * (1 - a));
  var luminance = (rgb) => {
    const [r, g, b] = rgb.map((value) => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  var toLab = ([red, green, blue]) => {
    const [r, g, b] = [red, green, blue].map((value) => {
      const channel = value / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return {
      lightness: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
    };
  };
  var isNeon = (color) => {
    const [red, green, blue, alpha] = toRgba(color);
    if (alpha < 0.5) return false;
    const { lightness, a, b } = toLab([red, green, blue]);
    const chroma = Math.hypot(a, b);
    return chroma > 0.28 || lightness > 0.8 && chroma > 0.15;
  };
  var isGradient = (image) => {
    if (!/gradient\(/.test(image)) return false;
    const layers = image.split(/(?=(?:repeating-)?(?:linear|radial|conic)-gradient\()/).filter((layer) => layer.includes("gradient("));
    return layers.some((layer) => {
      const stops = [
        ...layer.matchAll(/((?:rgba?|color|oklch|oklab|lab|lch|hsla?|hwb)\([^()]*\)|transparent)((?:\s+-?[\d.]+(?:%|px))*)/g)
      ].flatMap(([, color, places]) => (places.trim() ? places.trim().split(/\s+/) : [""]).map((place) => ({ color, place })));
      return !stops.length || stops.some(({ color, place }, i) => i > 0 && color !== stops[i - 1].color && (!place || place !== stops[i - 1].place));
    });
  };
  var hueOf = (color) => {
    if (!color || !CSS.supports("color", color)) return null;
    const [red, green, blue, alpha] = toRgba(color);
    if (alpha < 0.05) return null;
    const { lightness, a, b } = toLab([red, green, blue]);
    if (Math.hypot(a, b) < (lightness > 0.9 ? 0.025 : 0.05)) return null;
    const angle = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
    const ENDS = [40, 75, 115, 165, 215, 275, 325];
    if (angle < 10) return ENDS.length;
    const index = ENDS.findIndex((end) => angle < end);
    return index < 0 ? ENDS.length : index;
  };
  var canvasColor = () => {
    const scheme = getComputedStyle(document.documentElement).colorScheme;
    const isDark = scheme.includes("dark") && (!scheme.includes("light") || matchMedia("(prefers-color-scheme: dark)").matches);
    return isDark ? [18, 18, 18] : [255, 255, 255];
  };
  var backdropOf = (element) => {
    const layers = [];
    for (let node = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage !== "none" || style.backdropFilter && style.backdropFilter !== "none") return null;
      if (Number(style.opacity) < 1) return null;
      const color = toRgba(style.backgroundColor);
      if (color[3] > 0) layers.push(color);
      if (color[3] === 1) break;
      if (style.position === "fixed" || style.position === "absolute") return null;
    }
    return layers.reduceRight((under, layer) => blend(layer, under), canvasColor());
  };

  // src/checker/page/rules/finish.ts
  var hasBox = (element) => {
    const { borderTopWidth, borderBottomWidth, borderLeftWidth, borderTopColor, backgroundColor, borderTopLeftRadius } = getComputedStyle(element);
    const isBordered = [borderTopWidth, borderBottomWidth, borderLeftWidth].every((width) => parseFloat(width) > 0) && toRgba(borderTopColor)[3] > 0.02;
    return isBordered || toRgba(backgroundColor)[3] > 0.02 && parseFloat(borderTopLeftRadius) > 0;
  };
  function checkCardHeights({ visible, add }) {
    const MIN = 120;
    for (const parent of visible) {
      if (!/grid|flex/.test(getComputedStyle(parent).display)) continue;
      const cards = [...parent.children].filter((child) => {
        const { width, height } = child.getBoundingClientRect();
        return width >= MIN && height >= MIN / 2 && isVisible(child) && !child.matches("button, a, input, img, svg, video") && hasBox(child);
      });
      for (const [index, card] of cards.entries()) {
        const before = cards[index - 1]?.getBoundingClientRect();
        const box = card.getBoundingClientRect();
        if (!before || Math.abs(before.top - box.top) > 2 || box.left < before.right) continue;
        const column = (one) => cards.map((other) => other.getBoundingClientRect()).filter(({ left }) => Math.abs(left - one.left) < 2);
        const endOf = (one) => Math.max(
          ...column(one).filter(({ top }) => top < Math.max(before.bottom, box.bottom)).map(({ bottom }) => bottom)
        );
        if (Math.abs(endOf(before) - endOf(box)) <= 2) continue;
        const difference = Math.round(Math.abs(before.height - box.height));
        if (difference > 2) add("error", "A5", card, `This card and the one beside it have different heights, ${difference}px apart`);
      }
    }
  }
  function checkPlainControls({ visible, add }) {
    const look = (element) => {
      const { borderTopStyle, borderTopWidth, borderTopColor, borderTopLeftRadius, backgroundColor } = getComputedStyle(element);
      return [borderTopStyle, borderTopWidth, borderTopColor, borderTopLeftRadius, backgroundColor].join();
    };
    const plain = /* @__PURE__ */ new Map();
    const plainLook = (element) => {
      const type = element.getAttribute("type") ?? "";
      const key = `${element.localName} ${type}`;
      const known = plain.get(key);
      if (known) return known;
      const copy = document.createElement(element.localName);
      if (type) copy.setAttribute("type", type);
      copy.style.cssText = "all: revert; position: fixed; visibility: hidden";
      document.body.append(copy);
      const own = look(copy);
      copy.remove();
      plain.set(key, own);
      return own;
    };
    const CONTROLS = "input:not([type='checkbox'], [type='radio'], [type='range'], [type='file'], [type='color'], [type='image']), textarea, select, button";
    for (const control of visible.filter((element) => element.matches(CONTROLS)))
      if (look(control) === plainLook(control)) add("error", "A67", control, "This control has the look of the browser, and no design");
  }
  var isArrow = (element) => {
    const box = element?.getBoundingClientRect();
    return Boolean(element?.matches("svg") && box && box.width <= 24 && box.height <= 24);
  };
  function checkDropdownArrows({ visible, add }) {
    const FAR = 28;
    for (const field of visible.filter(
      (element) => element.matches("[aria-haspopup='listbox'], [role='combobox']:not(input), .select-trigger, button[aria-expanded]")
    )) {
      const arrow = [...field.querySelectorAll("svg")].at(-1);
      const words2 = wordBoxes(field);
      if (!arrow || !isArrow(arrow) || !words2.length) continue;
      const isRtl = getComputedStyle(field).direction === "rtl";
      const [box, icon] = [field.getBoundingClientRect(), arrow.getBoundingClientRect()];
      const isAfterWords = isRtl ? icon.right <= Math.min(...words2.map(({ left }) => left)) + 2 : icon.left >= Math.max(...words2.map(({ right }) => right)) - 2;
      const gap = Math.round(isRtl ? icon.left - box.left : box.right - icon.right);
      if (isAfterWords && gap > FAR)
        add("warning", "A67", field, `The arrow follows the words, and ${gap}px stay empty after it. Put it at the end of the field`);
    }
  }
  function checkFieldStart({ visible, add }) {
    const MAX_LENGTH = 3;
    for (const field of visible.filter((element) => element.matches("input, select, [role='combobox'], [aria-haspopup='listbox']"))) {
      const sign = field.previousElementSibling;
      if (!sign || !isVisible(sign) || !hasBox(field) || sign.matches("label, button, svg, input")) continue;
      const text = sign.textContent?.trim() ?? "";
      const [a, b] = [sign.getBoundingClientRect(), field.getBoundingClientRect()];
      const isBeside = a.bottom > b.top && a.top < b.bottom && (a.right <= b.left + 1 || a.left >= b.right - 1);
      if (text && text.length <= MAX_LENGTH && !/^\d/.test(text) && isBeside)
        add("warning", "A67", field, `"${text}" stands outside the field and pushes it off the line of its name, put it inside`);
    }
  }
  function checkGluedIcons({ visible, add }) {
    const LEAST = 3;
    for (const title of visible.filter(
      (element) => element.matches("h1, h2, h3, h4, label, legend, th, dt, p, span, button, a") && ownText(element)
    )) {
      const icon = [...title.children].map((child) => child.matches("svg") ? child : child.querySelector(":scope > svg")).find((svg) => svg && isVisible(svg));
      if (!icon) continue;
      const box = icon.getBoundingClientRect();
      const near = wordBoxes(title).filter(({ top, bottom }) => bottom > box.top && top < box.bottom);
      const gaps = near.map(({ left, right }) => Math.max(box.left - right, left - box.right)).filter((gap2) => gap2 > -4);
      const gap = Math.min(...gaps);
      if (gaps.length && gap < LEAST) add("warning", "A67", title, "The icon touches the words beside it, leave 6 to 8px");
    }
  }
  function checkClosedPopups({ visible, add }) {
    const open = visible.find((element) => element.matches("dialog:not([open]), [popover]:not(:popover-open)"));
    if (open) add("error", "A67", open, "It is closed and still seen, a display style of the page opens it");
  }
  function checkCoveredControls({ visible, add }) {
    const layers = visible.filter((element) => element.matches("dialog[open], [popover]:popover-open, [role='dialog'], [aria-modal='true']"));
    const opened = visible.filter((element) => element.matches("[aria-expanded='true'][aria-controls]"));
    const panels = [...layers, ...opened.flatMap((button) => document.getElementById(button.getAttribute("aria-controls") ?? "") ?? [])];
    const top = panels.at(-1);
    if (!top) return;
    for (const control of visible.filter((element) => top.contains(element) && element.matches("a, button, input, select, textarea"))) {
      const { left, top: start, width, height } = control.getBoundingClientRect();
      const [x, y] = [left + width / 2, start + height / 2];
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
      const over = document.elementFromPoint(x, y);
      if (!over || top.contains(over) || over.contains(top)) continue;
      if (getComputedStyle(control).pointerEvents === "none") continue;
      add("error", "A67", control, `It cannot be pressed, ${describe(over)} lies over it`);
      return;
    }
  }

  // src/checker/page/screen.ts
  var BRANDS = /\b(logo|brand|whatsapp|telegram|slack|discord|instagram|facebook|linkedin|tiktok|youtube|google|gmail|apple|microsoft|github|gitlab|notion|figma|jira|airtable|zapier|hubspot|salesforce|shopify|stripe|paypal|dropbox|zoom|openai|anthropic|aws|amazon)\b/i;
  var FAMILIES = ["red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"];
  var FRAME = "nav, body > header, body > footer, [role='navigation'], [role='banner'], [role='contentinfo']";
  var CONTROL = "button, summary, a[href], [role='button'], [role='link'], [role='tab'], [role='menuitem'], input[type='submit']";
  var nameOf = (element) => {
    const words2 = element.getAttribute("aria-label") || element.textContent || element.getAttribute("title") || "";
    return words2.replace(/\s+/g, " ").trim();
  };
  var isLogo = (element) => {
    if (!element.matches("svg, img")) return false;
    const signs = ["class", "id", "alt", "aria-label", "title", "src"].map((name) => element.getAttribute(name) ?? "");
    const title = element.querySelector("title")?.textContent ?? "";
    const isMarked = (text) => !text.startsWith("data:") && BRANDS.test(text.replace(/[_/.-]/g, " "));
    return [...signs, title].some(isMarked);
  };
  var isPhoto = (element) => {
    const { width, height } = element.getBoundingClientRect();
    if (Math.min(width, height) < 16 || element.matches("select, input, button")) return false;
    return element.matches("img") || /url\("?(?!data:image\/svg)/.test(getComputedStyle(element).backgroundImage);
  };
  function colorsOf(element) {
    const { color, backgroundColor, fill, stroke } = getComputedStyle(element);
    if (element.closest("svg")) return element.matches("path, circle, rect, line, polyline, polygon") ? [fill, stroke] : [];
    const dot = getComputedStyle(element, "::before");
    return [ownText(element) ? color : "", backgroundColor, dot.content === "none" ? "" : dot.backgroundColor];
  }
  function countRows(content) {
    const counts = content.map((parent) => {
      const kinds = Map.groupBy([...parent.children].filter(isVisible), (child) => `${child.localName} ${child.classList[0] ?? ""}`);
      const seen = [...kinds.values()].map(
        (children) => children.filter((child) => {
          const { top, bottom, width, height } = child.getBoundingClientRect();
          return top >= 0 && bottom <= innerHeight && width >= 160 && height >= 20;
        }).length
      );
      return Math.max(0, ...seen);
    });
    return Math.max(0, ...counts);
  }
  function readScreen() {
    const content = [...document.body.querySelectorAll("*")].filter((element) => isVisible(element) && !element.closest(FRAME));
    const logos = content.filter(isLogo);
    const families = new Set(content.flatMap(colorsOf).map((color) => hueOf(color)));
    const isCard = (element) => {
      const { width, height } = element.getBoundingClientRect();
      return width >= 120 && height >= 48 && !element.matches(`${CONTROL}, input, textarea, select, img, svg, video, table *`) && hasBox(element);
    };
    const names = (elements) => [...new Set(elements.map(nameOf).filter((name) => name && name.length <= 60))];
    return {
      photos: content.filter((element) => isPhoto(element) && !logos.includes(element)).length,
      logos: logos.length,
      colors: FAMILIES.filter((_, index) => families.has(index)),
      actions: names(content.filter((element) => element.matches(CONTROL))),
      known: names([...document.body.querySelectorAll(`${CONTROL}, [role='option']`)]),
      cards: content.filter(isCard).length,
      rows: countRows(content)
    };
  }

  // src/checker/page/rules/chat.ts
  var SIDE = { phone: 24, computer: 48 };
  var ENOUGH = 900;
  var SAME = 2;
  var innerSides = (element) => {
    const { left, right } = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const inside = (side) => parseFloat(style[`padding${side}`]) + parseFloat(style[`border${side}Width`]);
    return { left: left + inside("Left"), right: right - inside("Right") };
  };
  function checkChatLines({ visible, add }) {
    const talk = visible.find((element) => element.matches("[role='log']"));
    const field = visible.find((element) => element.matches("form textarea"));
    const form = field?.closest("form");
    if (!talk || !field || !form) return;
    const box = form.getBoundingClientRect();
    const isOff = (one, other) => Math.abs(one - other) > SAME;
    for (const button of visible.filter((element) => element.matches("button, a") && getComputedStyle(element).position === "fixed")) {
      const { left, right, top } = button.getBoundingClientRect();
      if (top > 100) continue;
      const isLeft = left + right < box.left + box.right;
      const off = isLeft ? left - box.left : right - box.right;
      if (isOff(off, 0)) add("warning", "A58", button, `It stands ${Math.round(Math.abs(off))}px off the edge of the message box`);
    }
    const [words2, text] = [innerSides(field), innerSides(talk)];
    if (isOff(words2.left, text.left) || isOff(words2.right, text.right))
      add(
        "warning",
        "A58",
        talk,
        `The talk starts at ${Math.round(text.left)}px and the words in the message box at ${Math.round(words2.left)}px`
      );
  }
  function checkBoxControls({ visible, add }) {
    for (const field of visible.filter((element) => element.matches("form textarea"))) {
      const form = field.closest("form");
      if (!form) continue;
      const box = form.getBoundingClientRect();
      const out = visible.find((element) => {
        const { left, right } = element.getBoundingClientRect();
        return element.matches("button") && form.contains(element) && !element.closest("[popover]") && (left < box.left - 1 || right > box.right + 1);
      });
      if (out) add("error", "A62", out, "This button is pushed out of the message box, move some of the others into the plus menu");
    }
  }
  function checkChatWidth({ isPhone, visible, add }) {
    for (const talk of visible.filter((element) => element.matches("[role='log']"))) {
      let holder = talk.parentElement;
      while (holder?.parentElement && !/auto|scroll/.test(getComputedStyle(holder).overflowY)) holder = holder.parentElement;
      if (!holder) continue;
      const style = getComputedStyle(talk);
      const width = talk.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      if (width < Math.min(holder.clientWidth - SIDE[isPhone ? "phone" : "computer"] * 2, ENOUGH) - 1)
        add("warning", "A58", talk, `The chat uses ${Math.round(width)}px of ${holder.clientWidth}px, let it use the width of the screen`);
    }
  }

  // src/checker/page/rules/controls.ts
  var MIN_TAP_SIZE = 44;
  function checkHints({ visible, add }) {
    const MAX_ON_SCREEN = 2;
    const isMark = (element) => element.matches("button, a, [role='button'], abbr, span") && element.getBoundingClientRect().width <= 48 && (/^[?\u24d8\u2139]$/.test(element.textContent?.trim() ?? "") || /^(help|info|more info)$/i.test(element.getAttribute("aria-label") ?? ""));
    const marks = visible.filter((element) => isMark(element) && ![...element.children].some(isMark));
    const list = marks.map((mark) => mark.closest("nav, ul, ol, table, [role='menu'], .form-card")).find((group, index, all) => group && all.indexOf(group) !== index);
    if (list) add("warning", "A48", list, "A question mark on several rows, explain on hover or in one line under the group");
    else if (marks.length > MAX_ON_SCREEN)
      add("warning", "A48", marks[0], `${marks.length} question marks on one screen, keep the one that is needed`);
    for (const element of visible.filter((item) => item.matches("button[title], a[title], [role='button'][title]")))
      add("warning", "A48", element, "The hint of the browser comes late and has its own look, use the hint of the design");
  }
  function checkMenuIcons({ visible, add }) {
    for (const button of visible.filter((element) => element.matches("button, [role='button'], summary, a"))) {
      const icon = button.querySelector("svg");
      if (!icon) continue;
      const label = `${button.getAttribute("aria-label") ?? ""} ${button.title} ${icon.getAttribute("class") ?? ""}`;
      if (!/\bmenu\b|hamburger/i.test(label)) continue;
      const lines = icon.querySelectorAll("line, rect, path");
      const strokes = lines.length === 1 ? lines[0].getAttribute("d")?.match(/m/gi)?.length ?? 1 : lines.length;
      if (strokes === 3) add("error", "A6", button, "The menu icon has three lines, use two");
    }
  }
  function checkTwinActions({ visible, add }) {
    const actions = visible.filter((element) => element.matches("a, button, [role='button']"));
    const named = (pattern) => actions.find((element) => pattern.test(element.textContent.trim()));
    const signIn = named(/^(sign in|log ?in|התחברות|כניסה)$/i);
    const signUp = named(/^(sign up|register|create (an )?account|הרשמה)$/i);
    if (signIn && signUp && signIn.parentElement === signUp.parentElement) {
      add("warning", "A22", signUp, "Sign in and sign up sit side by side, one button is enough");
    }
  }
  function checkTapTargets({ isPhone, visible, add }) {
    if (!isPhone) return;
    for (const element of visible.filter((node) => node.matches("button, [role='button'], summary, select, nav a"))) {
      const box = element.getBoundingClientRect();
      const layers = ["::before", "::after"].map((layer) => getComputedStyle(element, layer)).filter(({ content, position }) => content !== "none" && position === "absolute");
      const largest = (side) => Math.max(box[side], ...layers.map((layer) => parseFloat(layer[side]) || 0));
      const [width, height] = [largest("width"), largest("height")];
      if (width < MIN_TAP_SIZE - 0.5 || height < MIN_TAP_SIZE - 0.5) {
        add("warning", "A2", element, `Tap target is ${Math.round(width)} by ${Math.round(height)}, aim for ${MIN_TAP_SIZE}`);
      }
    }
  }
  function checkInputs({ isPhone, visible, add }) {
    if (!isPhone) return;
    const typed = "input:not([type='checkbox'], [type='radio'], [type='range'], [type='file'], [type='button'], [type='submit']), textarea, select";
    for (const field of visible.filter((element) => element.matches(typed))) {
      const size = parseFloat(getComputedStyle(field).fontSize);
      if (size < 16) add("error", "A2", field, `Field text is ${size}px, iPhones zoom in below 16px`);
    }
  }
  function checkButtonArrows({ visible, add }) {
    for (const button of visible.filter((element) => element.matches("button, [role='button'], a"))) {
      const text = button.textContent.trim();
      if (/\p{L}.*[→➜➔⟶]$/u.test(text) && !/^(next|continue|הבא)/i.test(text)) add("warning", "C45", button, "Arrow at the end of a button");
    }
  }
  function checkDateFields({ visible, add }) {
    for (const input of visible.filter(
      (element) => element.matches("input[type='date'], input[type='datetime-local'], input[type='month'], input[type='week']")
    )) {
      add("warning", "A36", input, "The browser's own date field is showing, use a calendar in the style of the product");
    }
  }
  function checkFileButtons({ visible, add }) {
    for (const input of visible.filter((element) => element.matches("input[type='file']"))) {
      const { opacity, clipPath } = getComputedStyle(input);
      const { width, height } = input.getBoundingClientRect();
      if (Number(opacity) > 0 && clipPath === "none" && width > 2 && height > 2)
        add("error", "A35", input, "The browser's own file button is showing, use a designed area that also accepts dragged files");
    }
  }
  function checkDragOnPhone({ visible, add }) {
    if (!matchMedia("(hover: none)").matches) return;
    const talksAboutDragging = /\b(drag|drop)\b[^.]*\b(files?|photos?|images?|pictures?|here)\b|\bdrag (and|&) drop\b|(גררו|גרור|לגרור)/i;
    for (const element of visible) {
      if (talksAboutDragging.test(ownText(element)))
        add("warning", "A35", element, "Talks about dragging on a phone, where a file is only chosen");
    }
  }
  var PERIOD = /^(last|past) (\d+ )?(minutes?|hours?|days?|weeks?|months?|years?)$|^(today|yesterday|this (week|month|year))$/i;
  function checkPeriodButton({ visible, add }) {
    const ROOM = 120;
    for (const control of visible.filter((element) => element.matches("select, button[aria-haspopup], button[aria-expanded]"))) {
      if (control.closest("form, [role='listbox'], [role='menu']")) continue;
      const text = control instanceof HTMLSelectElement ? control.selectedOptions[0]?.text ?? "" : control.innerText;
      if (!PERIOD.test(text.trim())) continue;
      const words2 = text.trim().length * parseFloat(getComputedStyle(control).fontSize) * 0.6;
      if (control.getBoundingClientRect().width > words2 + ROOM)
        add("warning", "A36", control, "The period looks like a form field, use a small button with a calendar icon, as wide as its words");
    }
  }
  function checkPeriodList({ visible, add }) {
    const lists = /* @__PURE__ */ new Map();
    for (const row of visible.filter(
      (element) => element.matches("button, [role='option'], [role='menuitem'], [role='menuitemradio'], li") && PERIOD.test(element.innerText.trim())
    )) {
      const list = row.parentElement;
      if (list && !row.querySelector("button, [role='option']")) lists.set(list, (lists.get(list) ?? 0) + 1);
    }
    for (const [list, count] of lists)
      if (count > 5)
        add("warning", "A36", list, `${count} ready periods, keep the three or four that fit this screen and one for exact dates`);
  }
  function checkButtonWidth({ isPhone, visible, add }) {
    if (!isPhone) return;
    const SMALL = 40;
    for (const button of visible.filter((element) => element.matches("button:not([aria-haspopup]), [role='button']"))) {
      const { borderTopWidth, borderTopColor, backgroundColor } = getComputedStyle(button);
      const hasShape = toRgba(backgroundColor)[3] > 0 || parseFloat(borderTopWidth) > 0 && toRgba(borderTopColor)[3] > 0;
      const parent = button.parentElement;
      if (!hasShape || !parent || !button.innerText.trim()) continue;
      const box = button.getBoundingClientRect();
      if (box.height < SMALL || parent.matches("li, td, nav, [role='status']")) continue;
      const isAlone = [...parent.children].every((other) => {
        const { top, bottom, width } = other.getBoundingClientRect();
        return other === button || !width || bottom <= box.top || top >= box.bottom;
      });
      const { paddingLeft, paddingRight } = getComputedStyle(parent);
      const room = parent.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
      if (isAlone && room > document.documentElement.clientWidth * 0.6 && box.width < room * 0.9)
        add("warning", "A15", button, "On a phone a button fills the width");
    }
  }
  function checkButtonAir({ visible, add }) {
    const LEAST = 14;
    const SMALL = 32;
    for (const button of visible.filter((element) => element.matches("button, [role='button'], a[class*='button' i]"))) {
      const { borderTopWidth, borderTopColor, backgroundColor, borderTopLeftRadius } = getComputedStyle(button);
      const hasShape = toRgba(backgroundColor)[3] > 0.02 || parseFloat(borderTopWidth) > 0 && toRgba(borderTopColor)[3] > 0.02;
      const box = button.getBoundingClientRect();
      const isRound = parseFloat(borderTopLeftRadius) >= box.height * 0.4;
      const words2 = wordBoxes(button);
      if (!hasShape || !isRound || box.height < SMALL || button.innerText.trim().length < 3 || !words2.length) continue;
      const start = Math.min(...words2.map(({ left }) => left)) - box.left;
      const end = box.right - Math.max(...words2.map(({ right }) => right));
      const air = Math.round(Math.min(start, end));
      if (air < LEAST) add("warning", "A15", button, `The words are ${air}px from the end of the button, leave 16 or give it more room`);
    }
  }
  function checkDeleteButtons({ visible, add }) {
    const isRed = (color) => {
      const [red, green, blue, alpha] = toRgba(color);
      return alpha > 0.5 && red > green + 40 && red > blue + 40;
    };
    for (const button of visible.filter((element) => element.matches("button, [role='button'], [role='menuitem']"))) {
      if (!/^(delete|erase|מחק|מחיק)/i.test(button.innerText.trim())) continue;
      const { color, backgroundColor } = getComputedStyle(button);
      if (!isRed(color) && !isRed(backgroundColor)) add("warning", "A15", button, "A delete button looks like a regular one, make it red");
    }
  }

  // src/checker/page/rules/document.ts
  function isHebrewSite() {
    if (!isLanding() || document.querySelector("link[hreflang], a[hreflang], [data-language], select[name*='lang' i]")) return false;
    const letters = document.body.innerText.match(/\p{L}/gu) ?? [];
    return letters.filter((letter) => /\p{Script=Hebrew}/u.test(letter)).length > letters.length * 0.7;
  }
  function checkHeaderAction({ isPhone, add }) {
    if (isPhone || innerWidth < 1200 || !isLanding()) return;
    const header = document.querySelector("header");
    if (!header || !isVisible(header)) return;
    const isFilled = (element) => isVisible(element) && toRgba(getComputedStyle(element).backgroundColor)[3] > 0.5;
    if (![...header.querySelectorAll("a, button")].some(isFilled))
      add("warning", "A76", header, "The header has no main button, so its end is empty and the action is far away");
  }
  function checkLogo({ visible, add }) {
    const isRight = (element) => element.getBoundingClientRect().left > innerWidth / 2;
    const isHebrew = isHebrewSite();
    if (!isHebrew && (document.documentElement.dir === "rtl" || document.body.dir === "rtl")) {
      add("error", "A10", document.body, "The whole page is set to right-to-left. Set the direction on text blocks only");
    }
    const logo = visible.find(
      (element) => element.matches("header [class*='logo' i], header img[alt*='logo' i], nav [class*='logo' i], [data-logo], header a[href='/']")
    );
    if (!logo) return;
    if (isHebrew && !isRight(logo)) add("warning", "A10", logo, "This site is only in Hebrew, so its logo and menu start on the right");
    if (!isHebrew && isRight(logo)) add("error", "A10", logo, "The logo sits on the right side of the header");
  }
  function checkLinkPreview({ add }) {
    const root = document.documentElement;
    const content = (name) => document.querySelector(`meta[property="${name}"], meta[name="${name}"]`)?.content.trim();
    if (/noindex/i.test(content("robots") ?? "")) return;
    const missing = ["description", "og:title", "og:description", "og:url", "og:image"].filter((name) => !content(name));
    const isDraft = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
    const isOnlyAddress = missing.every((name) => name === "og:url" || name === "og:image");
    if (missing.length)
      add(isDraft && isOnlyAddress ? "warning" : "error", "A26", root, `A shared link has no full preview, missing: ${missing.join(", ")}`);
    const image = content("og:image");
    if (image && !/^https?:\/\//i.test(image)) add("error", "A26", root, "og:image must be a full address starting with https://");
  }
  function checkMotion({ visible, add }) {
    let isUnknown = false;
    const readRules = (sheet) => {
      try {
        return [...sheet.cssRules];
      } catch {
        if (!/fonts\.|typekit/.test(sheet.href ?? "")) isUnknown = true;
        return [];
      }
    };
    const respectsSetting = [...document.styleSheets].flatMap(readRules).some((rule) => rule.cssText.includes("prefers-reduced-motion"));
    const moving = visible.filter((element) => getComputedStyle(element).animationName !== "none");
    if (moving.length && !respectsSetting && !isUnknown) add("warning", "A25", moving[0], "Animations ignore the reduced motion setting");
  }
  function checkAccess({ visible, add }) {
    const zoom = document.querySelector("meta[name='viewport']")?.content ?? "";
    const limit = Number(/maximum-scale\s*=\s*([\d.]+)/i.exec(zoom)?.[1] ?? Infinity);
    if (limit < 2 || /user-scalable\s*=\s*(no|0)/i.test(zoom)) add("error", "D22", document.documentElement, "Zooming is blocked");
    for (const image of visible.filter((element) => element.matches("img:not([alt])"))) add("error", "D19", image, "Image without alt text");
    for (const control of visible.filter(
      (element) => element.matches("button, a[href], input:not([type='hidden']), select, textarea")
    )) {
      const label = [
        control.getAttribute("aria-label"),
        control.getAttribute("aria-labelledby"),
        control.title,
        control.matches("button, a") ? control.textContent : control.type === "submit" || control.type === "button" ? control.value : "",
        ...[...control.labels ?? []].map((element) => element.textContent),
        ...[...control.querySelectorAll("img[alt], svg title, [aria-label]")].map(
          (element) => element.alt || element.textContent || element.ariaLabel
        )
      ];
      if (!label.some((text) => text?.trim())) add("error", "D19", control, "Control without a name for screen readers");
    }
  }

  // src/checker/page/rules/forms.ts
  var FIELD2 = "input:not([type='checkbox'], [type='radio'], [type='range'], [type='hidden'], [type='file'], [type='button'], [type='submit']), textarea, select, .select-trigger, [role='combobox']";
  var LISTED = /\b(table|base|sheet|spreadsheet|worksheet|channel|calendar|database|folder|workspace|project|board|bucket|repository)\b.{0,12}\b(id|name|key)\b/i;
  var MAKES_NEW = /\b(new|create|add|rename)\b/i;
  var nameOf2 = (field) => {
    const labels = field instanceof HTMLInputElement ? [...field.labels ?? []].map((label) => label.textContent) : [];
    return [field.getAttribute("aria-label"), ...labels, field.getAttribute("placeholder")].filter(Boolean).join(" ");
  };
  function checkTypedChoices({ visible, add }) {
    for (const field of visible.filter((element) => element.matches("input[type='text'], input:not([type])"))) {
      const name = nameOf2(field);
      if (!LISTED.test(name) || field.hasAttribute("list") || field.getAttribute("role") === "combobox") continue;
      const around = field.closest("form, dialog, section")?.querySelector("h1, h2, h3, [type='submit']")?.textContent ?? "";
      if (MAKES_NEW.test(`${name} ${around}`)) continue;
      add("warning", "A55", field, `"${name.trim().slice(0, 40)}" is typed by hand, show the real ones in a dropdown`);
    }
  }
  var LONG = 8;
  function checkLongLists({ visible, add }) {
    const report = (element, count) => add("error", "A69", element, `${count} choices and no search, put a search at the top of the list`);
    for (const element of visible) {
      if (element instanceof HTMLSelectElement && element.options.length > LONG) report(element, element.options.length);
      if (!element.matches("[role='listbox']")) continue;
      const count = element.querySelectorAll("[role='option']").length;
      const around = element.closest("[role='dialog'], dialog, [popover]") ?? element.parentElement ?? element;
      const isTyped = element.id && document.querySelector(`input[aria-controls="${CSS.escape(element.id)}"]`);
      if (count > LONG && !isTyped && !around.querySelector("input:not([type='hidden'], [type='checkbox'], [type='radio'])"))
        report(element, count);
    }
  }
  function checkConnectedFields({ visible, add }) {
    const groups = /* @__PURE__ */ new Map();
    for (const field of visible.filter((element) => element.matches(FIELD2))) {
      const style = getComputedStyle(field);
      const hasBox2 = parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== "none" && parseFloat(style.borderLeftWidth) > 0;
      const form = field.closest("form, dialog, fieldset, section, main");
      if (hasBox2 && form && !field.closest("table, [role='grid'], [role='search']")) groups.set(form, [...groups.get(form) ?? [], field]);
    }
    for (const fields of groups.values()) {
      let tower = 1;
      for (const [index, field] of fields.entries()) {
        const above = fields[index - 1]?.getBoundingClientRect();
        const box = field.getBoundingClientRect();
        const gap = above ? box.top - above.bottom : 0;
        tower = above && Math.abs(above.left - box.left) < 2 && Math.abs(above.width - box.width) < 2 && gap > 4 && gap < 80 ? tower + 1 : 1;
        if (tower !== 3) continue;
        add("warning", "A56", field, "Three or more separate boxes under each other, make them rows of one card");
        break;
      }
    }
  }
  function checkRepeatedTitles({ visible, add }) {
    const titles = visible.filter((element) => element.matches("h1, h2, h3, h4, legend, label, .label, [role='heading']"));
    for (const [index, title] of titles.entries()) {
      const before = titles[index - 1];
      const text = title.textContent.trim().toLowerCase();
      if (!before || !text || before.contains(title) || before.textContent.trim().toLowerCase() !== text) continue;
      const gap = title.getBoundingClientRect().top - before.getBoundingClientRect().bottom;
      if (gap > -4 && gap < 48)
        add("error", "A57", title, `"${title.textContent.trim().slice(0, 40)}" is written twice, one under the other`);
    }
  }
  function checkDropdownWidth({ visible, add }) {
    for (const trigger of visible.filter(
      (element) => element.matches(
        "[aria-expanded='true'][aria-haspopup='listbox'], [role='combobox'][aria-expanded='true'], .select-trigger[aria-expanded='true']"
      )
    )) {
      const panel = document.getElementById(trigger.getAttribute("aria-controls") ?? "") ?? (trigger instanceof HTMLButtonElement ? trigger.popoverTargetElement : null) ?? trigger.parentElement?.querySelector("[role='listbox']");
      if (!(panel instanceof HTMLElement) || !visible.includes(panel) || trigger.closest("table, [role='grid']")) continue;
      const list = panel.getBoundingClientRect();
      if (innerWidth - list.width <= 24) continue;
      const isSame = (element) => {
        const box = element.getBoundingClientRect();
        return Math.abs(box.left - list.left) <= 1.5 && Math.abs(box.width - list.width) <= 1.5;
      };
      if ([trigger, trigger.parentElement, trigger.parentElement?.parentElement].some((element) => element && isSame(element))) continue;
      const field = trigger.closest(".form-row") ?? trigger;
      add(
        "warning",
        "A1",
        panel,
        `The open list is ${Math.round(list.width)}px wide and its field ${Math.round(field.getBoundingClientRect().width)}px, make them the same`
      );
    }
  }

  // src/checker/page/rules/icons.ts
  function checkIcons({ add }) {
    const isIcon = (svg) => {
      const { width, height } = svg.getBoundingClientRect();
      return width <= 32 && height <= 32 && (svg.viewBox.baseVal?.width ?? 0) > 0;
    };
    const icons = [...document.body.querySelectorAll("svg")].filter(
      (svg) => isVisible(svg) && isIcon(svg) && !svg.closest("[class*='logo' i]")
    );
    const drawing = (svg) => {
      const lines = [...svg.querySelectorAll("path, line, polyline, circle, rect")].map((shape) => getComputedStyle(shape));
      const stroked2 = lines.find(({ stroke }) => stroke !== "none");
      if (stroked2) return { svg, line: parseFloat(stroked2.strokeWidth) * svg.getBoundingClientRect().width / svg.viewBox.baseVal.width };
      return svg.viewBox.baseVal.width === 256 ? { svg, phosphor: true } : null;
    };
    const drawings = icons.map(drawing).filter((item) => item !== null);
    const stroked = drawings.flatMap(({ svg, line }) => line ? [{ svg, line }] : []);
    const other = drawings.find(({ phosphor }) => phosphor);
    if (stroked.length && other) add("warning", "A28", stroked[0].svg, "Icons from two different sets on one screen");
    const thin = Math.min(...stroked.map(({ line }) => line));
    const thick = stroked.find(({ line }) => line > thin + 0.4);
    if (thick) add("warning", "A28", thick.svg, `Icon lines have different weights: ${thin.toFixed(1)}px and ${thick.line.toFixed(1)}px`);
  }
  function checkListIcons({ visible, add }) {
    const MIN_ROWS = 3;
    const hasDot = (row) => [...row.querySelectorAll("*")].some((item) => {
      const { content, width, backgroundColor } = getComputedStyle(item, "::before");
      return content !== "none" && parseFloat(width) >= 6 && toRgba(backgroundColor)[3] > 0.5;
    });
    const hasIcon = (row) => hasDot(row) || [...row.querySelectorAll("svg, img, picture, [aria-hidden='true']")].some((item) => {
      const [icon, box] = [item.getBoundingClientRect(), row.getBoundingClientRect()];
      return icon.width > 0 && icon.left + icon.width / 2 < box.left + box.width / 2;
    });
    const isPlainValue = (row) => /^[\d\s:.,/%+-]+$/.test(row.textContent.trim());
    const LIST = "[role='listbox'], [role='menu'], [popover], dialog nav";
    const rowsOf = (list) => {
      const marked = [...list.querySelectorAll("[role='option'], [role^='menuitem'], a")];
      if (marked.length) return marked;
      const buttons = [...list.querySelectorAll("button")].filter((button) => isVisible(button) && button.innerText.trim());
      const tops = new Set(buttons.map((button) => Math.round(button.getBoundingClientRect().top)));
      return tops.size === buttons.length ? buttons.filter((button) => button.offsetWidth > list.clientWidth * 0.8) : [];
    };
    const lists = visible.filter((element) => element.matches(LIST));
    for (const list of lists) {
      const rows = rowsOf(list);
      if (lists.some((other) => other !== list && list.contains(other) && rowsOf(other).length === rows.length)) continue;
      if (rows.length < MIN_ROWS || rows.every(isPlainValue)) continue;
      const count = rows.filter(hasIcon).length;
      if (count === 0) add("warning", "A29", list, "A list of choices without icons");
      else if (count < rows.length) add("warning", "A29", list, `Only ${count} of ${rows.length} rows have an icon`);
    }
  }
  function checkProviderLogos({ visible, add }) {
    const PROVIDERS = "whatsapp|telegram|slack|discord|messenger|instagram|facebook|linkedin|tiktok|youtube|google|gmail|google (?:calendar|drive|sheets)|apple|microsoft|outlook|microsoft teams|github|gitlab|notion|figma|trello|asana|jira|linear|airtable|zapier|hubspot|salesforce|intercom|zendesk|shopify|stripe|paypal|dropbox|zoom|twilio|mailchimp|openai|anthropic";
    const LABEL = new RegExp(
      `^(?:(?:continue|sign in|log in|connect|connect to|connect with) (?:with )?|(?:התחברות|חיבור) (?:עם |ל-?))?(?:${PROVIDERS})$`,
      "i"
    );
    const isPicture = (element) => {
      const { backgroundImage, maskImage } = getComputedStyle(element);
      return element.matches("img, svg, picture") || `${backgroundImage} ${maskImage}`.includes("url(");
    };
    const stands = (picture, name) => {
      const NEAR2 = 32;
      const [a, b] = [picture.getBoundingClientRect(), name.getBoundingClientRect()];
      const across = Math.max(a.left - b.right, b.left - a.right);
      const down = Math.max(a.top - b.bottom, b.top - a.bottom);
      return a.width > 0 && a.width <= 80 && Math.max(across, down) <= NEAR2 && Math.min(across, down) < 0;
    };
    const isBeside = (element) => !element.closest("button, a") && // a button carries its own logo
    [...element.parentElement?.parentElement?.querySelectorAll("*") ?? []].some((item) => isPicture(item) && stands(item, element));
    for (const element of visible) {
      if (!LABEL.test(ownText(element).trim()) || element.closest("nav, footer, select")) continue;
      const box = element.closest("button, a, li, article, tr, [class*='card']") ?? element.parentElement ?? element;
      const title = element.closest("dialog, [role='dialog']")?.querySelector("h1, h2, h3");
      const nearby = [box, ...box.querySelectorAll("*"), ...title ? [...title.children, ...title.parentElement?.children ?? []] : []];
      if (!nearby.some((item) => isPicture(item) && !item.closest("[data-close]")) && !isBeside(element)) {
        add("error", "A24", element, "An outside service is named without its logo");
      }
    }
  }

  // src/checker/page/rules/layout.ts
  function checkOverflow({ visible, add }) {
    const limit = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= limit + 1) return;
    const clipped = (element) => {
      for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
        if (getComputedStyle(node).overflowX !== "visible") return true;
      }
      return false;
    };
    const wide = visible.filter((element) => element.getBoundingClientRect().right > limit + 1 && !clipped(element));
    const reach = (element) => element.getBoundingClientRect().right;
    const furthest = Math.max(...wide.map(reach));
    const cause = wide.filter((element) => reach(element) > furthest - 1).findLast((element) => getComputedStyle(element).position !== "fixed");
    add("error", "A2", cause ?? document.body, "The page scrolls sideways because this is wider than the screen");
  }
  var isPainted = (element) => {
    const style = getComputedStyle(element);
    return toRgba(style.backgroundColor)[3] > 0.02 || style.backgroundImage !== "none" || parseFloat(style.borderTopWidth) > 0 && parseFloat(style.borderLeftWidth) > 0 && toRgba(style.borderLeftColor)[3] > 0.02;
  };
  function checkCutText({ visible, add }) {
    const OUTSIDE = 4;
    const limit = document.documentElement.clientWidth;
    const isOut = ({ left, right }) => left < -OUTSIDE && right > 0 || right > limit + OUTSIDE && left < limit;
    const cut = visible.filter((element) => {
      const isControl = element.matches("button, input, select, textarea, a") && isPainted(element);
      if (!ownText(element) && !isControl || isDecorative(element)) return false;
      if (!(isControl && isOut(element.getBoundingClientRect())) && !wordBoxes(element).some(isOut)) return false;
      for (let node = element; node && node !== document.documentElement; node = node.parentElement) {
        const { overflowX, position, animationName } = getComputedStyle(node);
        if (/auto|scroll/.test(overflowX) || position === "fixed" || animationName !== "none") return false;
      }
      return true;
    });
    if (document.documentElement.scrollWidth <= limit + 1 && cut.length)
      add(
        "error",
        "A2",
        cut[0],
        `This is cut at the edge of the screen${cut.length > 1 ? `, here and in ${cut.length - 1} more places` : ""}`
      );
  }
  function checkCards({ visible, add }) {
    const headingsAndText = "h1, h2, h3, h4, h5, h6, p";
    const textsIn = (card) => {
      const texts = [...card.querySelectorAll(headingsAndText)].filter(isVisible);
      return texts.length || !card.matches("button, a") || !card.innerText.trim() ? texts : [card];
    };
    for (const parent of visible) {
      const { display } = getComputedStyle(parent);
      if (!/grid|flex/.test(display) && !parent.matches("ul, ol") || parent.closest("nav")) continue;
      const texts = [...parent.children].filter((child) => isVisible(child) && !child.matches("article")).map(textsIn).filter((list) => list.length > 0);
      if (texts.length < 2) continue;
      const shape = (list) => list.map((element) => element.localName).join();
      if (texts.some((list) => shape(list) !== shape(texts[0]))) continue;
      texts[0].forEach((first, index) => {
        const counts = texts.map((list) => lineCount(list[index]));
        if (new Set(counts).size > 1) {
          const isPile = new Set(texts.map((list) => Math.round(list[0].getBoundingClientRect().left))).size === 1;
          add(
            isPile ? "warning" : "error",
            "A5",
            first,
            `Matching text in ${texts.length} sibling cards has different line counts: ${counts.join(", ")}`
          );
        }
      });
    }
  }
  function checkRows({ visible, add }) {
    for (const list of visible.filter((element) => element.matches("ul, ol"))) {
      const rows = [...list.children].filter(isVisible);
      const isRow = (item) => getComputedStyle(item).display === "flex" || item.children.length === 1 && item.children[0].matches("button, a");
      if (rows.length < 2 || !rows.every(isRow)) continue;
      const heights = rows.map((row) => Math.round(row.getBoundingClientRect().height));
      if (Math.max(...heights) - Math.min(...heights) > 4) add("warning", "B17", list, `Rows have different heights: ${heights.join(", ")}`);
    }
  }
  function checkRowEnds({ visible, add }) {
    for (const list of visible.filter((element) => element.matches("ul, ol, [role='list']"))) {
      const isRtl = getComputedStyle(list).direction === "rtl";
      const ends = [...list.children].filter(isVisible).flatMap((item) => {
        const row = item.matches("button, a") ? item : item.querySelector(":scope > button, :scope > a") ?? item;
        const last = [...row.children].filter(isVisible).at(-1);
        if (!last?.matches("svg") || last === row.children[0]) return [];
        const [box, area] = [last.getBoundingClientRect(), row.getBoundingClientRect()];
        return [{ last, gap: Math.round(isRtl ? box.left - area.left : area.right - box.right), width: area.width }];
      });
      const nearest = Math.min(...ends.map(({ gap }) => gap));
      const wrong = ends.find(({ gap }) => gap - nearest > 4);
      const isColumn = ends.every(({ width }) => Math.abs(width - ends[0].width) < 2);
      if (wrong && isColumn)
        add("error", "A38", wrong.last, `The arrow is ${wrong.gap}px from the end of its row, and ${nearest}px in the other rows`);
    }
  }
  function checkPlanFeatures({ visible, add }) {
    const PRICE = /[$€£₪]\s?\d|\d\s?[€₪]/;
    for (const list of visible.filter((element) => element.matches("ul"))) {
      const items = [...list.children].filter(isVisible);
      const card = list.closest("article, section, li, [class*='card'], [class*='plan']");
      if (items.length < 2 || !card || !PRICE.test(card.textContent ?? "")) continue;
      if (!items.every((item) => item.querySelector(":scope > svg, :scope > img") && !item.querySelector("button, a"))) continue;
      for (const item of items) {
        const range = document.createRange();
        range.selectNodeContents(item.querySelector(":scope > span") ?? item);
        const tops = new Set([...range.getClientRects()].filter(({ width }) => width > 0).map(({ top }) => Math.round(top / 6)));
        if (item.querySelector(":scope > span") && tops.size > 1)
          add("error", "A49", item, `A feature takes ${tops.size} lines, shorten it to one`);
      }
    }
  }
  var isCenteredInside = (element) => {
    const { alignItems, justifyItems, justifyContent, placeItems, flexDirection, display } = getComputedStyle(element);
    if (display.includes("grid")) return `${justifyItems} ${placeItems} ${justifyContent}`.includes("center");
    return (flexDirection.startsWith("column") ? alignItems : justifyContent) === "center";
  };
  var hasNumberBefore = (element) => {
    for (let node = element; node; node = node.parentElement) {
      if (!["none", "normal", '""'].includes(getComputedStyle(node, "::before").content)) return true;
      if (node.matches("li, section, main")) return false;
    }
    return false;
  };
  function checkStartLine({ visible, add }) {
    const popups = visible.filter((element) => element.matches("dialog[open], [popover]:popover-open, [role='dialog']"));
    const root = popups.at(-1) ?? document.body;
    const inside = visible.filter((element) => element !== root && root.contains(element));
    const isLoose = (element) => {
      for (let node = element; node && node !== root; node = node.parentElement) {
        if (["fixed", "sticky", "absolute"].includes(getComputedStyle(node).position)) return true;
      }
      return Boolean(element.closest("nav, [role='listbox'], [role='option'], [aria-pressed], [aria-current]"));
    };
    const wide = root.getBoundingClientRect().width * 0.6;
    const isFullWidth = (box) => box.left < 4 && box.right > innerWidth - 24;
    const painted = inside.filter((element) => isPainted(element) && !isFullWidth(element.getBoundingClientRect()));
    const surfaces = painted.filter((element) => {
      return element.getBoundingClientRect().width >= wide && !isLoose(element) && !painted.some((other) => other !== element && other.contains(element));
    });
    if (!surfaces.length) return;
    const range = document.createRange();
    for (const element of inside) {
      if (!ownText(element) || isLoose(element) || element.closest("button, [role='button'], svg, table")) continue;
      if (painted.some((box2) => box2.contains(element) || element.contains(box2))) continue;
      const style = getComputedStyle(element);
      if (style.textAlign === "center" || /flex|grid/.test(style.display) && isCenteredInside(element)) continue;
      range.selectNodeContents(element);
      const text = range.getBoundingClientRect();
      if (hasNumberBefore(element)) continue;
      const before = element.previousElementSibling?.getBoundingClientRect();
      if (before && before.width > 1 && before.bottom > text.top + 2 && before.top < text.bottom - 2) continue;
      const distance = (surface) => {
        const box2 = surface.getBoundingClientRect();
        return Math.max(box2.top - text.bottom, text.top - box2.bottom, 0);
      };
      const box = surfaces.reduce((best, surface) => distance(surface) < distance(best) ? surface : best).getBoundingClientRect();
      const offset = style.direction === "rtl" ? box.right - text.right : text.left - box.left;
      const isCentered = Math.abs(text.left + text.right - box.left - box.right) < 12;
      if (!isCentered && Math.abs(offset) > 3 && Math.abs(offset) <= 32) {
        add("warning", "A38", element, `Starts ${Math.round(Math.abs(offset))}px beside the card next to it, both should start on one line`);
      }
    }
  }
  function checkLonelyButtons({ visible, add }) {
    for (const parent of visible) {
      const items = [...parent.children].filter(isVisible);
      if (items.length < 3 || !items.every((item) => item.matches("button, a, [role='button']"))) continue;
      const counts = [];
      let end = -Infinity;
      for (const { top, bottom } of items.map((item) => item.getBoundingClientRect()).sort((a, b) => a.top - b.top)) {
        if ((top + bottom) / 2 > end) counts.push(0);
        counts[counts.length - 1]++;
        end = Math.max(end, bottom);
      }
      if (counts.length > 1 && counts[0] > 1 && counts.at(-1) === 1) add("error", "A31", parent, "One button is left alone on the last line");
    }
  }
  function checkRowOfControls({ visible, add }) {
    const isField = (element) => element.matches("input:not([type=checkbox], [type=radio], [type=range], [type=file], [type=hidden]), select, .select-trigger");
    const isButton = (element) => element.matches("button, .button, [role='button']") && !isField(element);
    const hasShape = (element) => {
      const { borderTopWidth, borderTopColor, backgroundColor } = getComputedStyle(element);
      return parseFloat(borderTopWidth) > 0 && toRgba(borderTopColor)[3] > 0.02 || toRgba(backgroundColor)[3] > 0.02;
    };
    const corner = (element, box) => Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, box.height / 2);
    for (const field of visible.filter((element) => isField(element) && hasShape(element))) {
      const holder = field.parentElement?.matches("label") ? field.parentElement : field;
      for (const other of [holder.previousElementSibling, holder.nextElementSibling]) {
        if (!other || !isVisible(other) || !isButton(other) || !hasShape(other)) continue;
        const [a, b] = [field.getBoundingClientRect(), other.getBoundingClientRect()];
        const isBeside = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 10 && (b.left >= a.right - 2 || b.right <= a.left + 2);
        if (!isBeside) continue;
        const problems = [
          Math.abs(a.height - b.height) > 2 && "height",
          Math.abs(corner(field, a) - corner(other, b)) > 4 && "corners"
        ].filter(Boolean);
        if (problems.length)
          add(
            "warning",
            "A42",
            other,
            `A button beside a field has different ${problems.join(" and ")}, controls in one row look like one family`
          );
      }
    }
  }

  // src/checker/page/rules/lines.ts
  var NEAR = { from: 3, to: 16 };
  var WIDE = 0.6;
  var mostCommon = (values) => {
    const count = (value) => values.filter((other) => Math.abs(other - value) < NEAR.from).length;
    return values.reduce((best, value) => count(value) > count(best) ? value : best);
  };
  function checkPageLines({ visible, add }) {
    if (visible.some((element) => element.matches("[role='log']"))) return;
    const isLoose = (element) => {
      if (element.closest("dialog, [popover], [role='dialog'], [aria-hidden='true']")) return true;
      for (let node = element.parentElement; node && node !== document.body; node = node.parentElement)
        if (/auto|scroll/.test(getComputedStyle(node).overflowX) && node.scrollWidth > node.clientWidth + 1) return true;
      return false;
    };
    const wide = visible.filter((element) => {
      const { left: left2, right: right2, width } = element.getBoundingClientRect();
      return width >= innerWidth * WIDE && left2 > 4 && right2 < document.documentElement.clientWidth - 4 && !isLoose(element);
    });
    const parts = wide.filter((element) => !wide.some((other) => other !== element && other.contains(element)));
    const corners = visible.filter((element) => {
      const { top, left: left2, right: right2 } = element.getBoundingClientRect();
      const isAtSide = left2 < innerWidth * 0.2 || right2 > innerWidth * 0.8;
      return element.matches("button, a") && getComputedStyle(element).position === "fixed" && top < 100 && isAtSide && !isLoose(element);
    });
    if (!parts.length || parts.length + corners.length < 2) return;
    const boxes = parts.map((part) => part.getBoundingClientRect());
    const left = mostCommon(boxes.map((box) => box.left));
    const right = mostCommon(boxes.map((box) => box.right));
    for (const element of [...parts, ...corners]) {
      const box = element.getBoundingClientRect();
      const isCorner = corners.includes(element);
      const isStart = box.left < innerWidth / 2;
      const offsets = isCorner ? [isStart ? box.left - left : box.right - right] : [box.left - left, box.right - right];
      const off = offsets.map(Math.abs).find((offset) => offset >= NEAR.from && offset <= NEAR.to);
      if (off) add("warning", "A66", element, `It stands ${Math.round(off)}px off the line of the parts around it`);
    }
  }

  // src/checker/page/rules/popups.ts
  function checkSheets({ isPhone, visible, add }) {
    if (!isPhone) return;
    for (const dialog of visible.filter((element) => element.matches(POPUP))) {
      if (dialog.querySelector("nav")) continue;
      const box = dialog.getBoundingClientRect();
      if (Math.abs(box.bottom - innerHeight) > 24) {
        add("error", "A3", dialog, "On a phone this popup should open from the bottom of the screen");
      }
    }
  }
  function checkNavigation({ isPhone, visible, add }) {
    if (!isPhone) return;
    const MAX_TABS = 5;
    for (const panel of visible.filter((element) => element.matches(`${POPUP}, [popover]:popover-open`))) {
      const nav = panel.querySelector("nav");
      if (!nav || !isVisible(nav)) continue;
      const places = nav.querySelectorAll("a, button").length;
      const others = [...panel.querySelectorAll("a, li")].filter((item) => !nav.contains(item)).length;
      if (panel.getBoundingClientRect().height < innerHeight * 0.9)
        add("warning", "A14", panel, "The menu opens as a small floating list, use a sidebar over the whole height or tabs at the bottom");
      else if (places > 1 && places <= MAX_TABS && others < 2)
        add("warning", "A14", panel, `Only ${places} places behind a menu button, show them as tabs at the bottom`);
    }
  }
  function checkSideMenu({ isPhone, visible, add }) {
    if (isPhone || isLanding()) return;
    const isColumn = (element) => {
      const { left, right, width, height } = element.getBoundingClientRect();
      return width >= 160 && width <= 360 && height >= innerHeight * 0.8 && (left <= 24 || right >= innerWidth - 24);
    };
    const columns = visible.filter(
      (element) => isColumn(element) && !element.closest(POPUP) && (element.localName === "nav" || element.querySelector("nav") !== null)
    );
    const menu = columns.find((element) => !columns.some((other) => other !== element && other.contains(element)));
    if (!menu) return;
    const panes = [menu, ...menu.querySelectorAll("*")].filter(isColumn);
    const isGlued = ({ left, right, top }) => top < 4 && (left < 4 || right > innerWidth - 4);
    const isGlass = (element) => getComputedStyle(element).backdropFilter.includes("blur") || matchMedia("(prefers-reduced-transparency: reduce)").matches;
    if (!panes.some((pane) => !isGlued(pane.getBoundingClientRect()) && isGlass(pane)))
      add("warning", "A75", menu, "The main menu is a flat column at the edge, let it float as a pane of glass");
  }
  function checkStackedPopups({ isPhone, visible, add }) {
    const isSheet = (element) => isPhone && element.matches("[popover]:popover-open") && element.getBoundingClientRect().width > innerWidth * 0.9;
    const popups = visible.filter((element) => element.matches(POPUP) || isSheet(element));
    const overlap = (first, second) => {
      const [a, b] = [first.getBoundingClientRect(), second.getBoundingClientRect()];
      const isSameBox = first.contains(second) && Math.abs(a.width - b.width) < 40 && Math.abs(a.height - b.height) < 40;
      return !isSameBox && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    };
    const covering = popups.find((popup, index) => popups.slice(0, index).some((earlier) => overlap(earlier, popup)));
    if (covering) add("error", "A33", covering, "Two popups are open on top of each other, show one at a time");
  }
  function checkCloseButtons({ isPhone, visible, add }) {
    for (const dialog of visible.filter((element) => element.matches(POPUP))) {
      const title = [...dialog.querySelectorAll("h1, h2, h3, h4, h5, h6, [role='heading']")].find(isVisible);
      const close = [...dialog.querySelectorAll("button, [role='button']")].find((button) => {
        const name = `${button.getAttribute("aria-label") ?? ""} ${button.title} ${button.textContent}`.trim();
        return isVisible(button) && /^(close|dismiss|סגירה|סגור|[x×✕✖])(?![a-zא-ת])/i.test(name);
      });
      if (!close) continue;
      const isSmall = dialog.getBoundingClientRect().height < innerHeight * 0.6 && !dialog.querySelector("input, textarea, select, [role='combobox']");
      const isIcon = !/\p{L}{2}/u.test(close.innerText);
      if (isPhone && isSmall && isIcon)
        add("warning", "A13", dialog, "A small popup needs no X, pressing outside or its own button closes it");
      const closeBox = close.getBoundingClientRect();
      const dialogBox = dialog.getBoundingClientRect();
      const isSidePanel = !isPhone && dialogBox.right > innerWidth - 24 && dialogBox.width < innerWidth * 0.9 && dialogBox.height > innerHeight * 0.8;
      if (!isSidePanel && closeBox.left + closeBox.width / 2 > dialogBox.left + dialogBox.width / 2) {
        add("warning", "A13", close, "The close button is on the right, it belongs on the left");
      }
      if (!title) continue;
      const range = document.createRange();
      range.selectNodeContents(title);
      const titleBox = range.getBoundingClientRect();
      const isShared = titleBox.top < closeBox.bottom - 1 && titleBox.bottom > closeBox.top + 1;
      const isCentered = Math.abs(titleBox.left + titleBox.width / 2 - (dialogBox.left + dialogBox.width / 2)) < 12;
      const isQuiet = parseFloat(getComputedStyle(title).fontSize) <= 20;
      if (isShared && !(isCentered && isQuiet)) {
        add("error", "A13", title, "A title beside the close button should be small and centered, or move to the next row");
      }
    }
  }
  function checkSettingsTitle({ isPhone, visible, add }) {
    if (!isPhone) return;
    const SETTINGS = /^(my )?(account|settings|profile|preferences|account settings|חשבון|החשבון שלי|הגדרות|פרופיל)$/i;
    const title = visible.find(
      (element) => element.matches("h1, h2") && SETTINGS.test(element.innerText.trim()) && parseFloat(getComputedStyle(element).fontSize) >= 26
    );
    if (title) add("warning", "A37", title, "Settings and account open as a sheet over the app, with a small title in the top row");
    const hasBar = visible.some(
      (element) => element.matches("button, a, [role='button']") && element.getBoundingClientRect().top < 80 && /menu|back|תפריט|חזרה/i.test(element.getAttribute("aria-label") ?? "")
    );
    const heading = visible.find(
      (element) => element.matches("h1") && element.innerText.trim().split(/\s+/).length <= 2 && parseFloat(getComputedStyle(element).fontSize) >= 26
    );
    if (hasBar && heading && heading !== title)
      add(
        "warning",
        "A37",
        heading,
        "The title of an app screen is small and centered in the top row, large headlines are for landing pages"
      );
  }
  function checkButtonSets({ visible, add }) {
    for (const parent of visible.filter((element) => element.closest("dialog, [role='dialog'], [role='alertdialog'], form"))) {
      const buttons = [...parent.children].filter(isVisible);
      if (buttons.length < 2 || !buttons.every(
        (child) => child.matches("button:not([aria-pressed]), [role='button']:not([aria-pressed])") && child.textContent.trim()
      ))
        continue;
      const all = buttons.map((button) => button.getBoundingClientRect());
      const [first, ...others] = all;
      const isOver = others.length > 1 && first.bottom <= others[0].top && others.every(({ top }) => top === others[0].top);
      const boxes = isOver ? others : all;
      const differs = (side) => Math.max(...boxes.map((box) => box[side])) - Math.min(...boxes.map((box) => box[side])) > 1;
      if (differs("height") || differs("width")) add("warning", "A15", parent, "Buttons in this panel have different sizes");
    }
  }

  // src/checker/page/rules/speed.ts
  var LAYOUT = /^(all|width|height|(min|max)-(width|height)|top|right|bottom|left|inset.*|margin.*|padding.*|font-size|grid-template.*)$/;
  function checkSlowMotion({ visible, add }) {
    for (const element of visible) {
      const { transitionProperty, transitionDuration } = getComputedStyle(element);
      const durations = transitionDuration.split(", ").map(parseFloat);
      const slow = transitionProperty.split(", ").filter((name, i) => LAYOUT.test(name) && durations[i % durations.length] > 0);
      if (slow.length) add("warning", "A47", element, `Animates ${slow.join(", ")}, use transform or opacity so it stays smooth`);
    }
  }
  function checkGlassCount({ visible, add }) {
    const MAX_GLASS = 6;
    const onScreen = visible.filter((element) => {
      const { top, bottom } = element.getBoundingClientRect();
      return getComputedStyle(element).backdropFilter !== "none" && bottom > 0 && top < innerHeight;
    });
    if (onScreen.length > MAX_GLASS) {
      add(
        "warning",
        "A47",
        document.body,
        `${onScreen.length} glass surfaces at once, each one is drawn again while scrolling. Use at most ${MAX_GLASS}`
      );
    }
  }

  // src/checker/page/rules/style.ts
  var isBrandTile = (element) => {
    const { width, height } = element.getBoundingClientRect();
    return Math.max(width, height) <= 80 && !element.textContent?.trim() && element.querySelector("img") !== null;
  };
  function checkStyles({ visible, add }) {
    const neon = /* @__PURE__ */ new Map();
    for (const element of visible) {
      const style = getComputedStyle(element);
      const layers = [style, getComputedStyle(element, "::before"), getComputedStyle(element, "::after")];
      if (layers.some((layer, i) => (i === 0 || layer.content !== "none") && isGradient(layer.backgroundImage))) {
        add("error", "A11", element, "Gradient background");
      }
      const colors = [style.backgroundColor];
      if (ownText(element) || element.localName === "svg") colors.push(style.color);
      if (parseFloat(style.borderTopWidth) > 0) colors.push(style.borderTopColor);
      const bright = isBrandTile(element) ? void 0 : colors.find(isNeon);
      if (bright) neon.set(bright, [...neon.get(bright) ?? [], element]);
      if (element.localName === "select" && style.appearance !== "base-select") {
        add("warning", "A1", element, "Native select: the browser draws its open menu, so it does not match the design");
      }
      if (/^h[1-6]$/.test(element.localName) && Number(style.fontWeight) > 700) {
        add("warning", "C21", element, `Heading weight is ${style.fontWeight}`);
      }
      const animations = element.getAnimations().filter((animation) => animation.effect?.getTiming().iterations === Infinity);
      if (animations.length && !isDecorative(element)) add("warning", "C33", element, "Animation that never stops");
    }
    for (const [color, places] of neon)
      add("error", "A21", places[0], `Neon color ${color}${places.length > 1 ? `, here and in ${places.length - 1} more places` : ""}`);
  }
  function checkSideStripes({ visible, add }) {
    const MIN_STRIPE = 3;
    for (const element of visible) {
      if (element.closest("blockquote, pre, code, [aria-current], [aria-selected='true']")) continue;
      const style = getComputedStyle(element);
      const [left, right, top] = [style.borderLeftWidth, style.borderRightWidth, style.borderTopWidth].map((width) => parseFloat(width));
      const isStripe = Math.max(left, right) >= MIN_STRIPE && Math.min(left, right) < MIN_STRIPE && top < MIN_STRIPE;
      const channels = (left > right ? style.borderLeftColor : style.borderRightColor).match(/[\d.]+/g)?.map(Number) ?? [];
      const isColored = channels[3] !== 0 && Math.max(...channels.slice(0, 3)) - Math.min(...channels.slice(0, 3)) > 30;
      if (isStripe && isColored && element.getBoundingClientRect().height > 24) add("error", "C41", element, "Colored stripe on the side");
    }
  }

  // src/checker/page/rules/tables.ts
  function checkTables({ isPhone, visible, add }) {
    for (const table of visible.filter((element) => element.matches("table"))) {
      const box = table.getBoundingClientRect();
      if (isPhone && box.width > document.documentElement.clientWidth) {
        let frame = table.parentElement;
        while (frame && !["auto", "scroll"].includes(getComputedStyle(frame).overflowX)) frame = frame.parentElement;
        const first = [...(table.querySelector("tbody tr:has(> :nth-child(3))") ?? table.querySelector("tbody tr"))?.children ?? []].find(
          (cell) => cell.offsetWidth
        );
        if (!frame || frame === document.body)
          add("warning", "A41", table, "The table is wider than the phone, let it scroll inside its own frame");
        else if (first && getComputedStyle(first).position !== "sticky")
          add("warning", "A41", table, "The first column scrolls away on a phone, keep it in place");
      }
      const names = table.querySelector("thead th");
      const isStuck = names && [names, names.parentElement, names.closest("thead")].some((element) => element && getComputedStyle(element).position === "sticky");
      if (!isPhone && names && !isStuck && box.height > innerHeight)
        add("warning", "A41", table, "The column names scroll away, keep them in place");
    }
  }
  function checkNumberColumns({ visible, add }) {
    const isAmount = (cell) => /^[-+]?[$€£₪]?\s?\d[\d,]*(\.\d+)?\s?[$€£₪%]?$/.test(cell.innerText.trim()) && /[$€£₪%.,]/.test(cell.innerText);
    for (const table of visible.filter((element) => element.matches("table"))) {
      const cells = [...table.querySelectorAll("tbody td")].filter(isAmount);
      const isAtEnd = (cell) => {
        const { textAlign, direction } = getComputedStyle(cell);
        return textAlign === "end" || textAlign === (direction === "rtl" ? "left" : "right");
      };
      const wrong = cells.find((cell) => !isAtEnd(cell));
      if (wrong) add("warning", "C66", wrong, "Amounts in a table should line up at the end of the column");
    }
  }

  // src/checker/page/rules/text.ts
  function checkLastLines({ visible, add }) {
    const MIN_WORDS = 4;
    const MAX_LINES = 4;
    const SHORT_END = 0.4;
    for (const element of visible) {
      if (!element.matches("h1, h2, h3, h4, h5, h6, p") && !(ownText(element) && getComputedStyle(element).display === "block")) continue;
      if (isDecorative(element)) continue;
      const words2 = wordBoxes(element);
      if (words2.length < MIN_WORDS || lineCount(element) > MAX_LINES) continue;
      const [previous, last] = words2.slice(-2);
      if ((last.top + last.bottom) / 2 > previous.bottom) {
        const isSmallest = innerWidth < 350 && !element.matches("h1, h2, h3, h4, h5, h6");
        add(isSmallest ? "warning" : "error", "A19", element, "The last line is a single word");
        continue;
      }
      const isOnLastLine = ({ bottom }) => bottom > (last.top + last.bottom) / 2;
      const widthOf = (boxes) => Math.max(...boxes.map(({ right }) => right)) - Math.min(...boxes.map(({ left }) => left));
      const ending = words2.filter(isOnLastLine);
      if (ending.length < words2.length && widthOf(ending) < widthOf(words2) * SHORT_END)
        add("warning", "A19", element, "The last line has only a few short words, use fewer words so it fits, or more so it fills the line");
    }
  }
  function checkText({ visible, add }) {
    for (const element of visible) {
      const text = ownText(element);
      if (!text || isDecorative(element)) continue;
      const style = getComputedStyle(element);
      const size = parseFloat(style.fontSize);
      if (/\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/u.test(text)) add("error", "C17", element, "Emoji in the interface");
      const isUppercase = style.textTransform === "uppercase" || /\p{Lu}{2,}.*\s.*\p{Lu}{2,}/u.test(text) && !/\p{Ll}/u.test(text);
      if (isUppercase && parseFloat(style.letterSpacing) > size * 0.04) {
        add("error", "C3", element, "Uppercase label with wide letter spacing");
      }
      if (element.closest(":disabled, [aria-disabled='true']")) continue;
      const backdrop = backdropOf(element);
      if (!backdrop) continue;
      const ink = blend(toRgba(style.color), backdrop);
      const [light, dark] = [luminance(ink), luminance(backdrop)].sort((a, b) => b - a);
      const contrast = (light + 0.05) / (dark + 0.05);
      const isLarge = size >= 24 || size >= 18.66 && Number(style.fontWeight) >= 700;
      const needed = isLarge ? 3 : 4.5;
      if (contrast < needed) add("error", "C15", element, `Text contrast is ${contrast.toFixed(2)}, it needs ${needed}`);
    }
  }
  function checkDashes({ visible, add }) {
    const LONG_DASH = /[\u2013\u2014]/;
    if (LONG_DASH.test(document.title)) add("error", "A20", document.documentElement, "Long dash in the page title");
    for (const element of visible) {
      if (LONG_DASH.test(ownText(element)) || LONG_DASH.test(element.getAttribute("placeholder") ?? "")) {
        add("error", "A20", element, "Long dash in the text, use a period, a comma or a regular hyphen");
      }
    }
  }
  function checkHypeWords({ visible, add }) {
    const HYPE = /\b(supercharg\w*|seamless(ly)?|effortless(ly)?|unleash\w*|revolutioni[sz]\w*|game-changing|cutting-edge|next-generation|world-class|state-of-the-art|ai-powered)\b/i;
    for (const element of visible) {
      const word = ownText(element).match(HYPE)?.[0];
      if (word && !element.closest("blockquote, pre, code")) add("warning", "C8", element, `Hype word "${word}", say what the product does`);
    }
  }
  function checkHeadline({ isPhone, visible, add }) {
    if (!isPhone) return;
    for (const heading of visible.filter((element) => element.localName === "h1")) {
      const splitOnPurpose = [...heading.children].some((child) => child.localName === "br" || getComputedStyle(child).display === "block");
      const isTwoSentences = /[.!?] \S.*[.!?]?$/s.test(heading.innerText.trim());
      const lines = lineCount(heading);
      const most = isLanding() ? 3 : splitOnPurpose || isTwoSentences ? 2 : 1;
      if (lines > most) add("warning", "A30", heading, `The main heading takes ${lines} lines, use fewer words`);
    }
  }
  function checkOneLineLabels({ visible, add }) {
    const looksLikeButton = (link) => {
      const { display, borderTopWidth, backgroundColor } = getComputedStyle(link);
      return display !== "inline" && (parseFloat(borderTopWidth) > 0 || !/^(transparent|rgba\(.*, 0\))$/.test(backgroundColor));
    };
    const hasOwnText = (element) => [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && Boolean(node.textContent?.trim()));
    const isContent = (control, text) => {
      const range = document.createRange();
      const first = [...text.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
      if (first) range.selectNodeContents(first);
      const { bottom } = range.getClientRects()[0] ?? text.getBoundingClientRect();
      const hasSecondLine = [...control.querySelectorAll("*")].some(
        (element) => element !== text && ownText(element) && isVisible(element) && (getComputedStyle(element).display !== "inline" || element.previousElementSibling === text) && element.getBoundingClientRect().top >= bottom - 2
      );
      return hasSecondLine || /[?\u061f]$/.test(control.innerText.trim());
    };
    const isCut = (element) => getComputedStyle(element).overflowX !== "visible" && element.scrollWidth > element.clientWidth + 1;
    for (const control of visible) {
      const isLabel = control.matches("button, [role='button'], [role='tab'], label") || control.localName === "a" && looksLikeButton(control);
      if (!isLabel) continue;
      const text = [control, ...control.querySelectorAll("*")].find(
        (element) => !element.closest("select, svg") && hasOwnText(element) && isVisible(element)
      );
      if (!text) continue;
      const lines = lineCount(text);
      if (lines > 1 && isContent(control, text)) continue;
      if (lines > 1) add("error", "A32", control, `The text takes ${lines} lines, use fewer words or give it more room`);
      else if (!control.matches("[aria-haspopup], [role='combobox']") && (isCut(text) || isCut(control)))
        add("error", "A32", control, "The text is cut off, use fewer words or give it more room");
    }
  }
  function checkHiddenSections({ add }) {
    for (const element of document.body.querySelectorAll("*")) {
      const style = getComputedStyle(element);
      if (style.opacity !== "0" || !["static", "relative"].includes(style.position)) continue;
      if (element.closest("dialog, [popover], [aria-hidden='true'], svg, label")) continue;
      const isSection = element.getBoundingClientRect().height > 60 && element.innerText?.trim();
      if (isSection) add("error", "C53", element, "Content is invisible until a script fades it in");
    }
  }

  // src/checker/page/rules/type.ts
  var HEADINGS = "h1, h2, h3, h4, h5, h6";
  var LARGE = 24;
  var sizeOf = (element) => parseFloat(getComputedStyle(element).fontSize);
  var levelOf = (heading) => Number(heading.localName[1]);
  var textIn = (visible) => visible.filter(
    (element) => ownText(element) && sizeOf(element) > 0 && !isDecorative(element) && !element.closest("svg, pre, code, kbd, samp")
  );
  function checkFontFamilies({ visible, add }) {
    const MAX_FAMILIES = 2;
    const MONO = /mono|courier|consolas|menlo/i;
    const HEBREW = /\p{Script=Hebrew}/u;
    const families = /* @__PURE__ */ new Set();
    for (const element of textIn(visible)) {
      const family = getComputedStyle(element).fontFamily.split(",")[0].replace(/["']/g, "").trim();
      if (!MONO.test(family) && !HEBREW.test(ownText(element))) families.add(family);
    }
    if (families.size > MAX_FAMILIES) {
      add("warning", "A9", document.body, `${families.size} font families on one page: ${[...families].join(", ")}`);
    }
  }
  function checkTextSizes({ visible, add }) {
    const MIN_SIZE = 12;
    const MAX_SIZES = isLanding() ? 8 : 6;
    const sizes = /* @__PURE__ */ new Set();
    const popup = visible.findLast((element) => element.matches("dialog:modal, [aria-modal='true']"));
    for (const element of textIn(visible).filter((item) => !popup || popup.contains(item))) {
      const size = sizeOf(element);
      sizes.add(Math.round(size));
      if (size < MIN_SIZE) add("error", "A43", element, `Text of ${Number(size.toFixed(1))}px is too small, use at least ${MIN_SIZE}px`);
    }
    if (sizes.size > MAX_SIZES) {
      const list = [...sizes].sort((a, b) => a - b).join(", ");
      add("warning", "A43", document.body, `${sizes.size} text sizes on one page (${list}), use at most ${MAX_SIZES}`);
    }
  }
  function checkHeadingOrder({ visible, add }) {
    const MAX_SCREEN_TITLE = 18;
    const layerOf = (element) => element.closest("dialog, [role='dialog'], [role='alertdialog'], [popover]");
    const previousIn = /* @__PURE__ */ new Map();
    for (const heading of visible.filter((element) => element.matches(HEADINGS))) {
      const previous = previousIn.get(layerOf(heading));
      previousIn.set(layerOf(heading), heading);
      if (!previous || levelOf(heading) <= levelOf(previous)) continue;
      if (levelOf(heading) > levelOf(previous) + 1) {
        add("warning", "A43", heading, `The heading jumps from ${previous.localName} to ${heading.localName}`);
      }
      const isScreenTitle = previous.localName === "h1" && sizeOf(previous) <= MAX_SCREEN_TITLE;
      if (!isScreenTitle && sizeOf(heading) > sizeOf(previous)) {
        add("error", "A43", heading, `This heading is larger than the one above it in rank, ${describe(previous)}`);
      }
    }
  }
  function checkLineHeight({ visible, add }) {
    const MIN_FOR_READING = 1.35;
    const MAX_FOR_LARGE = 1.35;
    for (const element of textIn(visible)) {
      const size = sizeOf(element);
      const lineHeight = parseFloat(getComputedStyle(element).lineHeight) / size;
      const isLarge = size >= LARGE;
      if (!(isLarge ? lineHeight > MAX_FOR_LARGE : lineHeight < MIN_FOR_READING)) continue;
      if (lineCount(element) < (isLarge ? 2 : 3)) continue;
      const advice = isLarge ? "too loose for large text, use 1.05 to 1.25" : "too tight to read, use about 1.5";
      add("warning", "A43", element, `Line height ${lineHeight.toFixed(2)} is ${advice}`);
    }
  }
  function checkLineLength({ isPhone, visible, add }) {
    const MAX_CHARACTERS = 85;
    if (isPhone) return;
    for (const paragraph of visible.filter(
      (element) => element.localName === "p" && !isDecorative(element) && !element.closest("[role='log']")
    )) {
      const lines = lineCount(paragraph);
      const perLine = Math.round(paragraph.innerText.trim().length / lines);
      if (lines > 1 && perLine > MAX_CHARACTERS) add("warning", "D15", paragraph, `About ${perLine} characters in a line, keep it under 75`);
    }
  }
  function checkHeadingSpace({ visible, add }) {
    const seen = new Set(visible);
    for (const heading of visible.filter((element) => element.matches(HEADINGS))) {
      const [before, after] = [heading.previousElementSibling, heading.nextElementSibling];
      if (!before || !after || !seen.has(before) || !seen.has(after) || before.matches(HEADINGS)) continue;
      const box = heading.getBoundingClientRect();
      const above = box.top - before.getBoundingClientRect().bottom;
      const below = after.getBoundingClientRect().top - box.bottom;
      if (above < 0 || below < 0) continue;
      const isSmallLabel = sizeOf(before) < sizeOf(heading) && lineCount(before) === 1 && above < 16;
      if (above <= below && below > 0 && !isSmallLabel) {
        add(
          "warning",
          "A44",
          heading,
          `${Math.round(above)}px above and ${Math.round(below)}px below, a heading sits closer to its own text`
        );
      }
    }
  }
  function checkLandingScale({ isPhone, visible, add }) {
    const LEAST = isPhone ? { headline: 32, section: 24 } : { headline: 52, section: 32 };
    if (!isLanding() || !isPhone && innerWidth < 1200) return;
    const headline = visible.find((element) => element.localName === "h1");
    const sections = visible.filter((element) => element.localName === "h2" && !element.closest("dialog, article, li"));
    if (headline && sizeOf(headline) < LEAST.headline)
      add("warning", "A76", headline, `The headline of a landing page is ${sizeOf(headline)}px, use at least ${LEAST.headline}`);
    const largest = Math.max(...sections.map(sizeOf));
    if (sections.length && largest < LEAST.section)
      add("warning", "A76", sections[0], `The titles of the sections are ${largest}px, use at least ${LEAST.section}`);
  }

  // src/checker/page/index.ts
  var CHECKS = [
    checkOverflow,
    checkCutText,
    checkCards,
    checkCardHeights,
    checkPlainControls,
    checkDropdownArrows,
    checkFieldStart,
    checkGluedIcons,
    checkRowEnds,
    checkPlanFeatures,
    checkLastLines,
    checkMenuIcons,
    checkHints,
    checkSheets,
    checkNavigation,
    checkSideMenu,
    checkStackedPopups,
    checkCloseButtons,
    checkSettingsTitle,
    checkButtonSets,
    checkInputs,
    checkTypedChoices,
    checkConnectedFields,
    checkDropdownWidth,
    checkLongLists,
    checkRepeatedTitles,
    checkChatWidth,
    checkChatLines,
    checkBoxControls,
    checkPageLines,
    checkLogo,
    checkStyles,
    checkText,
    checkDashes,
    checkTwinActions,
    checkProviderLogos,
    checkLinkPreview,
    checkMotion,
    checkAccess,
    checkRows,
    checkStartLine,
    checkIcons,
    checkListIcons,
    checkHeadline,
    checkLonelyButtons,
    checkOneLineLabels,
    checkDragOnPhone,
    checkButtonWidth,
    checkButtonAir,
    checkDeleteButtons,
    checkPeriodButton,
    checkPeriodList,
    checkRowOfControls,
    checkTables,
    checkFileButtons,
    checkDateFields,
    checkSideStripes,
    checkButtonArrows,
    checkHypeWords,
    checkHiddenSections,
    checkNumberColumns,
    checkTapTargets,
    checkSlowMotion,
    checkGlassCount,
    checkFontFamilies,
    checkTextSizes,
    checkHeadingOrder,
    checkLineHeight,
    checkLineLength,
    checkHeadingSpace,
    checkLandingScale,
    checkHeaderAction,
    checkClosedPopups,
    checkCoveredControls
  ];
  function inspectPage({ isPhone }) {
    const findings = [];
    const page = {
      isPhone,
      visible: [...document.body.querySelectorAll("*")].filter(isVisible),
      add: (level, rule, element, message) => findings.push({ level, rule, where: describe(element), message })
    };
    for (const check of CHECKS) check(page);
    return findings;
  }
  return __toCommonJS(index_exports);
})();
