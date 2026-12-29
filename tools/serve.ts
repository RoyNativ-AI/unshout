// Serves the examples on this computer, since the card fields of Stripe do not open from a file: npm run examples
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

export async function serve(port = 0) {
  const server = createServer(async ({ url }, response) => {
    const path = resolve(join(ROOT, decodeURIComponent(new URL(url ?? "/", "http://localhost").pathname)));
    const type = TYPES[extname(path)];
    const isOpen = ["examples", "skills"].some((folder) => path.startsWith(join(ROOT, folder) + sep));
    const file = type && isOpen ? await readFile(path).catch(() => null) : null;
    response.writeHead(file ? 200 : 404, file ? { "content-type": type } : {}).end(file);
  });
  await new Promise<void>((ready, failed) => {
    server.once("error", failed);
    server.listen(port, "localhost", ready);
  });
  const { port: used } = server.address() as AddressInfo;
  return { address: `http://localhost:${used}`, close: () => server.close() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { address } = await serve(4173);
  for (const name of ["settings", "pricing", "shop", "dashboard", "table", "tabs"]) console.log(`${address}/examples/${name}.html`);
}
