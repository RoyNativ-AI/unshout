import type { Page } from "../../types.ts";

export function checkTables({ isPhone, visible, add }: Page) {
  for (const table of visible.filter((element) => element.matches("table"))) {
    const box = table.getBoundingClientRect();
    if (isPhone && box.width > document.documentElement.clientWidth) {
      let frame = table.parentElement;
      while (frame && !["auto", "scroll"].includes(getComputedStyle(frame).overflowX)) frame = frame.parentElement;
      const first = [...((table.querySelector("tbody tr:has(> :nth-child(3))") ?? table.querySelector("tbody tr"))?.children ?? [])].find(
        (cell) => (cell as HTMLElement).offsetWidth,
      );
      if (!frame || frame === document.body)
        add("warning", "A41", table, "The table is wider than the phone, let it scroll inside its own frame");
      else if (first && getComputedStyle(first).position !== "sticky")
        add("warning", "A41", table, "The first column scrolls away on a phone, keep it in place");
    }
    const names = table.querySelector("thead th");
    const isStuck =
      names &&
      [names, names.parentElement, names.closest("thead")].some((element) => element && getComputedStyle(element).position === "sticky");
    if (!isPhone && names && !isStuck && box.height > innerHeight)
      add("warning", "A41", table, "The column names scroll away, keep them in place");
  }
}

export function checkNumberColumns({ visible, add }: Page) {
  const isAmount = (cell: HTMLElement) =>
    /^[-+]?[$€£₪]?\s?\d[\d,]*(\.\d+)?\s?[$€£₪%]?$/.test(cell.innerText.trim()) && /[$€£₪%.,]/.test(cell.innerText);
  for (const table of visible.filter((element) => element.matches("table"))) {
    const cells = [...table.querySelectorAll<HTMLElement>("tbody td")].filter(isAmount);
    const isAtEnd = (cell: Element) => {
      const { textAlign, direction } = getComputedStyle(cell);
      return textAlign === "end" || textAlign === (direction === "rtl" ? "left" : "right");
    };
    const wrong = cells.find((cell) => !isAtEnd(cell));
    if (wrong) add("warning", "C66", wrong, "Amounts in a table should line up at the end of the column");
  }
}
