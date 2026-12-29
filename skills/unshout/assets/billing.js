"use strict";
(() => {
  // src/billing/money.ts
  var TWO_DIGITS = /* @__PURE__ */ new Set(["ISK", "UGX"]);
  function formatMoney(amount, currency, language = document.documentElement.lang || "en") {
    const code = currency.toUpperCase();
    const format = new Intl.NumberFormat(language, { style: "currency", currency: code, trailingZeroDisplay: "stripIfInteger" });
    const digits = TWO_DIGITS.has(code) ? 2 : format.resolvedOptions().maximumFractionDigits ?? 2;
    return format.format(amount / 10 ** digits);
  }
  var formatDay = (iso, language = document.documentElement.lang || "en") => new Date(iso).toLocaleDateString(language, { day: "numeric", month: "short", year: "numeric" });

  // src/data/make.ts
  var SVG = "http://www.w3.org/2000/svg";
  function make(name, props = {}, ...children) {
    const element = document.createElement(name);
    for (const [key, value] of Object.entries(props)) {
      if (key in element && key !== "role") Object.assign(element, { [key]: value });
      else element.setAttribute(key, String(value));
    }
    element.append(...children);
    return element;
  }
  function draw(name, props = {}, ...children) {
    const element = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(props)) element.setAttribute(key, String(value));
    element.append(...children);
    return element;
  }

  // src/shared/haptic.ts
  var PATTERNS = {
    tick: [10],
    // a value moved one step: a switch, a tab under the finger, a stepper
    press: [18],
    // something was caught: a long press, a sheet that will close when it is let go
    success: [12, 70, 20],
    // paid, saved, sent
    error: [24, 60, 24, 60, 24]
    // declined, not saved
  };
  function haptic(kind) {
    const isOff = document.documentElement.dataset.haptics === "off";
    if (isOff || !matchMedia("(pointer: coarse)").matches || !navigator.userActivation?.hasBeenActive) return;
    navigator.vibrate?.(PATTERNS[kind]);
  }

  // src/shared/icons.ts
  var PATHS = {
    base: "M128,26C75.29,26,34,49.72,34,80v96c0,30.28,41.29,54,94,54s94-23.72,94-54V80C222,49.72,180.71,26,128,26Zm0,12c44.45,0,82,19.23,82,42s-37.55,42-82,42S46,102.77,46,80,83.55,38,128,38Zm82,138c0,22.77-37.55,42-82,42s-82-19.23-82-42V154.79C62,171.16,92.37,182,128,182s66-10.84,82-27.21Zm0-48c0,22.77-37.55,42-82,42s-82-19.23-82-42V106.79C62,123.16,92.37,134,128,134s66-10.84,82-27.21Z",
    table: "M224,50H32a6,6,0,0,0-6,6V192a14,14,0,0,0,14,14H216a14,14,0,0,0,14-14V56A6,6,0,0,0,224,50ZM38,110H82v36H38Zm56,0H218v36H94ZM218,62V98H38V62ZM38,192V158H82v36H40A2,2,0,0,1,38,192Zm178,2H94V158H218v34A2,2,0,0,1,216,194Z",
    view: "M245.48,125.57c-.34-.78-8.66-19.23-27.24-37.81C201,70.54,171.38,50,128,50S55,70.54,37.76,87.76c-18.58,18.58-26.9,37-27.24,37.81a6,6,0,0,0,0,4.88c.34.77,8.66,19.22,27.24,37.8C55,185.47,84.62,206,128,206s73-20.53,90.24-37.75c18.58-18.58,26.9-37,27.24-37.8A6,6,0,0,0,245.48,125.57ZM128,194c-31.38,0-58.78-11.42-81.45-33.93A134.77,134.77,0,0,1,22.69,128,134.56,134.56,0,0,1,46.55,95.94C69.22,73.42,96.62,62,128,62s58.78,11.42,81.45,33.94A134.56,134.56,0,0,1,233.31,128C226.94,140.21,195,194,128,194Zm0-112a46,46,0,1,0,46,46A46.06,46.06,0,0,0,128,82Zm0,80a34,34,0,1,1,34-34A34,34,0,0,1,128,162Z",
    card: "M224,50H32A14,14,0,0,0,18,64V192a14,14,0,0,0,14,14H224a14,14,0,0,0,14-14V64A14,14,0,0,0,224,50ZM32,62H224a2,2,0,0,1,2,2V90H30V64A2,2,0,0,1,32,62ZM224,194H32a2,2,0,0,1-2-2V102H226v90A2,2,0,0,1,224,194Zm-18-26a6,6,0,0,1-6,6H168a6,6,0,0,1,0-12h32A6,6,0,0,1,206,168Zm-64,0a6,6,0,0,1-6,6H120a6,6,0,0,1,0-12h16A6,6,0,0,1,142,168Z",
    bill: "M182,104a6,6,0,0,1-6,6H80a6,6,0,0,1,0-12h96A6,6,0,0,1,182,104Zm-6,26H80a6,6,0,0,0,0,12h96a6,6,0,0,0,0-12Zm54-74V208a6,6,0,0,1-2.85,5.1,5.93,5.93,0,0,1-3.15.9,6,6,0,0,1-2.68-.63L192,198.71l-29.32,14.66a6,6,0,0,1-5.36,0L128,198.71,98.68,213.37a6,6,0,0,1-5.36,0L64,198.71,34.68,213.37A6,6,0,0,1,26,208V56A14,14,0,0,1,40,42H216A14,14,0,0,1,230,56Zm-12,0a2,2,0,0,0-2-2H40a2,2,0,0,0-2,2V198.29l23.32-11.66a6,6,0,0,1,5.36,0L96,201.29l29.32-14.66a6,6,0,0,1,5.36,0L160,201.29l29.32-14.66a6,6,0,0,1,5.36,0L218,198.29Z",
    plan: "M237.28,97.87A14.18,14.18,0,0,0,224.76,88l-60.25-4.87-23.22-56.2a14.37,14.37,0,0,0-26.58,0L91.49,83.11,31.24,88a14.18,14.18,0,0,0-12.52,9.89A14.43,14.43,0,0,0,23,113.32L69,152.93l-14,59.25a14.4,14.4,0,0,0,5.59,15,14.1,14.1,0,0,0,15.91.6L128,196.12l51.58,31.71a14.1,14.1,0,0,0,15.91-.6,14.4,14.4,0,0,0,5.59-15l-14-59.25L233,113.32A14.43,14.43,0,0,0,237.28,97.87Zm-12.14,6.37-48.69,42a6,6,0,0,0-1.92,5.92l14.88,62.79a2.35,2.35,0,0,1-.95,2.57,2.24,2.24,0,0,1-2.6.1L131.14,184a6,6,0,0,0-6.28,0L70.14,217.61a2.24,2.24,0,0,1-2.6-.1,2.35,2.35,0,0,1-1-2.57l14.88-62.79a6,6,0,0,0-1.92-5.92l-48.69-42a2.37,2.37,0,0,1-.73-2.65,2.28,2.28,0,0,1,2.07-1.65l63.92-5.16a6,6,0,0,0,5.06-3.69l24.63-59.6a2.35,2.35,0,0,1,4.38,0l24.63,59.6a6,6,0,0,0,5.06,3.69l63.92,5.16a2.28,2.28,0,0,1,2.07,1.65A2.37,2.37,0,0,1,225.14,104.24Z",
    plus: "M222,128a6,6,0,0,1-6,6H134v82a6,6,0,0,1-12,0V134H40a6,6,0,0,1,0-12h82V40a6,6,0,0,1,12,0v82h82A6,6,0,0,1,222,128Z",
    minus: "M222,128a6,6,0,0,1-6,6H40a6,6,0,0,1,0-12H216A6,6,0,0,1,222,128Z",
    search: "M228.24,219.76l-51.38-51.38a86.15,86.15,0,1,0-8.48,8.48l51.38,51.38a6,6,0,0,0,8.48-8.48ZM38,112a74,74,0,1,1,74,74A74.09,74.09,0,0,1,38,112Z",
    check: "M228.24,76.24l-128,128a6,6,0,0,1-8.48,0l-56-56a6,6,0,0,1,8.48-8.48L96,191.51,219.76,67.76a6,6,0,0,1,8.48,8.48Z",
    next: "M180.24,132.24l-80,80a6,6,0,0,1-8.48-8.48L167.51,128,91.76,52.24a6,6,0,0,1,8.48-8.48l80,80A6,6,0,0,1,180.24,132.24Z",
    back: "M164.24,203.76a6,6,0,1,1-8.48,8.48l-80-80a6,6,0,0,1,0-8.48l80-80a6,6,0,0,1,8.48,8.48L88.49,128Z",
    down: "M212.24,100.24l-80,80a6,6,0,0,1-8.48,0l-80-80a6,6,0,0,1,8.48-8.48L128,167.51l75.76-75.75a6,6,0,0,1,8.48,8.48Z",
    close: "M204.24,195.76a6,6,0,1,1-8.48,8.48L128,136.49,60.24,204.24a6,6,0,0,1-8.48-8.48L119.51,128,51.76,60.24a6,6,0,0,1,8.48-8.48L128,119.51l67.76-67.75a6,6,0,0,1,8.48,8.48L136.49,128Z",
    bag: "M234.47,70.73A14.09,14.09,0,0,0,223.92,66H174V64a46,46,0,0,0-92,0v2H32.08a14,14,0,0,0-14,15.64l14.25,120a14.06,14.06,0,0,0,14,12.36H209.67a14.06,14.06,0,0,0,14-12.36l14.25-120A14,14,0,0,0,234.47,70.73ZM94,64a34,34,0,0,1,68,0v2H94ZM211.73,200.23a2,2,0,0,1-2.06,1.77H46.33a2,2,0,0,1-2.06-1.77L30,80.23a1.92,1.92,0,0,1,.49-1.53,2.07,2.07,0,0,1,1.58-.7H223.92a2.07,2.07,0,0,1,1.58.7,1.92,1.92,0,0,1,.49,1.53Z",
    trash: "M216,50H174V40a22,22,0,0,0-22-22H104A22,22,0,0,0,82,40V50H40a6,6,0,0,0,0,12H50V208a14,14,0,0,0,14,14H192a14,14,0,0,0,14-14V62h10a6,6,0,0,0,0-12ZM94,40a10,10,0,0,1,10-10h48a10,10,0,0,1,10,10V50H94ZM194,208a2,2,0,0,1-2,2H64a2,2,0,0,1-2-2V62H194ZM110,104v64a6,6,0,0,1-12,0V104a6,6,0,0,1,12,0Zm48,0v64a6,6,0,0,1-12,0V104a6,6,0,0,1,12,0Z"
  };
  var isIcon = (name) => Object.hasOwn(PATHS, name);
  var drawIcon = (path, size = 24) => draw(
    "svg",
    { width: size, height: size, viewBox: "0 0 256 256", fill: "currentColor", "aria-hidden": "true" },
    draw("path", { d: path })
  );
  var icon = (name, size = 24) => drawIcon(PATHS[name], size);

  // src/billing/parts.ts
  var group = (title, ...children) => make("div", { className: "group" }, ...title ? [make("h3", { className: "group-title" }, title)] : [], ...children);
  var note = (text = "") => make("p", { className: "group-note" }, text);
  var rows = (...items) => make("ul", { className: "rows" }, ...items);
  var fact = (name, value) => make("li", {}, make("span", {}, name), make("span", { className: "quiet" }, value));
  function link(start, name, value, screen2, onPress) {
    const button2 = make(
      "button",
      { className: "row", type: "button", "data-go": screen2 },
      start,
      make("span", {}, name),
      ...value ? [make("span", { className: "quiet" }, value)] : [],
      ...value || screen2 !== "add-card" ? [icon("next", 18)] : []
    );
    if (onPress) button2.addEventListener("click", onPress);
    return make("li", { className: "row-link" }, button2);
  }
  function button(text, onPress, look = "") {
    const element = make("button", { className: `button ${look}`.trim(), type: "button" }, make("span", {}, text));
    element.addEventListener("click", () => onPress(element));
    return element;
  }
  function screen(name, title, back) {
    const content = make("div", { className: "screen-body" });
    const side = back ? make("button", { className: "icon-button", type: "button", "data-go": back.name, "aria-label": back.label }, icon(back.icon, 18)) : make(
      "button",
      { className: "icon-button", type: "button", "data-close": "", "aria-label": `Close ${title.toLowerCase()}` },
      icon("close")
    );
    const element = make(
      "section",
      { className: "screen", "data-screen": name, hidden: true },
      make("header", { className: "screen-top" }, side, make("h2", {}, title)),
      content
    );
    return { element, fill: (...children) => content.replaceChildren(...children) };
  }
  async function run(element, busyText, problem, task) {
    if (element.ariaBusy === "true") return;
    const label = element.querySelector("span") ?? element;
    const text = label.textContent;
    element.ariaBusy = "true";
    label.textContent = busyText;
    problem.textContent = "";
    try {
      await task();
      haptic("success");
    } catch (error) {
      haptic("error");
      problem.textContent = error instanceof Error ? error.message : "Something went wrong. Try again.";
    } finally {
      element.ariaBusy = null;
      label.textContent = text;
    }
  }
  var problemLine = () => make("p", { className: "group-note error", role: "alert" });

  // src/shared/dom.ts
  function need(root, selector) {
    const found = root.querySelector(selector);
    if (!found) throw new Error(`Missing in the markup: ${selector}`);
    return found;
  }
  var closest = (event, selector) => event.target instanceof Element ? event.target.closest(selector) : null;
  var isOutside = (event, panel) => !(event.target instanceof Node && panel.contains(event.target));
  var byKey = (event, actions) => actions[event.key];
  var indexOfFocused = (items) => items.findIndex((item) => item.matches(":focus"));

  // src/shared/list-search.ts
  var LONG = 8;
  var plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  function rank(label, wanted) {
    if (label.startsWith(wanted)) return 0;
    const parts = wanted.split(/\s+/);
    if (!parts.every((part) => label.includes(part))) return -1;
    const words = label.split(/[^\p{L}\p{N}]+/u);
    return parts.every((part) => words.some((word) => word.startsWith(part))) ? 1 : 2;
  }
  function createListSearch({ options, labelOf: labelOf2, choose, listProps = {}, name = "Search" }) {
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
      "aria-autocomplete": "list"
    });
    const box = make("label", { className: "list-search" }, icon("search", 20), input);
    const nothing = make("p", { className: "select-nothing quiet", role: "status" });
    const labels = new Map(options.map((option) => [option, plain(labelOf2(option))]));
    let marked = null;
    const mark = (option) => {
      marked?.removeAttribute("data-marked");
      marked = option;
      if (!option) return input.removeAttribute("aria-activedescendant");
      option.id ||= `${id}-${options.indexOf(option)}`;
      option.dataset.marked = "";
      input.setAttribute("aria-activedescendant", option.id);
      option.scrollIntoView({ block: "nearest" });
    };
    const shown = () => [...list.children].filter((option) => !option.hidden && option.ariaDisabled !== "true");
    const filter = () => {
      const wanted = plain(input.value);
      const ranks = new Map(options.map((option) => [option, wanted ? rank(labels.get(option) ?? "", wanted) : 0]));
      for (const option of options) option.hidden = ranks.get(option) === -1;
      list.append(...options.toSorted((a, b) => (ranks.get(a) ?? 0) - (ranks.get(b) ?? 0)));
      const [first] = shown();
      nothing.textContent = options.every(({ hidden }) => hidden) ? `Nothing found for "${input.value.trim()}"` : "";
      list.scrollTop = 0;
      mark(wanted ? first ?? null : null);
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
        if (event.key !== "Tab" && event.key !== "Escape") event.stopPropagation();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
    });
    return {
      parts: [box, nothing, list],
      list,
      input,
      mark,
      // Shows everything again, or what was found before the list was drawn anew
      search(text = "") {
        input.value = text;
        filter();
      }
    };
  }

  // src/starter/place.ts
  var PHONE = matchMedia("(max-width: 767px)");
  var GAP = 8;
  var EDGE = 12;
  var RANGE_WIDTH = 340;
  function place(panel, trigger) {
    panel.style.cssText = "";
    if (PHONE.matches && !panel.hasAttribute("data-attached")) return;
    const box = (trigger.closest(".form-row") ?? trigger).getBoundingClientRect();
    const width = Math.max(panel.matches(".range-panel") ? RANGE_WIDTH : 0, box.width);
    panel.style.width = `${width}px`;
    const height = panel.offsetHeight;
    const fitsBelow = box.bottom + GAP + height + EDGE <= innerHeight;
    const top = fitsBelow ? box.bottom + GAP : Math.max(EDGE, box.top - GAP - height);
    panel.style.left = `${Math.min(Math.max(EDGE, box.left), innerWidth - width - EDGE)}px`;
    panel.style.top = `${top}px`;
  }
  function prepare(panel, trigger) {
    panel.toggleAttribute("data-attached", Boolean(trigger.closest("dialog")));
    if (!PHONE.matches || panel.hasAttribute("data-attached")) panel.style.visibility = "hidden";
  }
  function follow(panel, trigger) {
    const update = () => {
      if (panel.matches(":popover-open")) place(panel, trigger);
    };
    addEventListener("resize", update);
    addEventListener("scroll", (event) => isOutside(event, panel) && update(), true);
  }

  // src/starter/select.ts
  var labelOf = (option) => need(option, ".option-label").textContent.trim();
  function setUpSelect(root) {
    const trigger = need(root, ".select-trigger");
    const value = need(root, ".select-value");
    const field = root.querySelector("input[type=hidden]");
    const panel = need(root, ".select-panel");
    const options = [...panel.querySelectorAll(".option")];
    const enabled = options.filter((option) => option.getAttribute("aria-disabled") !== "true");
    panel.dataset.title = root.querySelector(".label")?.textContent.trim() ?? "";
    const shown = () => enabled.filter((option) => !option.hidden);
    let typed = "";
    let typedAt = 0;
    const choose = (option) => {
      if (!(option instanceof HTMLElement) || !enabled.includes(option)) return;
      for (const item of options) item.setAttribute("aria-selected", String(item === option));
      value.textContent = labelOf(option);
      if (field) {
        field.value = option.dataset.value ?? value.textContent;
        field.dispatchEvent(new Event("change", { bubbles: true }));
      }
      panel.hidePopover();
    };
    const search = options.length > LONG ? addSearch(panel, options, trigger, choose) : null;
    const move = (event) => {
      const items = shown();
      const now = indexOfFocused(items);
      const last = items.length - 1;
      const target = byKey(event, { ArrowDown: Math.min(now + 1, last), ArrowUp: Math.max(now - 1, 0), Home: 0, End: last });
      if (target !== void 0) {
        event.preventDefault();
        items[target]?.focus();
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        choose(document.activeElement);
      } else if (event.key === "Tab") {
        panel.hidePopover();
      } else if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
        typed = event.timeStamp - typedAt < 600 ? typed + event.key.toLowerCase() : event.key.toLowerCase();
        typedAt = event.timeStamp;
        enabled.find((option) => labelOf(option).toLowerCase().startsWith(typed))?.focus();
      }
    };
    const enter = () => {
      if (search) {
        search.search();
        panel.style.minHeight = "";
      }
      if (panel.contains(document.activeElement)) return;
      place(panel, trigger);
      if (search) panel.style.minHeight = `${panel.offsetHeight}px`;
      const chosen = enabled.find((option) => option.getAttribute("aria-selected") === "true");
      if (search && chosen) {
        search.mark(chosen);
        chosen.scrollIntoView({ block: "center" });
      }
      (search && !PHONE.matches ? search.input : chosen ?? enabled[0])?.focus({ preventScroll: true });
    };
    for (const option of options) option.tabIndex = -1;
    trigger.popoverTargetElement = panel;
    trigger.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      panel.showPopover();
      enter();
    });
    panel.addEventListener("beforetoggle", (event) => {
      trigger.setAttribute("aria-expanded", String(event.newState === "open"));
      if (event.newState === "open") prepare(panel, trigger);
    });
    panel.addEventListener("toggle", (event) => event.newState === "open" && enter());
    panel.addEventListener("keydown", move);
    panel.addEventListener("click", (event) => choose(closest(event, ".option")));
    follow(panel, trigger);
  }
  function addSearch(panel, options, trigger, choose) {
    const named = panel.getAttribute("aria-labelledby");
    const search = createListSearch({ options, labelOf, choose, listProps: named ? { "aria-labelledby": named } : {} });
    panel.setAttribute("role", "dialog");
    panel.dataset.long = "";
    trigger.setAttribute("aria-haspopup", "dialog");
    panel.replaceChildren(...search.parts);
    return search;
  }

  // src/billing/card-picker.ts
  var NEW = "new";
  var BRANDS = {
    visa: "Visa",
    mastercard: "Mastercard",
    amex: "American Express",
    discover: "Discover",
    diners: "Diners Club",
    jcb: "JCB",
    unionpay: "UnionPay"
  };
  var brandName = (brand) => BRANDS[brand] ?? "Card";
  var cardName = ({ brand, last4 }) => `${brandName(brand)} ${last4}`;
  var cardPicture = (brand, logos) => logos[brand] ? make("img", { className: "card-logo", src: logos[brand], alt: "", width: 34, height: 24 }) : icon("card");
  function cardPicker(cards, chosenId, logos, onChange) {
    const id = `card-${crypto.randomUUID()}`;
    const pictureOf = (value) => {
      const card = cards.find((one) => one.id === value);
      return card ? cardPicture(card.brand, logos) : icon("plus");
    };
    const nameOf = (value) => {
      const card = cards.find((one) => one.id === value);
      return card ? cardName(card) : "Add card";
    };
    const field = make("input", { type: "hidden", value: chosenId });
    const picture = make("span", { className: "option-icon", "aria-hidden": "true" }, pictureOf(chosenId));
    const option = (value) => make(
      "div",
      { className: "option", role: "option", "aria-selected": String(value === chosenId), "data-value": value },
      make("span", { className: "option-icon", "aria-hidden": "true" }, pictureOf(value)),
      make("span", { className: "option-label" }, nameOf(value))
    );
    const row = make(
      "div",
      { className: "form-row card-picker" },
      field,
      make(
        "button",
        {
          className: "select-trigger",
          type: "button",
          "aria-haspopup": "listbox",
          "aria-expanded": "false",
          "aria-labelledby": `${id}-title ${id}-value`
        },
        picture,
        make("span", { className: "select-value", id: `${id}-value` }, nameOf(chosenId)),
        icon("down", 18)
      ),
      make(
        "div",
        { className: "select-panel", popover: "auto", role: "listbox", "aria-labelledby": `${id}-title` },
        ...[...cards.map((card) => card.id), NEW].map(option)
      )
    );
    setUpSelect(row);
    field.addEventListener("change", () => {
      need(row, ".select-trigger .option-icon").replaceChildren(pictureOf(field.value));
      onChange(field.value === NEW ? null : field.value);
    });
    return make(
      "div",
      { className: "group" },
      make("h3", { className: "group-title", id: `${id}-title` }, "Pay with"),
      make("div", { className: "form-card" }, row)
    );
  }

  // src/billing/stripe-form.ts
  var SCRIPT = "https://js.stripe.com/endive/stripe.js";
  var loaded = /* @__PURE__ */ new Map();
  function loadStripe(publishableKey) {
    const known = loaded.get(publishableKey);
    if (known) return known;
    const loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT;
      script.onload = () => {
        const { Stripe } = window;
        if (Stripe) resolve(Stripe(publishableKey));
        else reject(new Error("The card form did not load. Try again."));
      };
      script.onerror = () => {
        script.remove();
        loaded.delete(publishableKey);
        reject(new Error("The card form did not load. Try again."));
      };
      document.head.append(script);
    });
    loaded.set(publishableKey, loading);
    return loading;
  }
  function readAppearance(root) {
    const canvas = document.createElement("canvas").getContext("2d");
    const color = (name) => {
      if (!canvas) return "";
      canvas.fillStyle = getComputedStyle(root).getPropertyValue(name).trim();
      return String(canvas.fillStyle);
    };
    const ring = `0 0 0 2px ${color("--text")}`;
    return {
      theme: "flat",
      labels: "floating",
      inputs: "condensed",
      // connected rows in one card, like the forms of the product
      variables: {
        colorPrimary: color("--accent"),
        colorBackground: color("--surface"),
        colorText: color("--text"),
        colorTextSecondary: color("--quiet"),
        colorTextPlaceholder: color("--quiet"),
        colorDanger: color("--danger"),
        fontFamily: getComputedStyle(root).fontFamily,
        fontSizeBase: "16px",
        borderRadius: "20px",
        gridRowSpacing: "16px",
        gridColumnSpacing: "12px"
      },
      rules: {
        ".Input": { border: "none", borderTop: `1px solid ${color("--line")}`, boxShadow: "none", padding: "10px 20px" },
        ".Input:focus": { border: `1px solid ${color("--text")}`, boxShadow: ring },
        ".Input--invalid": { border: `1px solid ${color("--danger")}`, boxShadow: "none" },
        ".Label": { color: color("--quiet") },
        ".Label--resting": { fontSize: "16px" },
        ".Label--floating": { fontSize: "13px" },
        ".Error": { fontSize: "14px" },
        ".Tab": { border: `1px solid ${color("--line")}`, boxShadow: "none" },
        ".TabIcon--selected": { fill: color("--text") },
        ".TabLabel--selected": { color: color("--text") },
        ".Tab--selected": {
          border: `1px solid ${color("--text")}`,
          boxShadow: "none",
          backgroundColor: color("--selected"),
          color: color("--text")
        }
      }
    };
  }
  var readFonts = () => [...document.querySelectorAll("link[rel='stylesheet'][href^='https://fonts.googleapis.com']")].map(({ href }) => ({
    cssSrc: href
  }));
  function onThemeChange(root, change) {
    const query = matchMedia("(prefers-color-scheme: dark)");
    const listener = () => change(readAppearance(root));
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }

  // src/billing/pay-fields.ts
  var PAY_FIELDS = { layout: "tabs", terms: { card: "never" }, wallets: { link: "never" } };
  function mountFields(host, fields, title = "") {
    const place2 = make("div", {});
    host.classList.add("pay-fields");
    host.append(title ? make("div", { className: "group" }, make("h3", { className: "group-title" }, title), place2) : place2);
    return new Promise((ready, failed) => {
      fields.on("ready", () => ready());
      fields.on("loaderror", ({ error }) => failed(new Error(error.message ?? "The card form did not load. Try again.")));
      fields.mount(place2);
    });
  }
  var stripeLook = (host) => ({ appearance: readAppearance(host), fonts: readFonts() });
  async function mountPayment(host, { cards, logos, title = "", create }) {
    let chosen = cards[0]?.id ?? null;
    if (chosen === null) {
      await mountFields(host, create(), title);
      return () => null;
    }
    const place2 = make("div", { hidden: true });
    const problem = make("p", { className: "group-note error", role: "alert" });
    const picker = cardPicker(cards, chosen, logos, (cardId) => {
      chosen = cardId;
      place2.hidden = cardId !== null;
      if (cardId || place2.childElementCount) return;
      mountFields(place2, create()).catch((error) => {
        problem.textContent = error.message;
      });
    });
    host.classList.add("pay-fields");
    host.append(make("div", { className: "pay-choice" }, picker, place2, problem));
    return () => chosen;
  }

  // src/starter/select-row.ts
  function choiceIcon(value) {
    if (isIcon(value)) return make("span", { className: "option-icon", "aria-hidden": "true" }, icon(value));
    const isPicture = /[/.]/.test(value);
    return make(
      "span",
      { className: `option-icon${isPicture ? "" : " option-code"}`, "aria-hidden": "true" },
      isPicture ? make("img", { src: value, alt: "", width: 24, height: 24 }) : value
    );
  }
  function selectRow({ id, label, choices, chosen, empty = "Choose", onChange }) {
    const now = choices.find(({ value: value2 }) => value2 === chosen);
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
          "aria-labelledby": `${id}-label ${id}-value`
        },
        value,
        icon("down", 18)
      ),
      make(
        "div",
        { className: "select-panel", popover: "auto", role: "listbox", "aria-labelledby": `${id}-label` },
        ...choices.map(
          (choice) => make(
            "div",
            { className: "option", role: "option", "aria-selected": String(choice === now), "data-value": choice.value },
            ...choice.icon ? [choiceIcon(choice.icon)] : [],
            make("span", { className: "option-label" }, choice.label)
          )
        )
      )
    );
    setUpSelect(row);
    field.addEventListener("change", () => {
      value.classList.remove("quiet");
      onChange(field.value);
    });
    return row;
  }

  // src/shop/regions.ts
  var REGIONS = {
    AU: "ACT Australian Capital Territory,NSW New South Wales,NT Northern Territory,QLD Queensland,SA South Australia,TAS Tasmania,VIC Victoria,WA Western Australia",
    CA: "AB Alberta,BC British Columbia,MB Manitoba,NB New Brunswick,NL Newfoundland and Labrador,NT Northwest Territories,NS Nova Scotia,NU Nunavut,ON Ontario,PE Prince Edward Island,QC Quebec,SK Saskatchewan,YT Yukon",
    US: "AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,PR Puerto Rico,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming"
  };
  function regionsOf(country) {
    const list = REGIONS[country];
    if (!list) return [];
    return list.split(",").map((line) => {
      const gap = line.indexOf(" ");
      return { value: line.slice(0, gap), label: line.slice(gap + 1), icon: line.slice(0, gap) };
    });
  }

  // src/shop/delivery.ts
  var NO_POSTAL_CODE = /* @__PURE__ */ new Set(["AE", "AG", "BS", "BZ", "FJ", "GH", "HK", "JM", "KE", "PA", "QA", "UG", "ZW"]);
  function deliveryForm({ hasEmail, countries, saved }, onChange) {
    const names = new Intl.DisplayNames([document.documentElement.lang || "en"], { type: "region" });
    const id = `delivery-${crypto.randomUUID()}`;
    const inputs = /* @__PURE__ */ new Map();
    const row = (name, label, value, props) => {
      const input = make("input", { className: "input", id: `${id}-${name}`, value, required: true, ...props });
      input.addEventListener("input", () => input.removeAttribute("aria-invalid"));
      inputs.set(name, input);
      return make("div", { className: "form-row" }, make("label", { htmlFor: input.id }, label), input);
    };
    const rows2 = [];
    if (hasEmail) rows2.push(row("email", "Email", "", { type: "email", autocomplete: "email", placeholder: "name@example.com" }));
    const address = saved?.address;
    let country = address && countries.includes(address.country) ? address.country : countries[0] ?? "";
    let region = address?.state ?? "";
    if (country) {
      const stateRow = () => {
        const choices = regionsOf(country);
        if (!choices.some(({ value }) => value === region)) region = "";
        const element2 = selectRow({
          id: `${id}-state`,
          label: "State",
          choices,
          chosen: region,
          onChange(value) {
            region = value;
            report();
          }
        });
        element2.hidden = !choices.length;
        return element2;
      };
      let state = stateRow();
      const code = row("code", "Postal code", address?.postal_code ?? "", { autocomplete: "shipping postal-code" });
      const adapt = () => {
        const next = stateRow();
        state.replaceWith(next);
        state = next;
        code.hidden = NO_POSTAL_CODE.has(country);
      };
      code.hidden = NO_POSTAL_CODE.has(country);
      rows2.push(
        row("name", "Name", saved?.name ?? "", { autocomplete: "shipping name" }),
        row("line1", "Address", address?.line1 ?? "", { autocomplete: "shipping street-address" }),
        row("city", "City", address?.city ?? "", { autocomplete: "shipping address-level2" }),
        state,
        code,
        countryRow(
          `${id}-country`,
          countries,
          country,
          (value) => names.of(value) ?? value,
          (value) => {
            country = value;
            adapt();
            report();
          }
        )
      );
    }
    const problem = make("p", { className: "group-note error", role: "alert" });
    const element = make("div", { className: "group" }, make("div", { className: "form-card" }, ...rows2), problem);
    const text = (name) => inputs.get(name)?.value.trim() ?? "";
    const shown = () => [...inputs.values()].filter((input) => !input.closest(".form-row")?.hidden);
    const deliverTo = () => country ? {
      name: text("name"),
      address: {
        line1: text("line1"),
        city: text("city"),
        country,
        postal_code: NO_POSTAL_CODE.has(country) ? "" : text("code"),
        ...region ? { state: region } : {}
      }
    } : null;
    const needsRegion = () => regionsOf(country).length > 0 && !region;
    const isComplete = () => !needsRegion() && shown().every((input) => input.value.trim() && input.validity.valid);
    const report = () => {
      const to = deliverTo();
      if (to && isComplete()) onChange(to);
    };
    element.addEventListener("change", report);
    return {
      element,
      report,
      // Marks what is missing and goes to the first one
      read() {
        const wrong = shown().filter((input) => !input.value.trim() || !input.validity.valid);
        for (const input of wrong) input.setAttribute("aria-invalid", "true");
        const [first] = wrong;
        if (!first && needsRegion()) {
          problem.textContent = "Choose a state";
          element.querySelector(`[aria-labelledby^="${id}-state"]`)?.focus();
          return null;
        }
        problem.textContent = !first ? "" : first.value.trim() ? "Check the email address" : "Fill in the marked rows";
        first?.focus();
        return first ? null : { email: hasEmail ? text("email") : null, deliverTo: deliverTo() };
      }
    };
  }
  function countryRow(id, countries, chosen, nameOf, onChange) {
    if (countries.length === 1)
      return make("div", { className: "form-row" }, make("span", { className: "label" }, "Country"), make("span", {}, nameOf(chosen)));
    const choices = countries.map((code) => ({ value: code, label: nameOf(code), icon: code }));
    choices.sort((one, other) => one.label.localeCompare(other.label));
    return selectRow({ id, label: "Country", choices, chosen, onChange });
  }

  // src/shop/cart.ts
  var isLine = (value) => {
    const line = value;
    return typeof line?.priceId === "string" && Number.isInteger(line.quantity) && Number(line.quantity) > 0 && Number.isInteger(line.amount);
  };
  function createCart(dialog, { source, shippingNote, logos = {}, storageKey = "cart", deliverTo, openCheckout = stripeCheckout(source, logos) }) {
    const screens = {
      cart: screen("cart", "Cart", null),
      checkout: screen("checkout", "Checkout", { name: "cart", icon: "back", label: "Back to the cart" }),
      done: screen("order-done", "Thank you", null)
    };
    dialog.append(...Object.values(screens).map(({ element }) => element));
    screens.cart.element.hidden = false;
    const go = (name) => dialog.dispatchEvent(new CustomEvent("go", { detail: { name } }));
    let lines = read();
    let checkout = null;
    let latest = 0;
    function read() {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
        return Array.isArray(saved) ? saved.filter(isLine) : [];
      } catch {
        return [];
      }
    }
    function change(next) {
      lines = next;
      try {
        localStorage.setItem(storageKey, JSON.stringify(lines));
      } catch {
      }
      draw2();
    }
    const setQuantity = (priceId, quantity) => change(
      lines.flatMap(
        (line) => line.priceId !== priceId ? [line] : quantity > 0 ? [{ ...line, quantity: Math.min(quantity, line.max) }] : []
      )
    );
    function draw2() {
      const count = lines.reduce((sum, { quantity }) => sum + quantity, 0);
      for (const badge of document.querySelectorAll("[data-cart-count]")) {
        badge.textContent = String(count);
        badge.hidden = !count;
        badge.closest("button")?.setAttribute("aria-label", count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart, empty");
      }
      for (const add of document.querySelectorAll("[data-add]")) drawAdd(add);
      if (!lines.length)
        return screens.cart.fill(
          make("p", { className: "cart-empty" }, "Your cart is empty"),
          button("Back to the shop", () => dialog.close())
        );
      const [{ currency }] = lines;
      const total = formatMoney(
        lines.reduce((sum, { amount, quantity }) => sum + amount * quantity, 0),
        currency
      );
      screens.cart.fill(
        make("ul", { className: "rows cart-lines" }, ...lines.map(drawLine)),
        make("div", { className: "group" }, rows(fact("Total", total)), note(shippingNote)),
        make("div", { className: "screen-actions" }, button("Checkout", showCheckout, "button-main"))
      );
    }
    function drawLine({ priceId, name, note: about, amount, currency, image, quantity, max }) {
      const step = (by, label, isOff = false) => {
        const element = make(
          "button",
          { className: "icon-button", type: "button", "aria-label": label, disabled: isOff, "data-step": `${priceId} ${by}` },
          icon(by > 0 ? "plus" : quantity === 1 ? "trash" : "minus", 18)
        );
        element.addEventListener("click", () => {
          haptic("tick");
          setQuantity(priceId, quantity + by);
          const next = dialog.querySelector(`[data-step="${CSS.escape(`${priceId} ${by}`)}"]`);
          (next ?? dialog.querySelector(".screen:not([hidden]) button"))?.focus();
        });
        return element;
      };
      return make(
        "li",
        {},
        make("img", { src: image, alt: "", width: 64, height: 80 }),
        make(
          "div",
          { className: "cart-text" },
          make("span", {}, name),
          make("span", { className: "quiet" }, about),
          make("span", {}, formatMoney(amount * quantity, currency))
        ),
        make(
          "div",
          { className: "stepper" },
          step(-1, quantity === 1 ? `Remove ${name}` : `One less ${name}`),
          make("span", { "aria-live": "polite", "aria-label": `${quantity} in the cart` }, String(quantity)),
          step(1, `One more ${name}`, quantity >= max)
        )
      );
    }
    function drawAdd(element) {
      const isAdded = lines.some(({ priceId }) => priceId === itemOf(element)?.priceId);
      element.dataset.label ??= need(element, "span").textContent ?? "";
      need(element, "span").textContent = isAdded ? "View cart" : element.dataset.label;
    }
    async function showCheckout() {
      closeCheckout();
      const request = ++latest;
      const host = make("div", { className: "pay-fields" });
      const status = make("p", { className: "group-note", role: "status" }, "Loading");
      const problem = problemLine();
      const pay = button(
        "Pay",
        (element) => run(element, "Paying", problem, async () => {
          const who = contact?.read();
          if (checkout && who) showDone(await checkout.pay(who) === "waiting");
        }),
        "button-main"
      );
      let contact = null;
      pay.disabled = true;
      screens.checkout.fill(status, host, make("div", { className: "screen-actions" }, pay, problem));
      go("checkout");
      try {
        const wanted = lines.map(({ priceId, quantity }) => ({ priceId, quantity }));
        const opened = await openCheckout(host, wanted, (text) => {
          if (pay.ariaBusy !== "true") need(pay, "span").textContent = `Pay ${text}`;
        });
        if (request !== latest || !host.isConnected) return opened.close();
        checkout = opened;
        const fail = (error) => {
          problem.textContent = error.message;
        };
        contact = deliveryForm({ hasEmail: !opened.email, countries: opened.countries, saved: deliverTo }, (to) => {
          problem.textContent = "";
          opened.deliver?.(to).catch(fail);
        });
        host.before(contact.element);
        contact.report();
        status.remove();
        pay.disabled = false;
      } catch (error) {
        status.textContent = "";
        problem.textContent = error instanceof Error ? error.message : "Something went wrong. Try again.";
      }
    }
    function closeCheckout() {
      checkout?.close();
      checkout = null;
    }
    function showDone(isWaiting = false) {
      closeCheckout();
      change([]);
      screens.done.fill(
        make("div", { className: "order-done" }, icon("check", 40)),
        make(
          "p",
          { className: "screen-question" },
          isWaiting ? "Your bank is still working on the payment. We write to you when it is done." : "Your order is in."
        ),
        button("Back to the shop", () => dialog.close())
      );
      go("order-done");
    }
    async function finishReturn() {
      const address = new URL(location.href);
      const sessionId = address.searchParams.get("order");
      if (!sessionId) return;
      address.searchParams.delete("order");
      history.replaceState(null, "", address);
      const { status } = await source.order(sessionId);
      if (!dialog.open) dialog.showModal();
      if (status !== "failed") return showDone(status === "waiting");
      const problem = problemLine();
      problem.textContent = "The payment did not go through. Nothing was charged.";
      dialog.querySelector(".screen-body .screen-actions")?.append(problem);
    }
    document.addEventListener("click", (event) => {
      const element = closest(event, "[data-add]");
      const item = element && itemOf(element);
      if (!item) return;
      if (!lines.some(({ priceId }) => priceId === item.priceId)) {
        haptic("tick");
        return change([...lines, { ...item, quantity: 1 }]);
      }
      for (const other of document.querySelectorAll("dialog[open]")) other.close();
      dialog.showModal();
    });
    new MutationObserver((changes) => {
      for (const { target } of changes) if (target instanceof HTMLElement) drawAdd(target);
    }).observe(document.body, { subtree: true, attributeFilter: ["data-add"] });
    addEventListener("storage", ({ key }) => {
      if (key !== storageKey) return;
      lines = read();
      draw2();
    });
    dialog.addEventListener("screenchange", (event) => {
      if (event instanceof CustomEvent && event.detail.name !== "checkout") closeCheckout();
    });
    draw2();
    finishReturn().catch(() => {
    });
  }
  function itemOf(element) {
    try {
      return JSON.parse(element.dataset.add ?? "null");
    } catch {
      return null;
    }
  }
  function stripeCheckout(source, logos) {
    return async (host, lines, onTotal) => {
      const { clientSecret, publishableKey, countries } = await source.startCheckout(lines);
      const stripe = await loadStripe(publishableKey);
      const sdk = stripe.initCheckoutElementsSdk({
        clientSecret,
        elementsOptions: { ...stripeLook(host), savedPaymentMethod: { enableRedisplay: "never" } }
        // the saved cards are in our dropdown,
      });
      const result = await sdk.loadActions();
      if (result.type === "error") throw new Error(result.error.message);
      const { actions } = result;
      onTotal(actions.getSession().total.total.amount);
      sdk.on("change", ({ total }) => onTotal(total.total.amount));
      const cards = (actions.getSession().savedPaymentMethods ?? []).map(({ id, card }) => ({ id, brand: card.brand, last4: card.last4 }));
      const chosenCard = await mountPayment(host, { cards, logos, title: "Pay with", create: () => sdk.createPaymentElement(PAY_FIELDS) });
      const stop = onThemeChange(host, (appearance) => sdk.changeAppearance(appearance));
      return {
        email: actions.getSession().email,
        countries,
        async deliver(to) {
          const answer = await actions.updateShippingAddress(to);
          if (answer.type === "error") throw new Error(answer.error.message);
        },
        async pay({ email, deliverTo }) {
          const cardId = chosenCard();
          const answer = await actions.confirm({
            redirect: "if_required",
            ...cardId ? { paymentMethod: cardId } : {},
            ...email ? { email } : {},
            ...deliverTo ? { shippingAddress: deliverTo } : {}
          });
          if (answer.type === "error") throw new Error(answer.error.message);
          const { status } = answer.session;
          return status.type === "complete" && status.paymentStatus === "unpaid" ? "waiting" : "paid";
        },
        close() {
          stop();
          host.replaceChildren();
        }
      };
    };
  }

  // src/billing/card-form.ts
  var openCardForm = async (host, clientSecret, publishableKey) => {
    const stripe = await loadStripe(publishableKey);
    const elements = stripe.elements({ clientSecret, ...stripeLook(host) });
    const fields = elements.create("payment", PAY_FIELDS);
    const stop = onThemeChange(host, (appearance) => elements.update({ appearance }));
    await mountFields(host, fields);
    return {
      async confirm() {
        const { error, setupIntent } = await stripe.confirmSetup({
          elements,
          redirect: "if_required",
          // People agreed to it in the sentence under the button, so the card is offered again at checkout
          confirmParams: { return_url: location.href, payment_method_data: { allow_redisplay: "always" } }
        });
        if (error) throw new Error(error.message);
        const card = setupIntent.payment_method;
        if (!card) throw new Error("The card was not saved. Try again.");
        return typeof card === "string" ? card : card.id;
      },
      close() {
        stop();
        fields.destroy();
      }
    };
  };
  async function approve(clientSecret, publishableKey) {
    if (!clientSecret) return;
    const stripe = await loadStripe(publishableKey);
    const { error } = await stripe.handleNextAction({ clientSecret });
    if (error) throw new Error(error.message);
  }

  // src/billing/paper.ts
  var party = (title, { name, lines }) => make("div", {}, make("h2", {}, title), make("p", {}, name), ...lines.map((line) => make("p", {}, line)));
  function savePaper(kind, bill, nameOf) {
    const money = (amount) => formatMoney(amount, bill.currency);
    const row = (name, value) => make("div", {}, make("dt", {}, name), make("dd", {}, value));
    const isReceipt = kind === "Receipt";
    const paid = bill.status === "paid" ? bill.amount : 0;
    const paper = make(
      "article",
      { className: "paper" },
      make("header", {}, make("strong", {}, bill.from.name), make("h1", {}, kind)),
      make(
        "dl",
        {},
        row("Number", bill.number),
        row("Date", formatDay(bill.date)),
        ...isReceipt && bill.paidOn ? [row("Paid on", formatDay(bill.paidOn))] : [],
        ...!isReceipt && bill.dueOn ? [row("Due", formatDay(bill.dueOn))] : [],
        ...isReceipt && bill.paidWith ? [row("Paid with", `${nameOf(bill.paidWith.brand)} ${bill.paidWith.last4}`)] : []
      ),
      make("div", { className: "paper-parties" }, party("From", bill.from), party("To", bill.to)),
      make(
        "table",
        {},
        make("thead", {}, make("tr", {}, make("th", {}, "Item"), make("th", {}, "Quantity"), make("th", {}, "Amount"))),
        make(
          "tbody",
          {},
          ...bill.lines.map(
            ({ name, quantity, amount }) => make("tr", {}, make("td", {}, name), make("td", {}, String(quantity)), make("td", {}, money(amount)))
          )
        )
      ),
      make(
        "dl",
        { className: "paper-total" },
        row("Subtotal", money(bill.subtotal)),
        ...bill.discount ? [row("Discount", `-${money(bill.discount)}`)] : [],
        ...bill.tax ? [row("Tax", money(bill.tax))] : [],
        row("Total", money(bill.amount)),
        row(isReceipt ? "Paid" : "Left to pay", money(isReceipt ? paid : bill.amount - paid))
      )
    );
    const title = document.title;
    document.title = `${kind} ${bill.number}`;
    document.body.append(paper);
    addEventListener(
      "afterprint",
      () => {
        paper.remove();
        document.title = title;
      },
      { once: true }
    );
    print();
  }

  // src/billing/plans.ts
  var NAMES = { month: "Monthly", year: "Yearly" };
  var priceText = ({ amount, currency, interval }) => `${formatMoney(amount, currency)} a ${interval}`;
  function createPlans(root, { plans, current, onChoose }) {
    const intervals = ["month", "year"].filter(
      (interval) => plans.some(({ prices }) => prices.some((price) => price.interval === interval))
    );
    const priceOf = (plan, interval) => plan.prices.find((price) => price.interval === interval) ?? plan.prices[0] ?? null;
    const currency = plans.flatMap(({ prices }) => prices)[0]?.currency ?? "usd";
    const present = plans.findIndex(({ id, prices }) => current ? id === current.planId : !prices.length);
    const next = plans[present + 1] ?? null;
    const isPublic = current === void 0;
    const list = make("div", isPublic ? { className: "plans" } : { className: "plan-list", role: "radiogroup", ariaLabel: "Plan" });
    const group2 = `plan-${crypto.randomUUID()}`;
    let opened = plans[present]?.id ?? plans[0]?.id;
    const money = (price) => formatMoney(price?.amount ?? 0, price?.currency ?? currency);
    const about = (plan, price) => price?.interval === "year" ? `${formatMoney(Math.round(price.amount / 12), price.currency)} a month, paid once a year` : plan.note;
    const features = (names) => make("ul", {}, ...names.map((name2) => make("li", {}, icon("check", 20), make("span", {}, name2))));
    const details = ({ features: names, highlight }) => [
      features(names),
      ...highlight ? [make("div", { className: "plan-highlight" }, make("strong", {}, highlight.title), features(highlight.features))] : []
    ];
    const choose = (plan, price, label) => button(label, () => onChoose(plan, price), plan === next ? "button-main" : "");
    function drawCard(plan, interval) {
      const price = priceOf(plan, interval);
      return make(
        "article",
        { className: plan === next ? "plan plan-next" : "plan" },
        make("h3", {}, plan.name),
        make("p", { className: "plan-price" }, money(price), make("span", {}, `/${price?.interval ?? interval}`)),
        make("p", { className: "plan-note quiet" }, about(plan, price)),
        make("div", { className: "plan-details" }, ...details(plan)),
        choose(plan, price, price ? `Start with ${plan.name}` : "Start free")
      );
    }
    function drawRow(plan, interval) {
      const price = priceOf(plan, interval);
      const isCurrent = current ? price?.id === current.priceId : !price;
      const isSamePlan = plan.id === current?.planId;
      const pick = make("input", { type: "radio", name: group2, value: plan.id, checked: plan.id === opened });
      pick.addEventListener("change", () => {
        opened = plan.id;
      });
      return make(
        "div",
        { className: "plan-row" },
        make(
          "label",
          {},
          pick,
          make("span", { className: "plan-name" }, plan.name),
          make("span", { className: "plan-cost" }, money(price), ...price ? [make("span", {}, `/${price.interval}`)] : []),
          make("span", { className: "plan-note quiet" }, plan.note)
        ),
        make(
          "div",
          { className: "plan-more" },
          make(
            "div",
            {},
            ...details(plan),
            isCurrent ? make("p", { className: "plan-current" }, icon("check", 20), "Your plan") : choose(plan, price, isSamePlan && price ? `Pay by the ${price.interval}` : `Choose ${plan.name}`)
          )
        )
      );
    }
    const show = (interval) => list.replaceChildren(...plans.map((plan) => isPublic ? drawCard(plan, interval) : drawRow(plan, interval)));
    const first = plans.flatMap(({ prices }) => prices).find(({ id }) => id === current?.priceId)?.interval ?? intervals[0] ?? "month";
    const name = `interval-${crypto.randomUUID()}`;
    const saving = savingOf(plans);
    const segments = make(
      "fieldset",
      { className: "segments" },
      make("legend", {}, "How often to pay"),
      ...intervals.map((interval) => {
        const input = make("input", { type: "radio", name, value: interval, checked: interval === first });
        input.addEventListener("change", () => show(interval));
        return make(
          "label",
          {},
          input,
          make("span", {}, NAMES[interval]),
          ...interval === "year" && saving ? [make("span", { className: "segment-note" }, saving)] : []
        );
      })
    );
    root.replaceChildren(...intervals.length > 1 ? [segments] : [], list);
    show(first);
  }
  function savingOf(plans) {
    const shares = plans.flatMap(({ prices }) => {
      const [month, year] = [prices.find(({ interval }) => interval === "month"), prices.find(({ interval }) => interval === "year")];
      return month?.amount && year ? [Math.floor((1 - year.amount / (month.amount * 12)) * 100)] : [];
    });
    const most = Math.max(0, ...shares);
    if (!most) return "";
    return shares.every((share) => share === most) ? `Save ${most}%` : `Save up to ${most}%`;
  }

  // src/billing/billing.ts
  var SHOWN_BILLS = 3;
  var defaultFirst = (cards) => [...cards].sort((one, other) => Number(other.isDefault) - Number(one.isDefault));
  var BILL_STATUS = { paid: "Paid", open: "Not paid", void: "Canceled", failed: "Not paid" };
  function createBilling(dialog, options) {
    const { source, logos = {}, cardForm = openCardForm } = options;
    const toBilling = { name: "billing", icon: "back", label: "Back to billing" };
    const screens = {
      billing: screen("billing", "Billing", options.back ? { name: options.back, icon: "back", label: "Back" } : null),
      plans: screen("plans", "Plans", toBilling),
      confirm: screen("confirm-plan", "Your new plan", { name: "plans", icon: "back", label: "Back to plans" }),
      cancel: screen("cancel-plan", "Cancel plan", { name: "plans", icon: "back", label: "Back to plans" }),
      addCard: screen("add-card", "Add card", toBilling),
      card: screen("card", "Card", toBilling),
      bills: screen("bills", "Invoices", toBilling),
      bill: screen("bill", "Invoice", toBilling)
    };
    dialog.append(...Object.values(screens).map(({ element }) => element));
    const go = (name, isBack = false) => dialog.dispatchEvent(new CustomEvent("go", { detail: { name, isBack } }));
    let state;
    let openForm = null;
    let afterCard = null;
    let latest = 0;
    const refresh = async () => {
      state = await source.load();
      drawBilling();
      drawPlans();
      options.onChange?.(state);
    };
    function start() {
      const waiting = () => make("li", { className: "row-waiting", "aria-hidden": "true" }, make("span", {}), make("span", {}));
      screens.billing.fill(
        make("p", { className: "group-note", role: "status" }, "Loading"),
        rows(waiting(), waiting()),
        rows(waiting(), waiting(), waiting())
      );
      refresh().catch((error) => {
        const problem = problemLine();
        problem.textContent = error.message;
        screens.billing.fill(group("", problem, button("Try again", start)));
      });
    }
    const billRow = (bill) => {
      const value = bill.status === "paid" ? formatMoney(bill.amount, bill.currency) : BILL_STATUS[bill.status];
      return link(icon("bill"), formatDay(bill.date), value, "bill", () => showBill(bill.id));
    };
    const planOf = (id) => state.plans.find((plan) => id ? plan.id === id : !plan.prices.length);
    function drawBilling() {
      const { current, cards, bills } = state;
      const plan = planOf(current?.planId);
      const price = plan?.prices.find(({ id }) => id === current?.priceId);
      const unpaid = current?.status === "past_due" ? bills.find(({ status }) => status === "open") : null;
      const problem = problemLine();
      const about = note();
      if (current?.isEnding) about.textContent = `Ends on ${formatDay(current.renewsOn)}`;
      else if (current)
        about.textContent = `${current.status === "trialing" ? "First payment" : "Next payment"} on ${formatDay(current.renewsOn)}`;
      if (unpaid) problem.textContent = "The last payment did not go through";
      const keep = button("Keep plan", (element) => run(element, "Saving", problem, () => source.keepPlan().then(refresh)));
      const pay = unpaid && button(`Pay ${formatMoney(unpaid.amount, unpaid.currency)}`, (element) => payBill(element, problem, unpaid.id), "button-main");
      screens.billing.fill(
        group(
          "",
          rows(link(icon("plan"), plan?.name ?? "No plan", price ? priceText(price) : "", "plans")),
          ...unpaid || !current ? [] : [about],
          problem,
          ...pay ? [pay] : current?.isEnding ? [keep] : []
        ),
        group(
          "Cards",
          rows(
            ...cards.map(
              (card) => link(cardPicture(card.brand, logos), cardName(card), card.isDefault ? "Default" : "", "card", () => drawCard(card))
            ),
            link(icon("plus"), "Add card", "", "add-card", () => showCardForm())
          )
        ),
        ...bills.length ? [
          group(
            "Invoices",
            rows(
              ...bills.slice(0, SHOWN_BILLS).map(billRow),
              ...bills.length > SHOWN_BILLS ? [link(icon("bill"), "All invoices", String(bills.length), "bills")] : []
            )
          )
        ] : []
      );
      screens.bills.fill(rows(...bills.map(billRow)));
    }
    function drawPlans() {
      const root = make("div", { className: "plans-area" });
      createPlans(root, {
        plans: state.plans,
        current: state.current,
        onChoose: (plan, price) => price ? showConfirm(plan, price) : showCancel()
      });
      const canCancel = state.current && !state.current.isEnding && planOf() === void 0;
      screens.plans.fill(root, ...canCancel ? [button("Cancel plan", showCancel)] : []);
    }
    function showCancel() {
      if (!state.current) return;
      const problem = problemLine();
      const name = planOf(state.current.planId)?.name ?? "the plan";
      screens.cancel.fill(
        make(
          "p",
          { className: "screen-question" },
          `You keep ${name} until ${formatDay(state.current.renewsOn)}, and you are not charged again.`
        ),
        make(
          "div",
          { className: "screen-actions" },
          button(`Keep ${name}`, () => go("billing", true)),
          button(
            "Cancel plan",
            (element) => run(
              element,
              "Canceling",
              problem,
              () => source.cancelPlan().then(refresh).then(() => go("billing", true))
            ),
            "button-danger"
          ),
          problem
        )
      );
      go("cancel-plan");
    }
    function aboutQuote(quote) {
      if (!quote || !state.current) return "";
      if (quote.today < 0) return `${formatMoney(-quote.today, quote.currency)} is left for your next payments`;
      return "The days you did not use are taken off";
    }
    function showConfirm(plan, price) {
      const request = ++latest;
      const addCard = () => {
        showCardForm(() => showConfirm(plan, price));
        go("add-card");
      };
      const card = state.cards.find(({ isDefault }) => isDefault);
      if (!card) return addCard();
      let chosen = card.id;
      const picker = cardPicker(defaultFirst(state.cards), chosen, logos, (cardId) => {
        if (!cardId) return addCard();
        chosen = cardId;
      });
      const problem = problemLine();
      const draw2 = (quote) => {
        const today = quote && formatMoney(Math.max(0, quote.today), quote.currency);
        const pay = button(
          quote?.today && quote.today > 0 ? `Pay ${today}` : `Change to ${plan.name}`,
          (element) => {
            if (!quote) return;
            run(element, "Paying", problem, async () => {
              if (chosen !== card.id) await source.setDefaultCard(chosen);
              const { clientSecret } = await source.choosePlan(price.id, quote.quoteId);
              await approve(clientSecret, state.publishableKey);
              await refresh();
              go("billing", true);
            });
          },
          "button-main"
        );
        pay.disabled = !quote;
        screens.confirm.fill(
          group(
            "",
            rows(fact("Plan", plan.name), fact("Price", priceText(price)), fact("Today", today ?? "Counting")),
            note(aboutQuote(quote))
          ),
          picker,
          make("div", { className: "screen-actions" }, pay, problem)
        );
      };
      draw2();
      go("confirm-plan");
      source.quote(price.id).then(
        (quote) => request === latest && draw2(quote),
        (error) => {
          problem.textContent = error.message;
        }
      );
    }
    function closeForm() {
      openForm?.close();
      openForm = null;
    }
    function showCardForm(next = null) {
      closeForm();
      afterCard = next;
      const request = ++latest;
      const host = make("div", { className: "pay-fields" });
      const status = make("p", { className: "group-note", role: "status" }, "Loading");
      const problem = problemLine();
      const save = button(
        "Save card",
        (element) => run(element, "Saving", problem, async () => {
          if (!openForm) return;
          const cardId = await openForm.confirm();
          if (!state.cards.length || afterCard) await source.setDefaultCard(cardId);
          await refresh();
          closeForm();
          if (afterCard) afterCard();
          else go("billing", true);
        }),
        "button-main"
      );
      save.disabled = true;
      screens.addCard.fill(
        status,
        host,
        make("div", { className: "screen-actions" }, save, problem),
        make(
          "p",
          { className: "screen-terms quiet" },
          `${options.seller} saves this card for your next payments, and charges it for your plan until you cancel.`
        )
      );
      source.startCard().then(async ({ clientSecret }) => {
        const form = await cardForm(host, clientSecret, state.publishableKey);
        if (request !== latest || !host.isConnected) return form.close();
        openForm = form;
        status.remove();
        save.disabled = false;
      }).catch((error) => {
        status.textContent = "";
        problem.textContent = error.message;
      });
    }
    function drawCard(card) {
      const problem = problemLine();
      const isNeeded = card.isDefault && state.current !== null && !state.current.isEnding;
      const act = (element, busy, task) => run(
        element,
        busy,
        problem,
        () => task(card.id).then(refresh).then(() => go("billing", true))
      );
      screens.card.fill(
        group(
          "",
          rows(fact("Card", cardName(card)), fact("Expires", `${String(card.month).padStart(2, "0")}/${String(card.year).slice(-2)}`)),
          note(isNeeded ? "This card pays for your plan. To remove it, make another card the default." : "")
        ),
        ...isNeeded ? [] : [
          make(
            "div",
            { className: "screen-actions" },
            ...card.isDefault ? [] : [button("Make default", (element) => act(element, "Saving", source.setDefaultCard))],
            button("Remove card", (element) => act(element, "Removing", source.removeCard), "button-danger"),
            problem
          )
        ]
      );
    }
    const payBill = (element, problem, billId) => run(element, "Paying", problem, async () => {
      const { clientSecret } = await source.payBill(billId);
      await approve(clientSecret, state.publishableKey);
      await refresh();
      go("billing", true);
    });
    function showBill(billId) {
      const request = ++latest;
      screens.bill.fill(make("p", { className: "group-note", role: "status" }, "Loading"));
      source.bill(billId).then(
        (bill) => {
          if (request !== latest) return;
          const money = (amount) => formatMoney(amount, bill.currency);
          const problem = problemLine();
          screens.bill.fill(
            make(
              "div",
              { className: "bill-total" },
              make("strong", {}, money(bill.amount)),
              make("span", { className: "quiet" }, bill.paidOn ? `Paid on ${formatDay(bill.paidOn)}` : BILL_STATUS[bill.status])
            ),
            rows(
              ...bill.lines.map(({ name, amount }) => fact(name, money(amount))),
              ...bill.discount ? [fact("Discount", `-${money(bill.discount)}`)] : [],
              ...bill.tax ? [fact("Tax", money(bill.tax))] : []
            ),
            rows(
              fact("Number", bill.number),
              fact("Date", formatDay(bill.date)),
              ...bill.paidWith ? [fact("Card", cardName(bill.paidWith))] : []
            ),
            make(
              "div",
              { className: "screen-actions" },
              ...bill.status === "open" ? [button(`Pay ${money(bill.amount)}`, (element) => payBill(element, problem, bill.id), "button-main")] : [],
              button("Save invoice", () => savePaper("Invoice", bill, brandName)),
              ...bill.status === "paid" ? [button("Save receipt", () => savePaper("Receipt", bill, brandName))] : [],
              problem
            )
          );
        },
        (error) => {
          const problem = problemLine();
          problem.textContent = error.message;
          screens.bill.fill(problem);
        }
      );
    }
    dialog.addEventListener("screenchange", (event) => {
      if (event instanceof CustomEvent && event.detail.name !== "add-card") closeForm();
    });
    const startOnce = () => {
      if (!isStarted) start();
      isStarted = true;
    };
    let isStarted = false;
    dialog.addEventListener("toggle", startOnce);
    dialog.addEventListener("screenchange", (event) => {
      if (event instanceof CustomEvent && event.detail.name === "billing") startOnce();
    });
    if (dialog.open) startOnce();
    return { refresh };
  }

  // src/billing/source.ts
  var SourceError = class extends Error {
    code;
    constructor(code, message) {
      super(message);
      this.code = code;
    }
  };
  function connectBilling(address) {
    const keys = /* @__PURE__ */ new Map();
    async function send(name, body) {
      const text = body === void 0 ? void 0 : JSON.stringify(body);
      const id = `${name} ${text}`;
      const key = keys.get(id) ?? crypto.randomUUID();
      if (text) keys.set(id, key);
      const response = await fetch(`${address}/${name}`, {
        method: text ? "POST" : "GET",
        headers: text ? { "content-type": "application/json", "idempotency-key": key } : {},
        body: text,
        signal: AbortSignal.timeout(3e4)
      }).catch(() => {
        throw new SourceError("offline", "No connection. Check it and try again.");
      });
      const answer = await response.json().catch(() => null);
      if (response.status < 500) keys.delete(id);
      if (!response.ok || !answer) throw new SourceError(answer?.code ?? "unavailable", answer?.title ?? "Something went wrong. Try again.");
      return answer;
    }
    return {
      load: () => send("state"),
      quote: (priceId) => send("quote", { priceId }),
      choosePlan: (priceId, quoteId) => send("choose-plan", { priceId, quoteId }),
      cancelPlan: () => send("cancel-plan", {}),
      keepPlan: () => send("keep-plan", {}),
      startCard: () => send("start-card", {}),
      setDefaultCard: (cardId) => send("set-default-card", { cardId }),
      removeCard: (cardId) => send("remove-card", { cardId }),
      bill: (billId) => send(`bill?id=${encodeURIComponent(billId)}`),
      payBill: (billId) => send("pay-bill", { billId }),
      startCheckout: (lines) => send("start-checkout", { lines }),
      order: (sessionId) => send(`order?id=${encodeURIComponent(sessionId)}`)
    };
  }

  // src/billing/index.ts
  /*! Plans, cards, invoices and a cart. It needs starter.js. The payments run on the site's own server, see references/billing.md.
  connectBilling(address)          talks to server/stripe.ts
  createPlans(element, options)    the pricing cards, on the public page
  createBilling(dialog, options)   the billing screens inside the account sheet
  createCart(dialog, options)      the cart sheet, and every button with data-add
  loadStripe, stripeLook, mountFields   for another Stripe form of your own, in the same look */
  Object.assign(window, {
    connectBilling,
    createBilling,
    createCart,
    createPlans,
    formatMoney,
    loadStripe,
    mountFields,
    mountPayment,
    stripeLook
  });
})();
