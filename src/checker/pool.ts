import { availableParallelism } from "node:os";

// One browser serves everything, so more windows than this only wait for each other
const LIMIT = Math.min(Math.max(availableParallelism() - 2, 2), 8);
const waiting: (() => void)[] = [];
let running = 0;

// Everything is started at once, and only as many run together as the computer can take
export async function inTurn<T>(work: () => Promise<T>): Promise<T> {
  if (running >= LIMIT) await new Promise<void>((next) => waiting.push(next));
  else running++;
  try {
    return await work();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running--;
  }
}
