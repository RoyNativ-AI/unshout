import type { Page } from "../../types.ts";

const SIDE = { phone: 24, computer: 40 }; // pixels on each side
const ENOUGH = 900; // a wide screen does not have to be filled to its end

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
