import type { Page } from "../../types.ts";

const SIDE = { phone: 24, computer: 48 }; // pixels on each side
const ENOUGH = 900; // a wide screen does not have to be filled to its end

const SAME = 2; // pixels

const innerSides = (element: Element) => {
  const { left, right } = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const inside = (side: "Left" | "Right") => parseFloat(style[`padding${side}`]) + parseFloat(style[`border${side}Width`]);
  return { left: left + inside("Left"), right: right - inside("Right") };
};

// The round buttons above a talk stand on the edge of the message box, and the talk above the words inside the box
export function checkChatLines({ visible, add }: Page) {
  const talk = visible.find((element) => element.matches("[role='log']"));
  const field = visible.find((element) => element.matches("form textarea"));
  const form = field?.closest("form");
  if (!talk || !field || !form) return;
  const box = form.getBoundingClientRect();
  const isOff = (one: number, other: number) => Math.abs(one - other) > SAME;
  for (const button of visible.filter((element) => element.matches("button, a") && getComputedStyle(element).position === "fixed")) {
    const { left, right, top } = button.getBoundingClientRect();
    if (top > 100) continue;
    const isLeft = left + right < box.left + box.right;
    const off = isLeft ? left - box.left : right - box.right;
    if (isOff(off, 0)) add("warning", "A58", button, `It stands ${Math.round(Math.abs(off))}px off the edge of the message box`);
  }
  const [words, text] = [innerSides(field), innerSides(talk)];
  if (isOff(words.left, text.left) || isOff(words.right, text.right))
    add(
      "warning",
      "A58",
      talk,
      `The talk starts at ${Math.round(text.left)}px and the words in the message box at ${Math.round(words.left)}px`,
    );
}

// A control that is pushed out of its own message box
export function checkBoxControls({ visible, add }: Page) {
  for (const field of visible.filter((element) => element.matches("form textarea"))) {
    const form = field.closest("form");
    if (!form) continue;
    const box = form.getBoundingClientRect();
    const out = visible.find((element) => {
      const { left, right } = element.getBoundingClientRect();
      return (
        element.matches("button") &&
        form.contains(element) &&
        !element.closest("[popover]") &&
        (left < box.left - 1 || right > box.right + 1)
      );
    });
    if (out) add("error", "A62", out, "This button is pushed out of the message box, move some of the others into the plus menu");
  }
}

// A talk squeezed into the middle, with empty sides that nobody uses
export function checkChatWidth({ isPhone, visible, add }: Page) {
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
