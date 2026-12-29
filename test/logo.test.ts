import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../skills/unshout/scripts/logo.mjs", import.meta.url));
type Output = { status: number; stdout: string; stderr: string };

const run = (...args: string[]) =>
  new Promise<Output>((done) => {
    execFile(process.execPath, [script, ...args], (error, stdout, stderr) => done({ status: Number(error?.code ?? 0), stdout, stderr }));
  });

// These use the real logo services, so they need a network connection.
describe("logo.mjs", { concurrency: 3 }, () => {
  let folder: string;
  before(async () => (folder = await mkdtemp(join(tmpdir(), "logos-"))));
  after(() => rm(folder, { recursive: true }));

  test("saves real logos from both libraries", async () => {
    const out = join(folder, "found");
    const { status, stdout, stderr } = await run("aws", "whatsapp", "wix", "--out", out);
    assert.equal(status, 0, stdout + stderr);
    assert.deepEqual((await readdir(out)).sort(), ["aws-dark.svg", "aws-light.svg", "whatsapp.svg", "wix.svg"]);
    assert.match(await readFile(join(out, "whatsapp.svg"), "utf8"), /<svg/);
    assert.match(stdout, /wix.*dark background/);
  });

  test("says so when a company is not found", async () => {
    const { status, stdout, stderr } = await run("no such company", "--out", join(folder, "missing"));
    assert.equal(status, 1, stderr);
    assert.match(stdout, /not found/);
  });

  test("wrong input gives the usage", async () => {
    for (const args of [[], ["--nope"], ["..."]]) {
      const { status, stderr } = await run(...args);
      assert.equal(status, 2);
      assert.match(stderr, /usage/);
    }
  });
});
