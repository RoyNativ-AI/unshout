export const dayOf = (date: Date, move = 0) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + move);
export const endOf = (day: Date) => new Date(+dayOf(day, 1) - 1);

// Show four or five rows that fit the data (A36). Any length works as a value.
// A period that ends now, such as "5m", "1h" or "7d" (days include today), or a named one.
export function periodOf(name: string, now = new Date()) {
  if (name === "today") return { from: dayOf(now), to: now };
  if (name === "yesterday") return { from: dayOf(now, -1), to: endOf(dayOf(now, -1)) };
  if (name === "month") return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
  const match = /^(\d+)([mhd])$/.exec(name);
  if (!match) throw new Error(`Unknown period: ${name}`);
  const [amount, unit] = [Number(match[1]), match[2]];
  if (unit === "d") return { from: dayOf(now, 1 - amount), to: now };
  return { from: new Date(+now - amount * (unit === "h" ? 3_600_000 : 60_000)), to: now };
}
