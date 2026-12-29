import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Browser } from "playwright-core";
import type { Side } from "./options.ts";
import { type Device, fileOf, type Part, pictureOf } from "./shoot.ts";

const SIDES = ["before", "after"] as const;
const WIDTHS = { computer: 880, phone: 256 };
const MAX_HEIGHT = 8_000; // chats refuse pictures that are taller

const STYLE = `
  body { margin: 0; padding: 40px; width: max-content; display: flex; gap: 48px; background: #e9e9ec; color: #111; font: 600 44px/1.2 system-ui, sans-serif; }
  h1 { margin: 0 0 24px; font: inherit; text-align: center; }
  div { display: flex; gap: 16px; align-items: flex-start; justify-content: center; }
  img { display: block; border-radius: 12px; outline: 1px solid #0002; }
  .close { max-width: 880px; }
  .own { max-width: 1152px; max-height: 1200px; }`;

const toImage = async (path: string, attributes: string) =>
  `<img ${attributes} src="data:image/png;base64,${(await readFile(path)).toString("base64")}">`;
const clean = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

type Job = { folder: string; file: string; labels: string[]; devices: Device[]; isClose: boolean; isOwnPicture: Record<Side, boolean> };

// One picture with the old screen on the left and the new one on the right, on a computer and on a phone
export async function draw(browser: Browser, { folder, file, labels, devices, isClose, isOwnPicture }: Job, part: Part) {
  const sideOf = async (side: Side) => {
    if (isOwnPicture[side]) return toImage(pictureOf(folder, file, side), 'class="own"');
    return (
      await Promise.all(
        devices.map((device) => toImage(fileOf(folder, file, side, device, part), isClose ? 'class="close"' : `width="${WIDTHS[device]}"`)),
      )
    ).join("");
  };
  const images = await Promise.all(SIDES.map(sideOf));
  const sections = images.map((image, index) => `<section><h1 dir="auto">${clean(labels[index])}</h1><div>${image}</div></section>`);
  const tab = await browser.newPage({ viewport: { width: 2432, height: 700 } });
  try {
    await tab.setContent(`<!doctype html><meta charset="utf-8"><style>${STYLE}</style>${sections.join("")}`);
    await tab.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
    const { width, height } = await tab.evaluate(() => {
      const box = document.body.getBoundingClientRect();
      return { width: box.width, height: box.height };
    });
    const path = join(folder, part === "top" ? `${file}.png` : `${file}-whole-page.png`);
    await tab.screenshot({ path, fullPage: true, clip: { x: 0, y: 0, width, height: Math.min(height, MAX_HEIGHT) } });
    return path;
  } finally {
    await tab.close();
  }
}
