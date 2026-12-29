import { make } from "../data/make.ts";
import { haptic } from "../shared/haptic.ts";
import { icon } from "../shared/icons.ts";
import { setUpAddMenu } from "../starter/add-menu.ts";
import { fileChip } from "./file-chip.ts";
import { type ChatIcon, chatIcon } from "./icons.ts";
import type { ChatOptions } from "./types.ts";
import { fill, isRightToLeft, words } from "./words.ts";

export type Draft = { text: string; about: string | null; modes: string[]; files: File[] };
export type About = { text: string; kind: "reply" | "edit"; onClose?(): void };
type Actions = { onSend(draft: Draft): void; onStop(): void };

const TOUCH = matchMedia("(pointer: coarse)");

// The message box: what the message is about, the files, the text, and one row of buttons
export function createComposer({ placeholder = words.placeholder, modes = [], accept }: ChatOptions, { onSend, onStop }: Actions) {
  const text = make("textarea", {
    rows: 1,
    placeholder,
    dir: "auto",
    "aria-label": placeholder,
    enterkeyhint: TOUCH.matches ? "enter" : "send",
  });
  const about = make("div", { className: "chat-about", hidden: true });
  const fileList = make("div", { className: "chat-files", hidden: true });
  const press = make("button", { className: "icon-button button-main chat-send", type: "submit" });
  const row = make("div", { className: "chat-buttons" });
  const element = make("form", { className: "chat-box glass" }, about, fileList, text, row);
  let isBusy = false;
  let now: About | null = null;
  let files: File[] = [];

  const update = () => {
    text.dir = !text.value && isRightToLeft(placeholder) ? "rtl" : "auto"; // an empty field would start on the left
    const isEmpty = !text.value.trim() && !files.length;
    press.disabled = !isBusy && isEmpty;
    const name = isBusy ? words.stop : words.send;
    if (press.getAttribute("aria-label") === name) return;
    press.setAttribute("aria-label", name);
    press.replaceChildren(isBusy ? make("span", { className: "chat-stop" }) : chatIcon("send", 22));
  };

  const setAbout = (next: About | null) => {
    now = next;
    about.hidden = !next;
    if (!next) return about.replaceChildren();
    const close = make(
      "button",
      { className: "chat-small", type: "button", "aria-label": next.kind === "edit" ? words.noEdit : words.noReply },
      icon("close", 16),
    );
    close.addEventListener("click", () => {
      next.onClose?.();
      setAbout(null);
      text.focus();
    });
    about.replaceChildren(chatIcon(next.kind, 18), make("span", { dir: "auto" }, next.kind === "edit" ? words.editing : next.text), close);
  };

  const drawFiles = () => {
    fileList.hidden = !files.length;
    fileList.replaceChildren(
      ...files.map((file) => {
        const remove = make(
          "button",
          { className: "chat-small", type: "button", "aria-label": fill(words.remove, { name: file.name }) },
          icon("close", 16),
        );
        remove.addEventListener("click", () => {
          files = files.filter((other) => other !== file);
          drawFiles();
          text.focus();
        });
        return fileChip(file, remove);
      }),
    );
    update();
  };

  const toggles = modes.map(({ name, label, icon: kind }) => {
    const toggle = make(
      "button",
      { className: "chat-mode", type: "button", "aria-pressed": "false", value: name },
      chatIcon(kind, 18),
      make("span", {}, label),
      icon("close", 14),
    );
    toggle.addEventListener("click", () => {
      setMode(toggle, toggle.getAttribute("aria-pressed") !== "true");
      haptic("tick");
    });
    return toggle;
  });
  // On a phone the same modes are rows in the menu of the plus
  const choices = modes.map(({ label, icon: kind }, index) => {
    const choice = make(
      "button",
      { type: "button", role: "menuitemcheckbox", "aria-checked": "false" },
      make("span", { className: "add-icon" }, chatIcon(kind, 24)),
      make("span", {}, label),
      icon("check", 18),
    );
    choice.addEventListener("click", () => {
      toggles[index].click();
      choice.closest<HTMLElement>("[popover]")?.hidePopover();
    });
    return choice;
  });
  function setMode(toggle: HTMLElement, isOn: boolean) {
    toggle.setAttribute("aria-pressed", String(isOn));
    choices[toggles.indexOf(toggle as HTMLButtonElement)].setAttribute("aria-checked", String(isOn));
  }
  if (accept !== undefined || modes.length)
    row.append(
      ...plusButton(element, accept, choices, (added) => {
        files = [...files, ...added];
        drawFiles();
      }),
    );
  row.append(make("div", { className: "chat-modes" }, ...toggles), press);

  text.addEventListener("input", update);
  text.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && now) {
      event.preventDefault();
      event.stopPropagation();
      now.onClose?.();
      setAbout(null);
    }
    // On a phone Enter makes a new line. While a word is being composed, as in Japanese, Enter belongs to the keyboard.
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || TOUCH.matches) return;
    event.preventDefault();
    if (!isBusy) element.requestSubmit();
  });
  element.addEventListener("submit", (event) => {
    event.preventDefault();
    if (isBusy) return onStop();
    const words = text.value.trim();
    if (!words && !files.length) return;
    const draft = {
      text: words,
      about: now?.kind === "reply" ? now.text : null,
      modes: toggles.filter((toggle) => toggle.getAttribute("aria-pressed") === "true").map(({ value }) => value),
      files,
    };
    text.value = "";
    files = [];
    drawFiles();
    for (const toggle of toggles) setMode(toggle, false); // a mode belongs to one message
    onSend(draft);
    setAbout(null);
    if (TOUCH.matches) text.blur(); // the keyboard goes away, so the answer has the whole screen
  });
  // A press on the empty part of the box writes in it too
  element.addEventListener("click", ({ target }) => (target === element || target === row) && text.focus());
  update();

  return {
    element,
    setAbout,
    setBusy(next: boolean) {
      isBusy = next;
      update();
    },
    write(words: string) {
      text.value = words;
      update();
      text.focus();
    },
    read: () => text.value,
    focus: () => text.focus(),
  };
}

function plusButton(root: HTMLElement, accept: string | undefined, choices: HTMLElement[], add: (files: File[]) => void) {
  const hasFiles = accept !== undefined;
  const name = choices.length ? words.add : words.addFiles;
  const input = make("input", { type: "file", accept: accept ?? "", multiple: true, hidden: true });
  input.addEventListener("change", () => {
    add([...(input.files ?? [])]);
    input.value = "";
  });
  const row = (source: string, kind: ChatIcon, label: string) =>
    make(
      "button",
      { type: "button", role: "menuitem", "data-source": source },
      make("span", { className: "add-icon" }, chatIcon(kind, 24)),
      make("span", {}, label),
    );
  const button = make("button", { className: "icon-button", type: "button", "data-add": "", "aria-label": name }, icon("plus"));
  const menu = make(
    "div",
    { className: "add-menu glass", popover: "auto", role: "menu", "aria-label": name },
    ...(hasFiles ? [row("camera", "camera", words.camera), row("photos", "photos", words.photos), row("files", "file", words.files)] : []),
    make("div", { className: "chat-extra", role: "none" }, ...choices),
  );
  const holder = make("span", { className: "chat-plus" }, button, menu, input);
  holder.toggleAttribute("data-modes-only", !hasFiles);
  root.append(holder);
  setUpAddMenu(holder, input, add);
  return [holder];
}
