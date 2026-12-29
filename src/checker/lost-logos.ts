import type { Page } from "playwright-core";
import type { Finding } from "./types.ts";

type Place = { where: string; x: number; y: number; width: number; height: number };

// Runs in the page. Small pictures that stand in full view, each with its place in the whole page.
function findLogos(): Place[] {
  const MAX = 80; // pixels, larger pictures are photos
  const isClipped = (image: Element) => {
    const box = image.getBoundingClientRect();
    for (let parent = image.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      if (getComputedStyle(parent).overflow === "visible") continue;
      const { left, right, top, bottom } = parent.getBoundingClientRect();
      if (box.left < left || box.right > right || box.top < top || box.bottom > bottom) return true;
    }
    return box.left < 0 || box.right > innerWidth;
  };
  const isShown = (image: Element) => image.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  return [...document.images].flatMap((image) => {
    const { left, top, width, height } = image.getBoundingClientRect();
    const isLogo = image.complete && image.naturalWidth > 0 && width >= 12 && height >= 12 && width <= MAX && height <= MAX;
    if (!isLogo || !isShown(image) || isClipped(image)) return [];
    const file = image.currentSrc.startsWith("data:") ? "" : image.currentSrc.split("/").pop();
    const name = image.alt || file || "without a name";
    return [{ where: `img "${name}"`, x: left + scrollX, y: top + scrollY, width, height }];
  });
}

// Runs in an empty page. The pixels tell what a person sees, also when a tile stands behind the logo.
async function readContrasts({ picture, places }: { picture: string; places: Place[] }) {
  const image = new Image();
  image.src = picture;
  await image.decode();
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) throw new Error("The browser has no canvas");
  const toLight = (value: number) => (value <= 10 ? value / 3294 : ((value / 255 + 0.055) / 1.055) ** 2.4);
  return places.map(({ x, y, width, height }) => {
    canvas.width = Math.floor(width);
    canvas.height = Math.floor(height);
    pen.drawImage(image, -Math.ceil(x), -Math.ceil(y));
    const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
    let [darkest, lightest] = [1, 0];
    for (let index = 0; index < data.length; index += 4) {
      const light = 0.2126 * toLight(data[index]) + 0.7152 * toLight(data[index + 1]) + 0.0722 * toLight(data[index + 2]);
      darkest = Math.min(darkest, light);
      lightest = Math.max(lightest, light);
    }
    return (lightest + 0.05) / (darkest + 0.05);
  });
}

const LOST = 1.6; // a black logo on a black page has about 1.1, and a pale but visible one about 2

export async function findLostLogos(page: Page): Promise<Finding[]> {
  const places = await page.evaluate(findLogos);
  if (!places.length) return [];
  const picture = `data:image/png;base64,${(await page.screenshot({ fullPage: true })).toString("base64")}`;
  const empty = await page.context().newPage();
  try {
    const contrasts = await empty.evaluate(readContrasts, { picture, places });
    return places.flatMap(({ where }, index) =>
      contrasts[index] < LOST
        ? [
            {
              level: "error" as const,
              rule: "A24",
              where,
              message: "The logo disappears into its background, use its other file or a white tile",
            },
          ]
        : [],
    );
  } finally {
    await empty.close();
  }
}
