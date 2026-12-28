// Behavior for starter.css: dropdowns, sheets and menus. No dependencies.
// <button data-open="id">   opens the <dialog id="id">
// <button data-close>       closes the dialog it is in
// <div data-select>         a dropdown, see the markup in example.html

const PHONE = matchMedia("(max-width: 767px)");
const GAP = 8;
const EDGE = 12;
const PANEL_INSET = 19; // border, panel padding and option padding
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
  const width = box.width + inset + (inRow ? PANEL_INSET : 0);
  panel.style.width = `${width}px`;
  const height = panel.offsetHeight;
  const fitsBelow = box.bottom + GAP + height + EDGE <= innerHeight;
  const top = fitsBelow ? box.bottom + GAP : Math.max(EDGE, box.top - GAP - height);
  panel.style.left = `${Math.min(Math.max(EDGE, box.left - inset), innerWidth - width - EDGE)}px`;
  panel.style.top = `${top}px`;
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
    // Inside a popup the list stays attached to its field, so a second sheet never covers the first.
    if (event.newState === "open") panel.toggleAttribute("data-attached", Boolean(trigger.closest("dialog")));
  });
  panel.addEventListener("toggle", (event) => event.newState === "open" && enter());
  panel.addEventListener("keydown", move);
  panel.addEventListener("click", (event) => choose(event.target.closest(".option")));
  addEventListener("resize", () => panel.matches(":popover-open") && place(panel, trigger));
  addEventListener("scroll", (event) => !panel.contains(event.target) && panel.matches(":popover-open") && place(panel, trigger), true);
}

function setUpDialog(dialog) {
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

document.querySelectorAll("[data-select]").forEach(setUpSelect);
document.querySelectorAll("dialog").forEach(setUpDialog);
document.addEventListener("click", (event) => {
  const opener = event.target.closest("[data-open]");
  const next = opener && document.getElementById(opener.dataset.open);
  if (!next || next.open) return;
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close()); // one popup at a time
  next.showModal();
});
