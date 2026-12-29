import { make } from "../data/make.ts";
import { chatIcon } from "./icons.ts";

// A picture shows itself, any other file shows its name
export function fileChip(file: File, ...after: HTMLElement[]) {
  if (!/^image\/(png|jpeg|gif|webp|avif)$/.test(file.type))
    return make("span", { className: "chat-file" }, chatIcon("file", 18), make("span", {}, file.name), ...after);
  const picture = make("img", { alt: file.name, src: URL.createObjectURL(file) });
  picture.addEventListener("load", () => URL.revokeObjectURL(picture.src), { once: true });
  return make("span", { className: "chat-picture" }, picture, ...after);
}
