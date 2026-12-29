import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const script = fileURLToPath(new URL("../skills/unshout/scripts/remember.mjs", import.meta.url));
const run = promisify(execFile);

describe("the note in the project", () => {
  let folder = "";
  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "unshout-"));
  });
  afterEach(() => rm(folder, { recursive: true }));
  const read = (name: string) => readFile(join(folder, name), "utf8");
  const remember = (...args: string[]) => run(process.execPath, [script, folder, ...args]);

  test("a new project gets the note and a design file", async () => {
    await remember();
    assert.match(await read("CLAUDE.md"), /unshout:start/);
    assert.match(await read("DESIGN.md"), /Shared parts[\s\S]+## Rejected/);
  });

  test("what the user wrote stays, and a second run changes nothing", async () => {
    await writeFile(join(folder, "AGENTS.md"), "# Mine\n\nUse pnpm.\n");
    await writeFile(join(folder, "DESIGN.md"), "# My look\n");
    await remember();
    const first = await read("AGENTS.md");
    assert.ok(first.startsWith("# Mine\n\nUse pnpm.\n"));
    await remember();
    assert.equal(await read("AGENTS.md"), first);
    assert.equal(await read("DESIGN.md"), "# My look\n");
    assert.deepEqual((await readdir(folder)).sort(), ["AGENTS.md", "DESIGN.md"]);
    await remember("--remove");
    assert.equal(await read("AGENTS.md"), "# Mine\n\nUse pnpm.\n");
  });

  test("a file that held only the note goes away with it", async () => {
    await remember();
    await remember("--remove");
    assert.deepEqual(await readdir(folder), ["DESIGN.md"]);
  });

  test("a broken note stops before anything is written", async () => {
    const broken = "# Mine\n<!-- unshout:start -->\nhalf of it\n";
    await writeFile(join(folder, "CLAUDE.md"), broken);
    await assert.rejects(remember());
    assert.equal(await read("CLAUDE.md"), broken);
    assert.deepEqual(await readdir(folder), ["CLAUDE.md"]);
  });
});
