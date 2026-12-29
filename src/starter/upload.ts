import { closest, isOutside, need } from "../shared/dom.ts";
import { setUpAddMenu } from "./add-menu.ts";
import { isAccepted, sizeOf } from "./file-rules.ts";

// What "filesadded" gives for each file, so the page can show how its upload is going
interface AddedFile {
  file: File;
  progress(part: number): void;
  done(): void;
  fail(message: string): void;
}

export function setUpUpload(root: HTMLElement) {
  const input = need<HTMLInputElement>(root, "input[type=file]");
  const list = need(root, ".files");
  const note = need(root, "[role=status]");
  const template = need<HTMLTemplateElement>(root, "template");
  const maxSize = Number(root.dataset.maxMb || Infinity) * 1024 * 1024;
  let chosen: File[] = [];

  // The input keeps every chosen file, however it arrived.
  const save = () => {
    const data = new DataTransfer();
    for (const file of chosen) data.items.add(file);
    input.files = data.files;
    list.hidden = !list.children.length;
  };
  const say = (text: string, isError = false) => {
    note.textContent = text;
    note.classList.toggle("error", isError);
  };

  const addRow = (file: File): AddedFile => {
    const row = need(template.content, "*").cloneNode(true) as HTMLElement;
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
      (input.closest<HTMLElement>(".drop")?.offsetParent ? input : (root.querySelector<HTMLElement>("[data-add]") ?? input)).focus({
        focusVisible: false,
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
      },
    };
  };

  const add = (files: File[]) => {
    const problems: string[] = [];
    const added: File[] = [];
    for (const file of input.multiple ? files : files.slice(0, 1)) {
      if (!isAccepted(file, input.accept)) problems.push(`${file.name} is not a supported type`);
      else if (file.size > maxSize) problems.push(`${file.name} is over ${root.dataset.maxMb} MB`);
      else if (
        !chosen.some(({ name, size, lastModified }) => name === file.name && size === file.size && lastModified === file.lastModified)
      )
        added.push(file);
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

  input.addEventListener("change", () => add([...(input.files ?? [])]));
  setUpAddMenu(root, input, add);

  const filesIn = (event: DragEvent) => (event.dataTransfer?.types.includes("Files") && !input.disabled ? event.dataTransfer : null);
  const stop = () => delete root.dataset.drag;
  addEventListener("dragover", (event) => {
    const data = filesIn(event);
    if (!data) return;
    event.preventDefault(); // a file that misses the field must not replace the page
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
