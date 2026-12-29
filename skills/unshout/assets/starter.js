"use strict";
(() => {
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

  // src/starter/screens.ts
  function setUpScreens(dialog) {
    const openers = /* @__PURE__ */ new Map();
    const list = () => [...dialog.querySelectorAll("[data-screen]")];
    const show = (name) => {
      for (const screen of list()) screen.hidden = screen.dataset.screen !== name;
      dialog.scrollTop = 0;
      dialog.dispatchEvent(new CustomEvent("screenchange", { detail: { name } }));
    };
    const go = (name, isBack, opener) => {
      const left = list().find(({ hidden }) => !hidden)?.dataset.screen ?? "";
      if (opener && !isBack) openers.set(name, opener);
      dialog.dataset.moved = isBack ? "back" : "in";
      show(name);
      const screen = list().find(({ hidden }) => !hidden);
      const known = openers.get(left);
      const row = known?.isConnected ? known : screen?.querySelector(`[data-go="${left}"]`);
      const target = isBack && row || screen?.querySelector(".screen-top button");
      target?.focus({ preventScroll: !isBack });
    };
    dialog.addEventListener("click", (event) => {
      const link = closest(event, "[data-go]");
      if (link?.dataset.go) go(link.dataset.go, Boolean(link.closest(".screen-top")), link);
    });
    dialog.addEventListener("go", (event) => {
      if (event instanceof CustomEvent) go(event.detail.name, event.detail.isBack === true);
    });
    dialog.addEventListener("close", () => {
      delete dialog.dataset.moved;
      const [first] = list();
      if (first) show(first.dataset.screen);
    });
  }

  // src/starter/dialog.ts
  var CLOSE_DISTANCE = 0.3;
  var DRAG_START = 10;
  var CLOSE_SPEED = 0.5;
  function setUpDialog(dialog) {
    setUpScreens(dialog);
    dialog.addEventListener("click", (event) => {
      if (closest(event, "[data-close]")) return dialog.close();
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
      if (!inside) dialog.close();
    });
    const handle = dialog.querySelector(".handle");
    if (handle) followFinger(dialog, handle, "down");
    if (dialog.matches(".menu")) followFinger(dialog, dialog, "left");
  }
  function followFinger(dialog, area, way) {
    const isDown = way === "down";
    let start = null;
    let isDragging = false;
    let isPast = false;
    const moved = ({ clientX, clientY }) => {
      if (!start) return { along: 0, across: 0 };
      const [x, y] = [clientX - start.x, clientY - start.y];
      return isDown ? { along: y, across: x } : { along: -x, across: y };
    };
    const take = (event) => {
      isDragging = true;
      area.setPointerCapture(event.pointerId);
      dialog.dataset.dragging = "";
    };
    const finish = (event) => {
      if (!start) return;
      const { along } = moved(event);
      const speed = along / Math.max(1, event.timeStamp - start.time);
      const size = isDown ? dialog.offsetHeight : dialog.offsetWidth;
      const shouldClose = isDragging && (along > size * CLOSE_DISTANCE || along > 20 && speed > CLOSE_SPEED);
      start = null;
      isDragging = false;
      isPast = false;
      delete dialog.dataset.dragging;
      dialog.style.removeProperty("--drag");
      if (event.type === "pointerup" && shouldClose) dialog.close();
    };
    area.addEventListener("pointerdown", (event) => {
      if (!isDown && event.pointerType === "mouse") return;
      start = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      if (isDown) take(event);
    });
    area.addEventListener("pointermove", (event) => {
      if (!start) return;
      const { along, across } = moved(event);
      if (!isDragging && along > DRAG_START && along > Math.abs(across)) take(event);
      if (!isDragging) return;
      dialog.style.setProperty("--drag", `${Math.max(0, along) * (isDown ? 1 : -1)}px`);
      const wasPast = isPast;
      isPast = along > (isDown ? dialog.offsetHeight : dialog.offsetWidth) * CLOSE_DISTANCE;
      if (isPast && !wasPast) haptic("press");
    });
    area.addEventListener("pointerup", finish);
    area.addEventListener("pointercancel", finish);
  }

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

  // src/starter/live-fields.ts
  var FRESH = 1e4;
  function createLiveFields(host, { fields, saved = {}, onChange }) {
    const id = `live-${crypto.randomUUID()}`;
    const card = make("div", { className: "form-card", "aria-live": "polite" });
    const known = /* @__PURE__ */ new Map();
    let chosen = { ...saved };
    let running = new AbortController();
    let loadedAt = 0;
    const textRow = (field, text, ...more) => make(
      "div",
      { className: "form-row live-row" },
      make("span", { className: "label" }, field.label),
      make("span", { className: "live-state quiet" }, make("span", {}, text), ...more)
    );
    const show = (index, row) => {
      const old = card.children[index];
      if (old) old.replaceWith(row);
      else card.append(row);
    };
    const tell = () => onChange?.(
      { ...chosen },
      fields.every(({ name }) => chosen[name])
    );
    const showChoices = (index, choices) => {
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
            chosen = { ...Object.fromEntries(above), [field.name]: value };
            for (let below = index + 1; below < fields.length; below++) show(below, waitFor(below));
            void fill(index + 1);
          }
        })
      );
    };
    const waitFor = (index) => textRow(fields[index], `Choose a ${fields[index - 1].label.toLowerCase()} first`);
    async function fill(from, isQuiet = false) {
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
          if (!choices.some(({ value }) => value === chosen[field.name])) delete chosen[field.name];
          if (choices.length === 1) chosen[field.name] = choices[0].value;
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
    document.addEventListener("visibilitychange", () => {
      if (document.hidden || !card.isConnected || card.querySelector(":popover-open") || Date.now() - loadedAt < FRESH) return;
      void fill(0, known.size === fields.length);
    });
    for (const index of fields.keys()) show(index, index ? waitFor(index) : textRow(fields[0], "Loading"));
    host.append(card);
    return fill(0);
  }

  // src/starter/period.ts
  var dayOf = (date, move = 0) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + move);
  var endOf = (day) => new Date(+dayOf(day, 1) - 1);
  function periodOf(name, now = /* @__PURE__ */ new Date()) {
    if (name === "today") return { from: dayOf(now), to: now };
    if (name === "yesterday") return { from: dayOf(now, -1), to: endOf(dayOf(now, -1)) };
    if (name === "month") return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
    const match = /^(\d+)([mhd])$/.exec(name);
    if (!match) throw new Error(`Unknown period: ${name}`);
    const [amount, unit] = [Number(match[1]), match[2]];
    if (unit === "d") return { from: dayOf(now, 1 - amount), to: now };
    return { from: new Date(+now - amount * (unit === "h" ? 36e5 : 6e4)), to: now };
  }

  // src/starter/calendar.ts
  var WEEK = 7;
  function weekdayNames({ firstDay, format }) {
    return Array.from({ length: WEEK }, (_, index) => {
      const name = document.createElement("span");
      name.className = "weekday";
      name.setAttribute("aria-hidden", "true");
      name.textContent = format({ weekday: "narrow" }).format(new Date(2024, 0, firstDay % WEEK + WEEK + index));
      return name;
    });
  }
  function dayButton(day, column, { start, end, focused, onlyPast, format }) {
    const today = dayOf(/* @__PURE__ */ new Date());
    const [isStart, isEnd] = [+day === +start, +day === +end];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "day";
    button.textContent = format({ day: "numeric" }).format(day).replace(/\D+$/, "") || String(day.getDate());
    button.setAttribute("aria-label", format({ dateStyle: "full" }).format(day));
    button.setAttribute("aria-pressed", String(isStart || isEnd));
    button.disabled = onlyPast && day > today;
    button.tabIndex = +day === +focused ? 0 : -1;
    button.dataset.time = String(+day);
    if (+day === +today) button.setAttribute("aria-current", "date");
    if (start < end && day >= start && day <= end) button.dataset.band = isStart ? "start" : isEnd ? "end" : "middle";
    if (column === 0) button.dataset.edge = "start";
    if (column === WEEK - 1) button.dataset.edge = "end";
    return button;
  }
  function buildMonth(month) {
    const [year, index] = [month.shown.getFullYear(), month.shown.getMonth()];
    const blanks = (new Date(year, index, 1).getDay() - month.firstDay % WEEK + WEEK) % WEEK;
    const count = new Date(year, index + 1, 0).getDate();
    const days = Array.from({ length: count }, (_, at) => dayButton(new Date(year, index, at + 1), (blanks + at) % WEEK, month));
    days[0].style.gridColumnStart = String(blanks + 1);
    return [...weekdayNames(month), ...days];
  }

  // src/starter/range.ts
  function setUpRange(root) {
    const find = (selector) => need(root, selector);
    const trigger = find(".range-trigger");
    const [value, panel, presets, dates, month] = [".select-value", ".range-panel", ".range-presets", ".range-dates", ".month"].map(
      (selector) => find(selector)
    );
    const [fromTime, toTime] = [
      "#range-from, .range-dates .form-row:first-child input",
      "#range-to, .range-dates .form-row:last-child input"
    ].map((selector) => find(selector));
    const language = root.closest("[lang]")?.lang || navigator.language;
    const format = (options) => new Intl.DateTimeFormat(language, options);
    const locale = new Intl.Locale(language);
    const firstDay = (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 7;
    const onlyPast = root.dataset.end === "now";
    let start = dayOf(/* @__PURE__ */ new Date());
    let end = start;
    let isChoosingEnd = false;
    let shown = start;
    let focused = start;
    panel.dataset.title = root.querySelector(".label")?.textContent.trim() ?? "";
    const send = (period, from, to, text) => {
      const pressed = root.querySelector(period === "custom" ? ".range-open" : `[data-range-value="${period}"]`);
      for (const option of presets.querySelectorAll(".option")) option.setAttribute("aria-pressed", String(option === pressed));
      value.textContent = text;
      const fields = { period, from: from.toISOString(), to: to.toISOString() };
      for (const [name, text2] of Object.entries(fields)) {
        const field = root.querySelector(`input[type=hidden][name="${name}"]`);
        if (field) field.value = text2;
      }
      panel.hidePopover();
      root.dispatchEvent(new CustomEvent("rangechange", { detail: { period, from, to } }));
    };
    const draw2 = () => {
      const today = dayOf(/* @__PURE__ */ new Date());
      month.replaceChildren(...buildMonth({ shown, start, end, focused, onlyPast, firstDay, format }));
      find(".month-name").textContent = format({ month: "long", year: "numeric" }).format(shown);
      find('[data-month="1"]').disabled = onlyPast && new Date(shown.getFullYear(), shown.getMonth() + 1, 1) > today;
      const short = format({ day: "numeric", month: "short", year: "numeric" });
      find("[data-day=from]").textContent = short.format(start);
      find("[data-day=to]").textContent = short.format(end);
    };
    const show = (view) => {
      presets.hidden = view !== "presets";
      dates.hidden = view !== "dates";
      if (panel.matches(":popover-open")) place(panel, trigger);
    };
    const goTo = (day) => {
      if (onlyPast && day > dayOf(/* @__PURE__ */ new Date())) return;
      focused = day;
      shown = day;
      draw2();
      if (panel.matches(":popover-open")) place(panel, trigger);
      month.querySelector('[tabindex="0"]')?.focus();
    };
    trigger.popoverTargetElement = panel;
    panel.addEventListener("beforetoggle", (event) => {
      const isOpening = event.newState === "open";
      trigger.setAttribute("aria-expanded", String(isOpening));
      if (isOpening) {
        prepare(panel, trigger);
        show("presets");
      }
    });
    panel.addEventListener("toggle", (event) => {
      if (event.newState !== "open") return;
      place(panel, trigger);
      (root.querySelector('.option[aria-pressed="true"]') ?? find(".option")).focus({ preventScroll: true });
    });
    presets.addEventListener("click", (event) => {
      const option = closest(event, ".option");
      if (!option) return;
      if (option.matches(".range-open")) {
        isChoosingEnd = false;
        show("dates");
        goTo(end);
        return;
      }
      const { rangeValue = "" } = option.dataset;
      const { from, to } = periodOf(rangeValue);
      send(rangeValue, from, to, option.textContent.trim());
    });
    presets.addEventListener("keydown", (event) => {
      const step = byKey(event, { ArrowDown: 1, ArrowUp: -1 });
      if (!step) return;
      event.preventDefault();
      const options = [...presets.querySelectorAll(".option")];
      options[indexOfFocused(options) + step]?.focus();
    });
    find(".range-back").addEventListener("click", () => {
      show("presets");
      find(".range-open").focus();
    });
    dates.addEventListener("click", (event) => {
      const step = Number(closest(event, "[data-month]")?.dataset.month ?? 0);
      if (step) {
        shown = new Date(shown.getFullYear(), shown.getMonth() + step, 1);
        const isVisible = focused.getMonth() === shown.getMonth() && focused.getFullYear() === shown.getFullYear();
        if (!isVisible) focused = shown;
        draw2();
      }
      const day = closest(event, ".day");
      if (!day) return;
      const picked = new Date(Number(day.dataset.time));
      if (isChoosingEnd) [start, end] = picked < start ? [picked, start] : [start, picked];
      else start = end = picked;
      isChoosingEnd = !isChoosingEnd;
      goTo(picked);
    });
    month.addEventListener("keydown", (event) => {
      const forward = getComputedStyle(month).direction === "rtl" ? -1 : 1;
      const step = byKey(event, { ArrowRight: forward, ArrowLeft: -forward, ArrowDown: 7, ArrowUp: -7 });
      const months = byKey(event, { PageUp: -1, PageDown: 1 });
      if (!step && !months) return;
      event.preventDefault();
      if (step) return goTo(dayOf(focused, step));
      if (!months) return;
      const last = new Date(focused.getFullYear(), focused.getMonth() + months + 1, 0).getDate();
      goTo(new Date(focused.getFullYear(), focused.getMonth() + months, Math.min(focused.getDate(), last)));
    });
    find(".range-apply").addEventListener("click", () => {
      const at = (day, time) => /* @__PURE__ */ new Date(`${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}T${time}`);
      let [from, to] = [at(start, fromTime.value || "00:00"), at(end, toTime.value || "23:59")];
      if (from > to) [from, to] = [to, from];
      const thisYear = from.getFullYear() === (/* @__PURE__ */ new Date()).getFullYear() && to.getFullYear() === from.getFullYear();
      const isWholeDays = (fromTime.value || "00:00") === "00:00" && (toTime.value || "23:59") === "23:59";
      const text = format({
        day: "numeric",
        month: "short",
        ...!thisYear && { year: "numeric" },
        ...!isWholeDays && { hour: "numeric", minute: "2-digit" }
      });
      const isOneDay = +dayOf(from) === +dayOf(to) && isWholeDays;
      if (isWholeDays) to = endOf(to);
      send("custom", from, to, isOneDay ? text.format(from) : `${text.format(from)} ${root.dataset.to ?? "to"} ${text.format(to)}`);
    });
    follow(panel, trigger);
  }

  // src/starter/tabs.ts
  var DRAG_START2 = 8;
  var TRAVEL = 480;
  var LIFTED = 220;
  function setUpTabs(tabs) {
    const links = [...tabs.querySelectorAll("a")];
    const pill = need(tabs, ".tabs-pill");
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const scrolled = /* @__PURE__ */ new Map();
    const screenOf = (link) => {
      const id = link.getAttribute("href")?.match(/^#(.+)/)?.[1];
      return id ? document.getElementById(id) : null;
    };
    const screens = links.map(screenOf).filter((screen) => screen !== null);
    const middleOf = (element) => {
      const { left, width } = element.getBoundingClientRect();
      return left + width / 2;
    };
    let landing;
    const stopTravel = () => {
      for (const animation of pill.getAnimations()) if (!(animation instanceof CSSTransition)) animation.cancel();
    };
    const travel = (change) => {
      const from = middleOf(pill);
      pill.style.translate = "";
      stopTravel();
      change();
      clearTimeout(landing);
      if (calm.matches) return;
      const distance = from - middleOf(pill);
      if (Math.abs(distance) < 1) return tabs.removeAttribute("data-lifted");
      tabs.dataset.lifted = "";
      const easing = getComputedStyle(tabs).getPropertyValue("--spring").trim() || "ease-out";
      pill.animate({ translate: [`${distance}px 0`, "0 0"] }, { duration: TRAVEL, easing });
      landing = setTimeout(() => tabs.removeAttribute("data-lifted"), LIFTED);
    };
    const show = (screen) => {
      const before = screens.find(({ hidden }) => !hidden);
      if (before) scrolled.set(before, scrollY);
      travel(() => {
        for (const other of screens) other.hidden = other !== screen;
        for (const link of document.querySelectorAll("nav a")) {
          const target = screenOf(link);
          if (!target) continue;
          if (target === screen) link.setAttribute("aria-current", "page");
          else link.removeAttribute("aria-current");
        }
      });
      scrollTo(0, before === screen ? 0 : scrolled.get(screen) ?? 0);
      tabs.dispatchEvent(new CustomEvent("tabchange", { detail: { id: screen.id } }));
    };
    document.addEventListener("click", (event) => {
      const link = closest(event, "a[href^='#']");
      const screen = link instanceof HTMLAnchorElement ? screenOf(link) : null;
      if (!screen || !screens.includes(screen)) return;
      event.preventDefault();
      if (screen.hidden) history.pushState(null, "", `#${screen.id}`);
      show(screen);
    });
    const first = screens.find(({ hidden }) => !hidden);
    const linked = () => screens.find(({ id }) => id === location.hash.slice(1)) ?? first;
    addEventListener("popstate", () => {
      const screen = linked();
      if (screen?.hidden) show(screen);
    });
    let start = null;
    let isDragging = false;
    let under = null;
    tabs.addEventListener("dragstart", (event) => event.preventDefault());
    tabs.addEventListener("pointerdown", ({ clientX }) => {
      start = clientX;
    });
    tabs.addEventListener("pointermove", (event) => {
      if (start === null) return;
      if (!isDragging && Math.abs(event.clientX - start) < DRAG_START2) return;
      if (!isDragging) {
        isDragging = true;
        clearTimeout(landing);
        stopTravel();
        tabs.setPointerCapture(event.pointerId);
        tabs.dataset.lifted = "";
      }
      const [first2, last] = [middleOf(links[0]), middleOf(links[links.length - 1])];
      const current = links.find((link) => link.getAttribute("aria-current") === "page") ?? links[0];
      const at = Math.min(Math.max(event.clientX, first2), last);
      pill.style.translate = `${at - middleOf(current)}px 0`;
      const next = links.reduce((best, link) => Math.abs(middleOf(link) - at) < Math.abs(middleOf(best) - at) ? link : best);
      if (next !== (under ?? current)) haptic("tick");
      under = next;
    });
    const finish = (event) => {
      const wasDragging = isDragging;
      start = null;
      isDragging = false;
      under = null;
      if (!wasDragging) return;
      const away = (link) => Math.abs(middleOf(link) - middleOf(pill));
      const nearest = links.reduce((best, link) => away(link) < away(best) ? link : best);
      const isChosen = nearest.getAttribute("aria-current") === "page";
      if (event.type === "pointerup" && !isChosen) nearest.click();
      else travel(() => {
      });
    };
    tabs.addEventListener("pointerup", finish);
    tabs.addEventListener("pointercancel", finish);
    if (!screens.length) return;
    history.scrollRestoration = "manual";
    const opened = linked();
    if (opened?.hidden) show(opened);
    const toTop = () => scrollTo({ top: 0, behavior: "instant" });
    if (document.readyState === "complete") toTop();
    else addEventListener("load", () => requestAnimationFrame(toTop), { once: true });
  }

  // src/starter/tip.ts
  var WAIT = 450;
  var STAY = 120;
  var GAP2 = 8;
  var EDGE2 = 12;
  function setUpTips() {
    const tip = document.createElement("div");
    tip.className = "tip";
    tip.popover = "manual";
    tip.setAttribute("role", "tooltip");
    document.body.append(tip);
    let owner = null;
    let timer;
    const show = (target) => {
      clearTimeout(timer);
      if (!target.isConnected) return;
      owner = target;
      tip.textContent = target.dataset.tip ?? "";
      if (!tip.matches(":popover-open")) tip.showPopover();
      place2(tip, target);
    };
    const hide = () => {
      clearTimeout(timer);
      owner = null;
      if (tip.matches(":popover-open")) tip.hidePopover();
    };
    document.addEventListener("pointerover", (event) => {
      if (event.pointerType !== "mouse") return;
      const target = closest(event, "[data-tip]");
      if (target === owner && target) return clearTimeout(timer);
      if (event.target === tip) return clearTimeout(timer);
      clearTimeout(timer);
      if (target) timer = setTimeout(() => show(target), owner ? 0 : WAIT);
      else if (owner) timer = setTimeout(hide, STAY);
    });
    document.addEventListener("focusin", (event) => {
      const target = closest(event, "[data-tip]");
      if (target?.matches(":focus-visible")) show(target);
    });
    document.addEventListener("focusout", hide);
    document.addEventListener("scroll", hide, { capture: true, passive: true });
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape" || !owner) return;
        event.preventDefault();
        hide();
      },
      true
    );
    document.addEventListener("click", (event) => {
      const word = closest(event, ".term[data-tip]");
      if (word) show(word);
      else hide();
    });
    for (const target of document.querySelectorAll("[data-tip]")) {
      if (target.getAttribute("aria-label") !== target.dataset.tip) target.setAttribute("aria-description", target.dataset.tip ?? "");
    }
  }
  function place2(tip, target) {
    const box = target.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = tip;
    const canFitBeside = target.closest("nav") !== null && box.right + GAP2 + width < innerWidth - EDGE2;
    const middle = box.left + box.width / 2 - width / 2;
    const left = canFitBeside ? box.right + GAP2 : Math.min(Math.max(middle, EDGE2), innerWidth - width - EDGE2);
    const above = box.top - height - GAP2;
    const top = canFitBeside ? box.top + (box.height - height) / 2 : above > EDGE2 ? above : box.bottom + GAP2;
    tip.style.translate = `${Math.round(left)}px ${Math.round(top)}px`;
    tip.style.inset = "0 auto auto 0";
  }

  // src/starter/add-menu.ts
  var HAS_MOUSE = matchMedia("(hover: hover)");
  var IS_NARROW = matchMedia("(max-width: 767px)");
  var MEDIA = /^(image|video)\/|^\.(jpe?g|png|webp|gif|heic|avif|mp4|mov)$/i;
  function setUpAddMenu(root, input, add) {
    const trigger = root.querySelector("[data-add]");
    const menu = root.querySelector(".add-menu");
    if (!trigger || !menu) return;
    const kinds = input.accept.split(",").map((kind) => kind.trim()).filter(Boolean);
    const media = kinds.length ? kinds.filter((kind) => MEDIA.test(kind)) : ["image/*", "video/*"];
    const others = kinds.filter((kind) => !MEDIA.test(kind));
    const accepts = {
      camera: media.includes("image/*") ? "image/*" : media.join(),
      photos: media.join(),
      files: others.join() || input.accept
    };
    const items = [...menu.querySelectorAll("[role^='menuitem']")];
    const extra = items.filter((item) => !item.dataset.source);
    for (const item of items) item.hidden = !extra.includes(item) && item.dataset.source !== "files" && !media.length;
    const picker = document.createElement("input");
    picker.type = "file";
    picker.hidden = true;
    picker.addEventListener("change", () => {
      add([...picker.files ?? []]);
      picker.value = "";
    });
    root.append(picker);
    trigger.popoverTargetElement = menu;
    trigger.setAttribute("aria-haspopup", "menu");
    menu.addEventListener("beforetoggle", (event) => {
      if (event.newState !== "open") return;
      const hasExtra = IS_NARROW.matches && extra.length > 0;
      if (!hasExtra && (HAS_MOUSE.matches || !media.length)) {
        event.preventDefault();
        input.click();
        return;
      }
      const box = trigger.getBoundingClientRect();
      const isBelow = box.top < innerHeight / 2;
      const isAtEnd = box.left + box.width / 2 > innerWidth / 2;
      menu.style.inset = `${isBelow ? `${box.bottom + GAP}px` : "auto"} ${isAtEnd ? `${document.documentElement.clientWidth - box.right}px` : "auto"} ${isBelow ? "auto" : `${innerHeight - box.top + GAP}px`} ${isAtEnd ? "auto" : `${box.left}px`}`;
      menu.style.transformOrigin = `${isAtEnd ? "calc(100% - 22px)" : "22px"} ${isBelow ? "-22px" : "calc(100% + 22px)"}`;
    });
    menu.addEventListener("click", (event) => {
      const source = closest(event, "[data-source]")?.dataset.source;
      if (!source) return;
      menu.hidePopover();
      picker.accept = accepts[source];
      picker.multiple = input.multiple && source !== "camera";
      picker.toggleAttribute("capture", source === "camera");
      picker.click();
    });
    menu.addEventListener("keydown", (event) => {
      const shown = items.filter((item) => !item.hidden);
      const now = indexOfFocused(shown);
      const target = byKey(event, { ArrowDown: now + 1, ArrowUp: now < 0 ? shown.length - 1 : now - 1, Home: 0, End: shown.length - 1 });
      if (target === void 0) return;
      event.preventDefault();
      shown[(target + shown.length) % shown.length].focus();
    });
    menu.addEventListener(
      "toggle",
      (event) => event.newState === "open" && items.find((item) => !item.hidden)?.focus({ focusVisible: trigger.matches(":focus-visible") })
    );
  }

  // src/starter/file-rules.ts
  var sizeOf = (bytes) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  function isAccepted(file, accept) {
    const kinds = accept.split(",").map((kind) => kind.trim().toLowerCase()).filter(Boolean);
    if (!kinds.length) return true;
    const [name, type] = [file.name.toLowerCase(), file.type.toLowerCase()];
    return kinds.some(
      (kind) => kind.startsWith(".") ? name.endsWith(kind) : kind.endsWith("/*") ? type.startsWith(kind.slice(0, -1)) : type === kind
    );
  }

  // src/starter/upload.ts
  function setUpUpload(root) {
    const input = need(root, "input[type=file]");
    const list = need(root, ".files");
    const note = need(root, "[role=status]");
    const template = need(root, "template");
    const maxSize = Number(root.dataset.maxMb || Infinity) * 1024 * 1024;
    let chosen = [];
    const save = () => {
      const data = new DataTransfer();
      for (const file of chosen) data.items.add(file);
      input.files = data.files;
      list.hidden = !list.children.length;
    };
    const say = (text, isError = false) => {
      note.textContent = text;
      note.classList.toggle("error", isError);
    };
    const addRow = (file) => {
      const row = need(template.content, "*").cloneNode(true);
      const info = need(row, ".file-info");
      const remove = need(row, "button");
      need(row, ".file-name").textContent = file.name;
      info.textContent = sizeOf(file.size);
      remove.setAttribute("aria-label", `Remove ${file.name}`);
      if (/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)) {
        const picture = new Image();
        picture.alt = "";
        picture.onload = () => URL.revokeObjectURL(picture.src);
        picture.src = URL.createObjectURL(file);
        need(row, ".file-picture").replaceChildren(picture);
      }
      remove.addEventListener("click", () => {
        chosen = chosen.filter((item) => item !== file);
        row.remove();
        save();
        say(`${file.name} removed`);
        (input.closest(".drop")?.offsetParent ? input : root.querySelector("[data-add]") ?? input).focus({
          focusVisible: false
        });
        root.dispatchEvent(new CustomEvent("fileremoved", { detail: file }));
      });
      list.append(row);
      const bar = document.createElement("progress");
      return {
        file,
        progress(part) {
          bar.max = 1;
          bar.value = part;
          bar.setAttribute("aria-label", `Uploading ${file.name}`);
          if (!bar.isConnected) row.append(bar);
        },
        done() {
          bar.remove();
        },
        fail(message) {
          bar.remove();
          row.dataset.failed = "";
          info.textContent = message;
        }
      };
    };
    const add = (files) => {
      const problems = [];
      const added = [];
      for (const file of input.multiple ? files : files.slice(0, 1)) {
        if (!isAccepted(file, input.accept)) problems.push(`${file.name} is not a supported type`);
        else if (file.size > maxSize) problems.push(`${file.name} is over ${root.dataset.maxMb} MB`);
        else if (!chosen.some(({ name, size, lastModified }) => name === file.name && size === file.size && lastModified === file.lastModified))
          added.push(file);
      }
      if (!input.multiple && added.length) {
        chosen = [];
        list.replaceChildren();
      }
      chosen.push(...added);
      const rows = added.map(addRow);
      save();
      say(problems.length > 1 ? `${problems.length} files were not added` : problems[0] ?? "", problems.length > 0);
      if (rows.length) root.dispatchEvent(new CustomEvent("filesadded", { detail: rows }));
    };
    input.addEventListener("change", () => add([...input.files ?? []]));
    setUpAddMenu(root, input, add);
    const filesIn = (event) => event.dataTransfer?.types.includes("Files") && !input.disabled ? event.dataTransfer : null;
    const stop = () => delete root.dataset.drag;
    addEventListener("dragover", (event) => {
      const data = filesIn(event);
      if (!data) return;
      event.preventDefault();
      const isOver = Boolean(closest(event, ".drop")) && !isOutside(event, root);
      data.dropEffect = isOver ? "copy" : "none";
      root.dataset.drag = isOver ? "over" : "ready";
    });
    addEventListener("dragleave", (event) => !event.relatedTarget && stop());
    addEventListener("drop", (event) => {
      const data = filesIn(event);
      if (!data) return;
      event.preventDefault();
      stop();
      if (isOutside(event, need(root, ".drop"))) return;
      const isFolder = [...data.items].map((item) => item.webkitGetAsEntry?.()?.isDirectory);
      const files = [...data.files].filter((_, index) => !isFolder[index]);
      if (files.length) add(files);
      else say("Folders cannot be added, choose the files inside", true);
    });
  }

  // src/starter/index.ts
  /*! Behavior for starter.css: dropdowns, sheets and menus. No dependencies.
  <button data-open="id">   opens the <dialog id="id">
  <dialog class="panel">    a panel at the side for the details of a row. The row that opened it stays marked, see examples/tickets.html
  <button data-close>       closes the dialog it is in
  <button data-go="name">   shows <section data-screen="name"> in the same sheet
  <button data-tip="words">  a hint on hover and keyboard focus. With class="term" it also opens by pressing, for phones
  haptic("success")          a vibration at the moment something happened: tick, press, success or error. <html data-haptics="off"> stops it
  <div data-select>         a dropdown, see the markup in example.html. With more than 8 options it gets a search field
  createLiveFields(host, { fields, saved, onChange })   dropdowns that fill themselves from a connected service, see starter.d.ts
  <div data-range>          a time range, see the markup in example.html. It sends "rangechange" with { period, from, to }
  <div data-upload>         files by pressing or dropping, see the markup in example.html
    <button data-add> inside it opens a small menu with Camera, Photos and Files. On a computer it opens the file picker.
    The files stay in the input, so a normal form sends them. To upload right away, listen on the element:
    upload.addEventListener("filesadded", ({ detail }) => detail.forEach(({ file, progress, done, fail }) => ...)) */
  document.querySelectorAll("[data-select]").forEach(setUpSelect);
  document.querySelectorAll("[data-range]").forEach(setUpRange);
  document.querySelectorAll("[data-upload]").forEach(setUpUpload);
  document.querySelectorAll(".tabs").forEach(setUpTabs);
  document.querySelectorAll("dialog").forEach(setUpDialog);
  if (document.querySelector("[data-tip]")) setUpTips();
  for (const input of document.querySelectorAll("input[role='switch']")) input.setAttribute("switch", "");
  document.addEventListener("change", ({ target }) => {
    if (target instanceof HTMLInputElement && target.matches("[role='switch']")) haptic("tick");
  });
  Object.assign(window, { haptic, createLiveFields });
  document.addEventListener("click", (event) => {
    const opener = closest(event, "[data-open]");
    const id = opener?.dataset.open;
    const next = id ? document.getElementById(id) : null;
    if (!(next instanceof HTMLDialogElement) || next.open) return;
    for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
    if (next.matches(".panel")) {
      for (const other of document.querySelectorAll(`[data-open="${id}"][aria-current]`)) other.removeAttribute("aria-current");
      opener?.setAttribute("aria-current", "true");
    }
    next.showModal();
  });
})();
