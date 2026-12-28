// Behavior for starter.css: dropdowns, sheets and menus. No dependencies.
// <button data-open="id">   opens the <dialog id="id">
// <button data-close>       closes the dialog it is in
// <button data-go="name">   shows <section data-screen="name"> in the same sheet
// <div data-select>         a dropdown, see the markup in example.html
// <div data-range>          a time range, see the markup in example.html. It sends "rangechange" with { period, from, to }
// <div data-upload>         files by pressing or dropping, see the markup in example.html
//   <button data-add> inside it opens a small menu with Camera, Photos and Files. On a computer it opens the file picker.
//   The files stay in the input, so a normal form sends them. To upload right away, listen on the element:
//   upload.addEventListener("filesadded", ({ detail }) => detail.forEach(({ file, progress, done, fail }) => ...))

const PHONE = matchMedia("(max-width: 767px)");
const HAS_MOUSE = matchMedia("(hover: hover)");
const GAP = 8;
const EDGE = 12;
const PANEL_INSET = 19; // border, panel padding and option padding
const RANGE_WIDTH = 340;
const CLOSE_DISTANCE = 0.3; // part of the sheet's height
const CLOSE_SPEED = 0.5; // pixels per millisecond

function place(panel, trigger) {
  panel.style.cssText = "";
  if (PHONE.matches && !panel.hasAttribute("data-attached")) return;
  const box = trigger.getBoundingClientRect();
  // In a form card the options line up with the value. A separate field lines up with its own border.
  const inRow = trigger.closest(".form-row");
  const label = panel.querySelector(".option-label");
  const inset = inRow ? label.getBoundingClientRect().left - panel.getBoundingClientRect().left : 0;
  const least = panel.matches(".range-panel") ? RANGE_WIDTH : 0;
  const width = Math.max(least, box.width + inset + (inRow ? PANEL_INSET : 0));
  panel.style.width = `${width}px`;
  const height = panel.offsetHeight;
  const fitsBelow = box.bottom + GAP + height + EDGE <= innerHeight;
  const top = fitsBelow ? box.bottom + GAP : Math.max(EDGE, box.top - GAP - height);
  panel.style.left = `${Math.min(Math.max(EDGE, box.left - inset), innerWidth - width - EDGE)}px`;
  panel.style.top = `${top}px`;
}

// The browser reports an open panel one frame late. Until place() runs, keep it unseen, so it never flashes in the corner.
function prepare(panel, trigger) {
  panel.toggleAttribute("data-attached", Boolean(trigger.closest("dialog"))); // in a popup the list stays at its field (A33)
  if (!PHONE.matches || panel.hasAttribute("data-attached")) panel.style.visibility = "hidden";
}

const labelOf = (option) => option.querySelector(".option-label").textContent.trim();

