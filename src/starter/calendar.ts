import { dayOf } from "./period.ts";

export type Format = (options: Intl.DateTimeFormatOptions) => Intl.DateTimeFormat;

interface Month {
  shown: Date; // any day in the month
  start: Date;
  end: Date;
  focused: Date; // the day the keyboard is on
  onlyPast: boolean;
  firstDay: number; // of the week, 1 is Monday and 7 is Sunday
  format: Format;
}

const WEEK = 7;

function weekdayNames({ firstDay, format }: Month) {
  return Array.from({ length: WEEK }, (_, index) => {
    const name = document.createElement("span");
    name.className = "weekday";
    name.setAttribute("aria-hidden", "true");
    name.textContent = format({ weekday: "narrow" }).format(new Date(2024, 0, (firstDay % WEEK) + WEEK + index));
    return name;
  });
}

function dayButton(day: Date, column: number, { start, end, focused, onlyPast, format }: Month) {
  const today = dayOf(new Date());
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

// The names of the days and one button for each day, ready to be placed in a grid of seven columns
export function buildMonth(month: Month) {
  const [year, index] = [month.shown.getFullYear(), month.shown.getMonth()];
  const blanks = (new Date(year, index, 1).getDay() - (month.firstDay % WEEK) + WEEK) % WEEK;
  const count = new Date(year, index + 1, 0).getDate();
  const days = Array.from({ length: count }, (_, at) => dayButton(new Date(year, index, at + 1), (blanks + at) % WEEK, month));
  days[0].style.gridColumnStart = String(blanks + 1);
  return [...weekdayNames(month), ...days];
}
