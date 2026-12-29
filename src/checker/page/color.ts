type Color = [red: number, green: number, blue: number, alpha: number];
type Rgb = [red: number, green: number, blue: number];

const pen = createPen();

function createPen() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser cannot draw on a canvas");
  return context;
}

export const toRgba = (color: string): Color => {
  pen.clearRect(0, 0, 1, 1);
  pen.fillStyle = color;
  pen.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
};
export const blend = ([r, g, b, a]: Color, under: Rgb) => [r, g, b].map((channel, i) => channel * a + under[i] * (1 - a)) as Rgb;
export const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// OKLab: lightness, green to red, blue to yellow
const toLab = ([red, green, blue]: Rgb) => {
  const [r, g, b] = [red, green, blue].map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    lightness: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
};

// Bright and very saturated colors are the ones that look like neon.
export const isNeon = (color: string) => {
  const [red, green, blue, alpha] = toRgba(color);
  if (alpha < 0.5) return false;
  const { lightness, a, b } = toLab([red, green, blue]);
  const chroma = Math.hypot(a, b);
  return chroma > 0.28 || (lightness > 0.8 && chroma > 0.15);
};

// Two colors that meet at one point are a clean edge between two areas. Only a color that melts into another is a gradient.
export const isGradient = (image: string) => {
  if (!/gradient\(/.test(image)) return false;
  const layers = image.split(/(?=(?:repeating-)?(?:linear|radial|conic)-gradient\()/).filter((layer) => layer.includes("gradient("));
  return layers.some((layer) => {
    const stops = [
      ...layer.matchAll(/((?:rgba?|color|oklch|oklab|lab|lch|hsla?|hwb)\([^()]*\)|transparent)((?:\s+-?[\d.]+(?:%|px))*)/g),
    ].flatMap(([, color, places]) => (places.trim() ? places.trim().split(/\s+/) : [""]).map((place) => ({ color, place })));
    return (
      !stops.length ||
      stops.some(({ color, place }, i) => i > 0 && color !== stops[i - 1].color && (!place || place !== stops[i - 1].place))
    );
  });
};

// The family of a color, from 0 for red to 7 for pink. Null for grey, black, white and what cannot be seen.
export const hueOf = (color: string) => {
  if (!color || !CSS.supports("color", color)) return null;
  const [red, green, blue, alpha] = toRgba(color);
  if (alpha < 0.05) return null;
  const { lightness, a, b } = toLab([red, green, blue]);
  // A soft fill has little color in it, and it still says something
  if (Math.hypot(a, b) < (lightness > 0.9 ? 0.025 : 0.05)) return null;
  const angle = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  const ENDS = [40, 75, 115, 165, 215, 275, 325]; // where the next family starts, from red at 10 degrees
  if (angle < 10) return ENDS.length;
  const index = ENDS.findIndex((end) => angle < end);
  return index < 0 ? ENDS.length : index;
};

// What the browser paints behind a page that has no background of its own
const canvasColor = (): Rgb => {
  const scheme = getComputedStyle(document.documentElement).colorScheme;
  const isDark = scheme.includes("dark") && (!scheme.includes("light") || matchMedia("(prefers-color-scheme: dark)").matches);
  return isDark ? [18, 18, 18] : [255, 255, 255];
};

// Returns null when the backdrop cannot be known from styles alone, such as an image or glass.
export const backdropOf = (element: Element) => {
  const layers: Color[] = [];
  for (let node: Element | null = element; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.backgroundImage !== "none" || (style.backdropFilter && style.backdropFilter !== "none")) return null;
    if (Number(style.opacity) < 1) return null;
    const color = toRgba(style.backgroundColor);
    if (color[3] > 0) layers.push(color);
    if (color[3] === 1) break;
    if (style.position === "fixed" || style.position === "absolute") return null;
  }
  return layers.reduceRight<Rgb>((under, layer) => blend(layer, under), canvasColor());
};