function setUpSelect(root) {
  const trigger = root.querySelector(".select-trigger");
  const value = root.querySelector(".select-value");
  const field = root.querySelector("input[type=hidden]");
  const panel = root.querySelector(".select-panel");
  const options = [...panel.querySelectorAll(".option")];
  const enabled = options.filter((option) => option.getAttribute("aria-disabled") !== "true");
  panel.dataset.title = root.querySelector(".label")?.textContent.trim() ?? "";
  let typed = "";
  let typedAt = 0;

  const choose = (option) => {
    if (!enabled.includes(option)) return;
    options.forEach((item) => item.setAttribute("aria-selected", String(item === option)));
    value.textContent = labelOf(option);
    if (field) {
      field.value = option.dataset.value ?? value.textContent;
      field.dispatchEvent(new Event("change", { bubbles: true }));
    }
    panel.hidePopover();
  };

  const move = (event) => {
    const now = enabled.indexOf(document.activeElement);
    const last = enabled.length - 1;
    const target = { ArrowDown: Math.min(now + 1, last), ArrowUp: Math.max(now - 1, 0), Home: 0, End: last }[event.key];
    if (target !== undefined) {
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

  options.forEach((option) => (option.tabIndex = -1));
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
  panel.addEventListener("click", (event) => choose(event.target.closest(".option")));
  addEventListener("resize", () => panel.matches(":popover-open") && place(panel, trigger));
  addEventListener("scroll", (event) => !panel.contains(event.target) && panel.matches(":popover-open") && place(panel, trigger), true);
}

// Screens inside one sheet: a deeper screen replaces the current one, so no popup opens on a popup (A33).
function setUpScreens(dialog) {
  const screens = [...dialog.querySelectorAll("[data-screen]")];
  if (screens.length < 2) return;
  const show = (name) => screens.forEach((screen) => (screen.hidden = screen.dataset.screen !== name));
  let opener = null;
  dialog.addEventListener("click", (event) => {
    const link = event.target.closest("[data-go]");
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

function setUpDialog(dialog) {
  setUpScreens(dialog);
  dialog.addEventListener("click", (event) => {
    if (event.target.closest("[data-close]")) return dialog.close();
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) dialog.close();
  });

  const handle = dialog.querySelector(".handle");
  if (!handle) return;
  let start = null;
  const finish = (event) => {
    if (!start) return;
    const distance = event.clientY - start.y;
    const speed = distance / Math.max(1, event.timeStamp - start.time);
    start = null;
    delete dialog.dataset.dragging;
    dialog.style.removeProperty("--drag");
    const shouldClose = distance > dialog.offsetHeight * CLOSE_DISTANCE || (distance > 20 && speed > CLOSE_SPEED);
    if (event.type === "pointerup" && shouldClose) dialog.close();
  };
  handle.addEventListener("pointerdown", (event) => {
    start = { y: event.clientY, time: event.timeStamp };
    handle.setPointerCapture(event.pointerId);
    dialog.dataset.dragging = "";
  });
  handle.addEventListener("pointermove", (event) => {
    if (start) dialog.style.setProperty("--drag", `${Math.max(0, event.clientY - start.y)}px`);
  });
  handle.addEventListener("pointerup", finish);
  handle.addEventListener("pointercancel", finish);
}

const dayOf = (date, move = 0) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + move);
const endOf = (day) => new Date(dayOf(day, 1) - 1);

// Show four or five rows that fit the data (A36). Any length works as a value.
// A period that ends now, such as "5m", "1h" or "7d" (days include today), or a named one.
function periodOf(name, now = new Date()) {
  if (name === "today") return { from: dayOf(now), to: now };
  if (name === "yesterday") return { from: dayOf(now, -1), to: endOf(dayOf(now, -1)) };
  if (name === "month") return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
  const [, amount, unit] = /^(\d+)([mhd])$/.exec(name);
  if (unit === "d") return { from: dayOf(now, 1 - amount), to: now };
  return { from: new Date(now - amount * (unit === "h" ? 3_600_000 : 60_000)), to: now };
}

function setUpRange(root) {
  const find = (selector) => root.querySelector(selector);
  const [trigger, value, panel, presets, dates, month] = [".select-trigger", ".select-value", ".range-panel", ".range-presets", ".range-dates", ".month"].map(find);
  const [fromTime, toTime] = ["#range-from", "#range-to"].map((id) => find(id) ?? find(`.form-row:${id.endsWith("from") ? "first" : "last"}-child input`));
  const language = root.closest("[lang]")?.lang || navigator.language;
  const format = (options) => new Intl.DateTimeFormat(language, options);
  const locale = new Intl.Locale(language);
  const firstDay = (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 7;
  const onlyPast = root.dataset.end === "now";
  let start = dayOf(new Date());
  let end = start;
  let isChoosingEnd = false;
  let shown = start;
  let focused = start;

  panel.dataset.title = find(".label")?.textContent.trim() ?? "";

  const send = (period, from, to, text) => {
    const pressed = period === "custom" ? find(".range-open") : find(`[data-range-value="${period}"]`);
    presets.querySelectorAll(".option").forEach((option) => option.setAttribute("aria-pressed", String(option === pressed)));
    value.textContent = text;
    const fields = { period, from: from.toISOString(), to: to.toISOString() };
    for (const [name, text] of Object.entries(fields)) {
      const field = find(`input[type=hidden][name="${name}"]`);
      if (field) field.value = text;
    }
    panel.hidePopover();
    root.dispatchEvent(new CustomEvent("rangechange", { detail: { period, from, to } }));
  };

  const draw = () => {
    const today = dayOf(new Date());
    const first = new Date(shown.getFullYear(), shown.getMonth(), 1);
    const blanks = (first.getDay() - (firstDay % 7) + 7) % 7;
    const count = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
    const nodes = Array.from({ length: 7 }, (_, index) => {
      const name = document.createElement("span");
      name.className = "weekday";
      name.setAttribute("aria-hidden", "true");
      name.textContent = format({ weekday: "narrow" }).format(new Date(2024, 0, (firstDay % 7) + 7 + index));
      return name;
    });
    for (let number = 1; number <= count; number++) {
      const day = new Date(first.getFullYear(), first.getMonth(), number);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "day";
      button.textContent = format({ day: "numeric" }).format(day).replace(/\D+$/, "") || number;
      button.setAttribute("aria-label", format({ dateStyle: "full" }).format(day));
      button.setAttribute("aria-pressed", String(+day === +start || +day === +end));
      button.disabled = onlyPast && day > today;
      button.tabIndex = +day === +focused ? 0 : -1;
      button.dataset.time = String(+day);
      if (+day === +today) button.setAttribute("aria-current", "date");
      if (start < end && day >= start && day <= end) button.dataset.band = +day === +start ? "start" : +day === +end ? "end" : "middle";
      const column = (blanks + number - 1) % 7;
      if (column === 0 || column === 6) button.dataset.edge = column === 0 ? "start" : "end";
      if (number === 1) button.style.gridColumnStart = String(blanks + 1);
      nodes.push(button);
    }
    month.replaceChildren(...nodes);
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
    if (onlyPast && day > dayOf(new Date())) return;
    focused = day;
    shown = day;
    draw();
    if (panel.matches(":popover-open")) place(panel, trigger); // months differ in height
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
    (find('.option[aria-pressed="true"]') ?? find(".option")).focus({ preventScroll: true });
  });
  presets.addEventListener("click", (event) => {
    const option = event.target.closest(".option");
    if (!option) return;
    if (option.matches(".range-open")) {
      isChoosingEnd = false;
      show("dates");
      goTo(end);
      return;
    }
    const { from, to } = periodOf(option.dataset.rangeValue);
    send(option.dataset.rangeValue, from, to, option.textContent.trim());
  });
  presets.addEventListener("keydown", (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const options = [...presets.querySelectorAll(".option")];
    options[options.indexOf(document.activeElement) + step]?.focus();
  });
  find(".range-back").addEventListener("click", () => {
    show("presets");
    find(".range-open").focus();
  });
  dates.addEventListener("click", (event) => {
    const step = Number(event.target.closest("[data-month]")?.dataset.month ?? 0);
    if (step) {
      shown = new Date(shown.getFullYear(), shown.getMonth() + step, 1);
      const isVisible = focused.getMonth() === shown.getMonth() && focused.getFullYear() === shown.getFullYear();
      if (!isVisible) focused = shown;
      draw();
    }
    const day = event.target.closest(".day");
    if (!day) return;
    const picked = new Date(Number(day.dataset.time));
    if (isChoosingEnd) [start, end] = picked < start ? [picked, start] : [start, picked];
    else start = end = picked;
    isChoosingEnd = !isChoosingEnd;
    goTo(picked);
  });
  month.addEventListener("keydown", (event) => {
    const forward = getComputedStyle(month).direction === "rtl" ? -1 : 1;
    const step = { ArrowRight: forward, ArrowLeft: -forward, ArrowDown: 7, ArrowUp: -7 }[event.key];
    const months = { PageUp: -1, PageDown: 1 }[event.key];
    if (!step && !months) return;
    event.preventDefault();
    if (step) return goTo(dayOf(focused, step));
    const last = new Date(focused.getFullYear(), focused.getMonth() + months + 1, 0).getDate();
    goTo(new Date(focused.getFullYear(), focused.getMonth() + months, Math.min(focused.getDate(), last)));
  });
  find(".range-apply").addEventListener("click", () => {
    const at = (day, time) => new Date(`${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}T${time}`);
    let [from, to] = [at(start, fromTime.value || "00:00"), at(end, toTime.value || "23:59")];
    if (from > to) [from, to] = [to, from];
    const thisYear = from.getFullYear() === new Date().getFullYear() && to.getFullYear() === from.getFullYear();
    const isWholeDays = (fromTime.value || "00:00") === "00:00" && (toTime.value || "23:59") === "23:59";
    const text = format({ day: "numeric", month: "short", ...(!thisYear && { year: "numeric" }), ...(!isWholeDays && { hour: "numeric", minute: "2-digit" }) });
    const isOneDay = +dayOf(from) === +dayOf(to) && isWholeDays;
    if (isWholeDays) to = endOf(to);
    send("custom", from, to, isOneDay ? text.format(from) : `${text.format(from)} ${root.dataset.to ?? "to"} ${text.format(to)}`);
  });
  addEventListener("resize", () => panel.matches(":popover-open") && place(panel, trigger));
  addEventListener("scroll", (event) => !panel.contains(event.target) && panel.matches(":popover-open") && place(panel, trigger), true);
}

const sizeOf = (bytes) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

function isAccepted(file, accept) {
  const kinds = accept.split(",").map((kind) => kind.trim().toLowerCase()).filter(Boolean);
  if (!kinds.length) return true;
  const [name, type] = [file.name.toLowerCase(), file.type.toLowerCase()];
  return kinds.some((kind) => (kind.startsWith(".") ? name.endsWith(kind) : kind.endsWith("/*") ? type.startsWith(kind.slice(0, -1)) : type === kind));
}

const MEDIA = /^(image|video)\/|^\.(jpe?g|png|webp|gif|heic|avif|mp4|mov)$/i;

// The plus button. It returns nothing: chosen files go to add().
function setUpAddMenu(root, input, add) {
  const trigger = root.querySelector("[data-add]");
  const menu = root.querySelector(".add-menu");
  if (!trigger || !menu) return;
  const kinds = input.accept.split(",").map((kind) => kind.trim()).filter(Boolean);
  const media = kinds.length ? kinds.filter((kind) => MEDIA.test(kind)) : ["image/*", "video/*"];
  const others = kinds.filter((kind) => !MEDIA.test(kind));
  const accepts = { camera: media.includes("image/*") ? "image/*" : media.join(), photos: media.join(), files: others.join() || input.accept };
  const items = [...menu.querySelectorAll("[data-source]")];
  for (const item of items) item.hidden = item.dataset.source !== "files" && !media.length;

  // Its own picker, so choosing here never replaces the files that were already added.
  const picker = document.createElement("input");
  picker.type = "file";
  picker.hidden = true;
  picker.addEventListener("change", () => {
    add([...picker.files]);
    picker.value = "";
  });
  root.append(picker);

  trigger.popoverTargetElement = menu;
  trigger.setAttribute("aria-haspopup", "menu");
  menu.addEventListener("beforetoggle", (event) => {
    if (event.newState !== "open") return;
    if (HAS_MOUSE.matches || !media.length) {
      event.preventDefault(); // a computer has one place to choose from, so there is no menu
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
    const source = event.target.closest("[data-source]")?.dataset.source;
    if (!source) return;
    menu.hidePopover();
    picker.accept = accepts[source];
    picker.multiple = input.multiple && source !== "camera";
    picker.toggleAttribute("capture", source === "camera");
    picker.click();
  });
  menu.addEventListener("keydown", (event) => {
    const shown = items.filter((item) => !item.hidden);
    const now = shown.indexOf(document.activeElement);
    const target = { ArrowDown: now + 1, ArrowUp: now < 0 ? shown.length - 1 : now - 1, Home: 0, End: shown.length - 1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    shown[(target + shown.length) % shown.length].focus();
  });
  menu.addEventListener("toggle", (event) => event.newState === "open" && items.find((item) => !item.hidden).focus({ focusVisible: trigger.matches(":focus-visible") }));
}

function setUpUpload(root) {
  const input = root.querySelector("input[type=file]");
  const list = root.querySelector(".files");
  const note = root.querySelector("[role=status]");
  const template = root.querySelector("template");
  const maxSize = Number(root.dataset.maxMb || Infinity) * 1024 * 1024;
  let chosen = [];

  // The input keeps every chosen file, however it arrived.
  const save = () => {
    const data = new DataTransfer();
    chosen.forEach((file) => data.items.add(file));
    input.files = data.files;
    list.hidden = !list.children.length;
  };
  const say = (text, isError = false) => {
    note.textContent = text;
    note.classList.toggle("error", isError);
  };

  const addRow = (file) => {
    const row = template.content.firstElementChild.cloneNode(true);
    const info = row.querySelector(".file-info");
    const remove = row.querySelector("button");
    row.querySelector(".file-name").textContent = file.name;
    info.textContent = sizeOf(file.size);
    remove.setAttribute("aria-label", `Remove ${file.name}`);
    if (/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)) {
      const picture = new Image();
      picture.alt = "";
      picture.onload = () => URL.revokeObjectURL(picture.src);
      picture.src = URL.createObjectURL(file);
      row.querySelector(".file-picture").replaceChildren(picture);
    }
    remove.addEventListener("click", () => {
      chosen = chosen.filter((item) => item !== file);
      row.remove();
      save();
      say(`${file.name} removed`);
      (input.closest(".drop")?.offsetParent ? input : (root.querySelector("[data-add]") ?? input)).focus({ focusVisible: false });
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
      },
    };
  };

  const add = (files) => {
    const problems = [];
    const added = [];
    for (const file of input.multiple ? files : files.slice(0, 1)) {
      if (!isAccepted(file, input.accept)) problems.push(`${file.name} is not a supported type`);
      else if (file.size > maxSize) problems.push(`${file.name} is over ${root.dataset.maxMb} MB`);
      else if (!chosen.some(({ name, size, lastModified }) => name === file.name && size === file.size && lastModified === file.lastModified)) added.push(file);
    }
    if (!input.multiple && added.length) {
      chosen = [];
      list.replaceChildren();
    }
    chosen.push(...added);
    const rows = added.map(addRow);
    save();
    say(problems.length > 1 ? `${problems.length} files were not added` : (problems[0] ?? ""), problems.length > 0);
    if (rows.length) root.dispatchEvent(new CustomEvent("filesadded", { detail: rows }));
  };

  input.addEventListener("change", () => add([...input.files]));
  setUpAddMenu(root, input, add);

  const hasFiles = (event) => event.dataTransfer?.types.includes("Files") && !input.disabled;
  const stop = () => delete root.dataset.drag;
  addEventListener("dragover", (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault(); // a file that misses the field must not replace the page
    const isOver = Boolean(event.target.closest?.(".drop") && root.contains(event.target));
    event.dataTransfer.dropEffect = isOver ? "copy" : "none";
    root.dataset.drag = isOver ? "over" : "ready";
  });
  addEventListener("dragleave", (event) => !event.relatedTarget && stop());
  addEventListener("drop", (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    stop();
    if (!root.querySelector(".drop").contains(event.target)) return;
    const isFolder = [...event.dataTransfer.items].map((item) => item.webkitGetAsEntry?.()?.isDirectory);
    const files = [...event.dataTransfer.files].filter((_, index) => !isFolder[index]);
    if (files.length) add(files);
    else say("Folders cannot be added, choose the files inside", true);
  });
}

document.querySelectorAll("[data-select]").forEach(setUpSelect);
document.querySelectorAll("[data-range]").forEach(setUpRange);
document.querySelectorAll("[data-upload]").forEach(setUpUpload);
document.querySelectorAll("dialog").forEach(setUpDialog);
document.addEventListener("click", (event) => {
  const opener = event.target.closest("[data-open]");
  const next = opener && document.getElementById(opener.dataset.open);
  if (!next || next.open) return;
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close()); // one popup at a time
  next.showModal();
});
