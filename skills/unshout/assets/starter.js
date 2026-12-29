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

  // src/starter/screens.ts
  function setUpScreens(dialog) {
    const screens = [...dialog.querySelectorAll("[data-screen]")];
    if (screens.length < 2) return;
    const show = (name) => {
      for (const screen of screens) screen.hidden = screen.dataset.screen !== name;
    };
    let opener = null;
    dialog.addEventListener("click", (event) => {
      const link = closest(event, "[data-go]");
      if (!link) return;
      const isBack = Boolean(link.closest(".screen-top"));
      dialog.dataset.moved = isBack ? "back" : "in";
      show(link.dataset.go);
      dialog.scrollTop = 0;
      if (isBack) opener?.focus();
      else dialog.querySelector("[data-screen]:not([hidden]) .screen-top button")?.focus();
      opener = isBack ? null : link;
    });
    dialog.addEventListener("close", () => {
      delete dialog.dataset.moved;
      show(screens[0].dataset.screen);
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
      if (isDragging) dialog.style.setProperty("--drag", `${Math.max(0, along) * (isDown ? 1 : -1)}px`);
    });
    area.addEventListener("pointerup", finish);
    area.addEventListener("pointercancel", finish);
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

  // src/starter/place.ts
  var PHONE = matchMedia("(max-width: 767px)");
  var GAP = 8;
  var EDGE = 12;
  var PANEL_INSET = 19;
  var RANGE_WIDTH = 340;
  function place(panel, trigger) {
    panel.style.cssText = "";
    if (PHONE.matches && !panel.hasAttribute("data-attached")) return;
    const box = trigger.getBoundingClientRect();
    const inRow = trigger.closest(".form-row");
    const inset = inRow ? need(panel, ".option-label").getBoundingClientRect().left - panel.getBoundingClientRect().left : 0;
    const least = panel.matches(".range-panel") ? RANGE_WIDTH : 0;
    const width = Math.max(least, box.width + inset + (inRow ? PANEL_INSET : 0));
    panel.style.width = `${width}px`;
    const height = panel.offsetHeight;
    const fitsBelow = box.bottom + GAP + height + EDGE <= innerHeight;
    const top = fitsBelow ? box.bottom + GAP : Math.max(EDGE, box.top - GAP - height);
    panel.style.left = `${Math.min(Math.max(EDGE, box.left - inset), innerWidth - width - EDGE)}px`;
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
    const draw = () => {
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
      draw();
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
        draw();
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
    const move = (event) => {
      const now = indexOfFocused(enabled);
      const last = enabled.length - 1;
      const target = byKey(event, { ArrowDown: Math.min(now + 1, last), ArrowUp: Math.max(now - 1, 0), Home: 0, End: last });
      if (target !== void 0) {
        event.preventDefault();
        enabled[target]?.focus();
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
      if (panel.contains(document.activeElement)) return;
      place(panel, trigger);
      (enabled.find((option) => option.getAttribute("aria-selected") === "true") ?? enabled[0])?.focus({ preventScroll: PHONE.matches });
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
      history.replaceState(null, "", `#${screen.id}`);
      show(screen);
    });
    let start = null;
    let isDragging = false;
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
      const [first, last] = [middleOf(links[0]), middleOf(links[links.length - 1])];
      const current = links.find((link) => link.getAttribute("aria-current") === "page") ?? links[0];
      const at = Math.min(Math.max(event.clientX, first), last);
      pill.style.translate = `${at - middleOf(current)}px 0`;
    });
    const finish = (event) => {
      const wasDragging = isDragging;
      start = null;
      isDragging = false;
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
    const linked = screens.find(({ id }) => id === location.hash.slice(1));
    if (linked?.hidden) show(linked);
  }

  // src/starter/add-menu.ts
  var HAS_MOUSE = matchMedia("(hover: hover)");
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
    const items = [...menu.querySelectorAll("[data-source]")];
    for (const item of items) item.hidden = item.dataset.source !== "files" && !media.length;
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
      if (HAS_MOUSE.matches || !media.length) {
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
  <button data-close>       closes the dialog it is in
  <button data-go="name">   shows <section data-screen="name"> in the same sheet
  <div data-select>         a dropdown, see the markup in example.html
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
  document.addEventListener("click", (event) => {
    const id = closest(event, "[data-open]")?.dataset.open;
    const next = id ? document.getElementById(id) : null;
    if (!(next instanceof HTMLDialogElement) || next.open) return;
    for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
    next.showModal();
  });
})();
