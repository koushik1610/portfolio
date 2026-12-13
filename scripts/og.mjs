#!/usr/bin/env node
/* Draws public/og.jpg, the 1200x630 picture that LinkedIn, Slack and the rest
   show for a koushik.io link. Run it again when the name, the title or the
   portrait changes:
     HALLMARK_PUPPETEER=$HOME/Code/vendor/hallmark-tools node scripts/og.mjs
   The words come from lib/profile.ts, and the colours from the detect theme (retired 2026-12-13). */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = new URL("..", import.meta.url).pathname;
const tools = process.env.HALLMARK_PUPPETEER;
if (!tools) { console.error("og: set HALLMARK_PUPPETEER to the folder holding puppeteer-core"); process.exit(2); }
const puppeteer = (await import(pathToFileURL(createRequire(join(tools, "noop.js")).resolve("puppeteer-core")).href)).default;

const profile = readFileSync(join(root, "lib/profile.ts"), "utf8");
const field = (k) => {
  const m = profile.match(new RegExp(`\\b${k}: "([^"]+)"`));
  if (!m) throw new Error(`og: no "${k}" in lib/profile.ts`);
  return m[1];
};
const [first, last] = field("name").split(" ");
const data = (path, type) => `data:${type};base64,${readFileSync(join(root, path)).toString("base64")}`;

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: P; src: url(${data("public/fonts/IBMPlexSans-var.woff2", "font/woff2")}); font-weight: 100 700; }
* { margin: 0; box-sizing: border-box; }
body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #3fcb8b; color: #06241a; font-family: P; }
h1 { position: absolute; left: 60px; top: 92px; font-size: 138px; font-weight: 700; line-height: 0.9; letter-spacing: -0.045em; }
p { position: absolute; left: 64px; top: 372px; width: 520px; font-size: 44px; font-weight: 600; line-height: 1.15; letter-spacing: -0.02em; }
footer { position: absolute; left: 64px; bottom: 56px; font-size: 32px; font-weight: 600; }
img { position: absolute; right: -6px; bottom: 0; height: 600px; }
i { position: absolute; left: 836px; top: 20px; width: 232px; height: 324px; border: 5px solid #06241a; }
</style><img src="${data("public/profile-cutout.webp", "image/webp")}"><i></i>
<h1>${first}<br>${last}</h1><p>${field("shortTitle")} at ${field("employer")}</p><footer>koushik.io</footer>`;

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 630 });
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
  await page.screenshot({ path: join(root, "public/og.jpg"), type: "jpeg", quality: 88 });
} finally {
  await browser.close();
}
console.log("og: public/og.jpg written, 1200x630");
