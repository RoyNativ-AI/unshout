import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Step, Target } from "../checker/options.ts";
import type { Device } from "./shoot.ts";

// How a page is looked at. The same page may be recorded whole, with an open menu, and from close.
export type Look = { steps: Step[]; dark: boolean; only?: string; width?: number };
export type Shot = Look & {
  name: string;
  url: string;
  file: string;
  order: number;
  devices?: Device[];
  after?: Pick<Look, "steps" | "only">;
};

// One small file for each, so commands that run together never lose what the other one wrote
const folderIn = (out: string) => join(out, "shots");

export async function readRecord(out: string): Promise<Shot[]> {
  const names = (await readdir(folderIn(out))).filter((name) => name.endsWith(".json"));
  const shots: Shot[] = await Promise.all(names.map(async (name) => JSON.parse(await readFile(join(folderIn(out), name), "utf8"))));
  return shots.sort((a, b) => a.order - b.order);
}

export const writeShot = (out: string, shot: Shot) =>
  writeFile(join(folderIn(out), `${shot.file}.json`), `${JSON.stringify(shot, null, 2)}\n`);

const keyOf = ({ url, steps, dark, only, width }: Look & { url: string }) =>
  JSON.stringify([url, steps, dark, only ?? null, width ?? null]);

// Adds what is not recorded yet. A name is used once, since it is also the name of the picture.
export function addShots(old: Shot[], targets: Target[], look: Look) {
  const kept: Shot[] = [];
  const added: Shot[] = [];
  const used = new Set(old.map(({ file }) => file));
  const extra = [look.only, ...look.steps.map(({ selector }) => selector), look.width, look.dark && "dark"].filter(Boolean).join(" ");
  for (const { name, url, file } of targets) {
    const known = old.find((shot) => keyOf(shot) === keyOf({ ...look, url }));
    if (known) {
      kept.push(known);
      continue;
    }
    const base = `${file} ${extra}`
      .replace(/[^\p{L}\p{N}_-]+/gu, "-")
      .replace(/-+$/, "")
      .slice(0, 80);
    let unique = base;
    for (let count = 2; used.has(unique); count++) unique = `${base}-${count}`;
    used.add(unique);
    added.push({ ...look, name, url, file: unique, order: Date.now() + added.length });
  }
  return { kept, added };
}

// The new page usually has the address of the old one. When it moved, its name or the order tells which is which.
export function findNew(old: Shot[], targets: Target[]): { shot: Shot; url: string }[] {
  if (!targets.length) return old.map((shot) => ({ shot, url: shot.url }));
  const pages = [...new Map(old.map(({ url, name }) => [url, name]))];
  const isSameCount = targets.length === pages.length;
  const addressOf = (target: Target, index: number) =>
    pages.find(([url]) => url === target.url)?.[0] ??
    (isSameCount ? pages[index][0] : pages.filter(([, name]) => name === target.name).map(([url]) => url)[0]);
  return targets.flatMap((target, index) => {
    const address = addressOf(target, index);
    if (!address)
      throw new Error(
        `${target.name} has no picture from before. Give all ${pages.length} pages in this order: ${pages.map(([, name]) => name).join(", ")}`,
      );
    return old.filter(({ url }) => url === address).map((shot) => ({ shot, url: target.url }));
  });
}
