import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { copyFile, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, test } from "node:test";

const script = join(import.meta.dirname, "../skills/unshout/scripts/compare.mjs");
const page = (color: string, button: string) =>
  `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Shop</title>
<style>body{margin:0;background:${color}}main{height:1500px}</style><main><h1>Shop</h1><button id="buy">${button}</button></main></html>`;
const widthOf = (png: Buffer) => png.readUInt32BE(16);

// Every test has its own folder, so they run together
async function start() {
  const folder = await mkdtemp(join(tmpdir(), "unshout-compare-"));
  folders.push(folder);
  const shop = join(folder, "shop.html");
  await writeFile(shop, page("#fff", "Buy"));
  const run = (args: string[], out = join(folder, "pictures")) =>
    new Promise<{ status: number; text: string }>((done) => {
      execFile(process.execPath, [script, ...args, "--out", out], { cwd: join(import.meta.dirname, "..") }, (error, stdout, stderr) =>
        done({ status: Number(error?.code ?? 0), text: stdout + stderr }),
      );
    });
  return { folder, shop, run, out: join(folder, "pictures") };
}
const folders: string[] = [];

describe("compare.mjs", { concurrency: 3 }, () => {
  after(() => Promise.all(folders.map((folder) => rm(folder, { recursive: true }))));

  test("the old and the new screen stand in one picture, whole and from close", async () => {
    const { shop, run, out } = await start();
    await Promise.all([run(["before", shop]), run(["before", shop, "--only", "#buy"])]);
    await writeFile(shop, page("#eef", "Buy now"));
    const { status, text } = await run(["after", "--labels", "לפני,אחרי"]);
    assert.equal(status, 0, text);
    assert.deepEqual((await readdir(out)).filter((name) => name.endsWith(".png")).sort(), [
      "shop-html-buy.png",
      "shop-html-whole-page.png",
      "shop-html.png",
    ]);
    assert.equal(text.match(/Show this/g)?.length, 2);
    const [whole, close] = await Promise.all(["shop-html.png", "shop-html-buy.png"].map((name) => readFile(join(out, name))));
    assert.ok(widthOf(whole) > 2_000 && widthOf(close) < 1_000);
  });

  test("a picture from before the work is not replaced by accident", async () => {
    const { shop, run, out } = await start();
    await run(["before", shop]);
    const path = join(out, "shots/shop-html-before-phone-top.png");
    const old = await readFile(path);
    await writeFile(shop, page("#f00", "Buy"));
    assert.match((await run(["before", shop])).text, /Kept/);
    assert.ok(old.equals(await readFile(path)));
    await run(["before", shop, "--again"]);
    assert.ok(!old.equals(await readFile(path)));
  });

  test("a page that moved, and a picture from an app, are compared too", async () => {
    const { folder, shop, run, out } = await start();
    await run(["before", shop]);
    await writeFile(join(folder, "new-shop.html"), page("#eef", "Buy now"));
    assert.equal((await run(["after", join(folder, "new-shop.html")])).status, 0);

    const [old, now] = ["old-app.png", "new-app.png"].map((name) => join(folder, name));
    await copyFile(join(out, "shots/shop-html-before-phone-top.png"), old);
    await copyFile(join(out, "shots/shop-html-after-phone-top.png"), now);
    const app = join(folder, "app");
    await run(["before", old], app);
    const { status, text } = await run(["after", now], app);
    assert.equal(status, 0, text);
    assert.deepEqual(
      (await readdir(app)).filter((name) => name.endsWith(".png")),
      ["old-app-png.png"],
    );
  });

  test("without a picture from before, it says so", async () => {
    const { shop, run } = await start();
    const { status, text } = await run(["after", shop]);
    assert.equal(status, 2);
    assert.match(text, /no pictures from before/);
  });

  test("a part that is gone does not stop the other pictures", async () => {
    const { shop, run } = await start();
    await Promise.all([run(["before", shop]), run(["before", shop, "--only", "#buy"])]);
    await writeFile(shop, page("#eef", "Buy").replace('id="buy"', ""));
    const { status, text } = await run(["after"]);
    assert.equal(status, 2);
    assert.match(text, /No picture of shop-html-buy/);
    assert.match(text, /Show this/);
  });

  test("a part with a new name is given once, and one width can be shown", async () => {
    const { shop, run, out } = await start();
    await Promise.all([run(["before", shop, "--only", "#buy"]), run(["before", shop, "--width", "320"])]);
    await writeFile(shop, page("#eef", "Buy").replace('id="buy"', 'id="order"'));
    assert.equal((await run(["after", "--name", "shop-html-buy", "--only", "#order"])).status, 0);
    const { status, text } = await run(["after"]);
    assert.equal(status, 0, text);
    assert.ok(widthOf(await readFile(join(out, "shots/shop-html-320-after-phone-top.png"))) === 320);
  });
});
