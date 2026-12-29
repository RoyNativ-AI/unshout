import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { BrowserType } from "playwright-core";
import { fail } from "../shared/errors.ts";

// Looks in the folder of the command, then beside the pages, and last beside this script
export async function loadChromium(folders: string[]): Promise<BrowserType> {
  for (const folder of [process.cwd(), ...folders, import.meta.dirname]) {
    const from = createRequire(join(folder, "package.json"));
    for (const name of ["playwright", "playwright-core"]) {
      try {
        return (await import(pathToFileURL(from.resolve(name)).href)).default.chromium;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "MODULE_NOT_FOUND") throw error;
      }
    }
  }
  return fail("Playwright was not found in this project. Install it with: npm install -D playwright-core");
}

export async function launch(chromium: BrowserType) {
  const custom = process.env.CHROME_PATH;
  if (custom && !existsSync(custom)) fail(`CHROME_PATH does not exist: ${custom}`);
  const start = () => chromium.launch(custom ? { executablePath: custom } : { channel: "chrome" });
  // Chrome sometimes quits while starting when several copies start together, so it gets a second try.
  return start().catch(async () => {
    await new Promise((done) => setTimeout(done, 1_000));
    return start();
  });
}
