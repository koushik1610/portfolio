#!/usr/bin/env node
/* Render smoke test. check-themes reads source text, so a theme can pass it and
   still render a blank page. This loads every slug from a served static export
   and asserts what a visitor must get: exactly one h1, equal to IDENTITY.name,
   the Email me control, no horizontal scroll at 375px, and no page errors.

   Usage (after `npm run build`):
     python3 -m http.server 4311 --directory out &
     HALLMARK_PUPPETEER=$HOME/Code/vendor/hallmark-tools node scripts/smoke.mjs [--url http://localhost:4311] [slug ...]

   puppeteer-core is not a dependency of this repo; it is resolved from
   $HALLMARK_PUPPETEER (the same tools folder sloplint uses) and drives the
   system Chrome. */
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = new URL("..", import.meta.url).pathname;
const args = process.argv.slice(2);
const urlFlag = args.indexOf("--url");
const base = (urlFlag >= 0 ? args.splice(urlFlag, 2)[1] : "http://localhost:4311").replace(/\/$/, "");

const themesTs = readFileSync(join(root, "lib/themes.ts"), "utf8");
const allSlugs = JSON.parse(themesTs.match(/THEME_SLUGS = (\[[^\]]+\])/)[1]);
const slugs = args.length ? args : allSlugs;
const name = readFileSync(join(root, "lib/profile.ts"), "utf8").match(/name:\s*"([^"]+)"/)[1];

const tools = process.env.HALLMARK_PUPPETEER;
if (!tools) { console.error("smoke: set HALLMARK_PUPPETEER to the folder holding puppeteer-core"); process.exit(2); }
const puppeteer = (await import(pathToFileURL(createRequire(join(tools, "noop.js")).resolve("puppeteer-core")).href)).default;
const chrome = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", process.env.CHROME_PATH].find((p) => p && existsSync(p));
if (!chrome) { console.error("smoke: no Chrome found (set CHROME_PATH)"); process.exit(2); }

/* Chrome sometimes starts GoogleUpdater, which inherits stderr and outlives Chrome.
   Without `pipe`, Puppeteer reads that stderr, and Node cannot exit until the updater does. */
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, pipe: true });
const failures = [];
try {
  for (const slug of slugs) {
    for (const width of [1280, 375]) {
      const page = await browser.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e.message || e)));
      await page.setViewport({ width, height: width === 375 ? 812 : 800 });
      await page.goto(`${base}/theme/${slug}/`, { waitUntil: "networkidle0", timeout: 30000 });
      await page.waitForSelector("main h1", { timeout: 10000 }).catch(() => {});
      const r = await page.evaluate(() => ({
        h1: [...document.querySelectorAll("h1")].map((h) => h.textContent.trim()),
        theme: document.documentElement.dataset.theme,
        email: [...document.querySelectorAll("a")].some((a) => a.textContent.trim() === "Email me"),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      }));
      const where = `${slug} @${width}`;
      if (r.theme !== slug) failures.push(`${where}: data-theme is ${r.theme}`);
      if (r.h1.length !== 1) failures.push(`${where}: ${r.h1.length} h1 elements`);
      else if (r.h1[0] !== name) failures.push(`${where}: h1 is "${r.h1[0]}"`);
      if (!r.email) failures.push(`${where}: no "Email me" control`);
      if (r.overflow > 1) failures.push(`${where}: horizontal scroll of ${r.overflow}px`);
      for (const e of errors) failures.push(`${where}: page error: ${e.slice(0, 120)}`);
      await page.close();
    }
  }

  /* The "In a hurry?" panel at 320px: the bar must still fit, the panel opens,
     Escape and Close both shut it, and focus returns to the control. */
  for (const slug of slugs) {
    const page = await browser.newPage();
    await page.setViewport({ width: 320, height: 640 });
    await page.goto(`${base}/theme/${slug}/`, { waitUntil: "networkidle0", timeout: 30000 });
    await page.waitForSelector(".hu-open", { timeout: 10000 });
    const where = `${slug} hurry panel @320`;
    const bar = await page.evaluate(() => {
      const b = document.querySelector(".hu-open").getBoundingClientRect();
      const n = document.querySelector(".sc-next").getBoundingClientRect();
      return { left: b.left, right: Math.max(b.right, n.right), width: document.documentElement.clientWidth };
    });
    if (bar.left < 0 || bar.right > bar.width + 1) failures.push(`${where}: top bar controls run off screen (${Math.round(bar.left)} to ${Math.round(bar.right)})`);
    for (const how of ["Escape", "Close"]) {
      await page.focus(".hu-open");
      await page.keyboard.press("Enter");
      const open = await page.evaluate(() => {
        const d = document.querySelector("dialog.hu-panel");
        return { open: d.open, overflow: d.scrollWidth - d.clientWidth };
      });
      if (!open.open) failures.push(`${where}: did not open`);
      if (open.overflow > 1) failures.push(`${where}: ${open.overflow}px horizontal scroll in the panel`);
      if (how === "Escape") await page.keyboard.press("Escape");
      else await page.click(".hu-close");
      const after = await page.evaluate(() => ({ open: document.querySelector("dialog.hu-panel").open, focus: document.activeElement?.className }));
      if (after.open) failures.push(`${where}: ${how} did not close it`);
      if (after.focus !== "hu-open") failures.push(`${where}: focus after ${how} is on "${after.focus}"`);
    }
    await page.close();
  }

  /* "Next theme" on a /theme/<slug>/ page loads the home page, and focus must
     still land on the new <h1>. */
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });
    await page.goto(`${base}/theme/${slugs[0]}/`, { waitUntil: "networkidle0", timeout: 30000 });
    await page.waitForFunction(() => document.querySelector(".sc-next")?.textContent.includes(":"), { timeout: 10000 });
    await Promise.all([
      page.waitForNavigation({ waitUntil: "networkidle0", timeout: 30000 }),
      page.click(".sc-next"),
    ]);
    const focused = await page
      .waitForFunction(() => document.activeElement?.matches("main h1"), { timeout: 5000 })
      .then(() => true, () => false);
    if (!focused) failures.push(`Next theme from /theme/${slugs[0]}/: focus is not on the h1`);
    await page.close();
  }

  /* The second press on the home page plays the colour stack: it must cover,
     clear itself and leave focus on the h1. Reduced motion draws no sheets. */
  for (const motion of ["no-preference", "reduce"]) {
    const page = await browser.newPage();
    await page.setViewport({ width: 320, height: 640 });
    await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: motion }]);
    await page.goto(`${base}/`, { waitUntil: "networkidle0", timeout: 30000 });
    const where = `colour stack, motion ${motion}`;
    let sheets = 0;
    for (let press = 1; press <= 2; press++) {
      await page.waitForSelector(".sc-next", { timeout: 10000 });
      const before = await page.evaluate(() => document.documentElement.dataset.theme);
      await page.focus(".sc-next");
      await page.keyboard.press("Enter");
      sheets = await page.evaluate(() => document.querySelectorAll(".vt-sheet").length);
      const landed = await page
        .waitForFunction((was) => document.documentElement.dataset.theme !== was && !document.querySelector(".vt-sheet") && !document.documentElement.classList.contains("theme-switching") && document.activeElement?.matches("main h1"), { timeout: 8000 }, before)
        .then(() => true, () => false);
      if (!landed) failures.push(`${where}: press ${press} did not end on the new h1 with the sheets gone`);
    }
    const expected = motion === "reduce" ? 0 : 3;
    if (sheets !== expected) failures.push(`${where}: ${sheets} sheets on the second press, expected ${expected}`);
    await page.close();
  }

  /* A deploy renames every chunk, so a page opened before it asks for files that
     are gone. "once": the page must reload itself and show the next theme.
     "always": with the files missing for good, it must still show the name and
     the Email me control instead of Next's crash screen. */
  for (const missing of ["once", "always"]) {
    const page = await browser.newPage();
    let gone = false;
    await page.setViewport({ width: 1280, height: 800 });
    await page.setRequestInterception(true);
    page.on("request", (q) => {
      if (missing === "once" && q.isNavigationRequest()) gone = false;
      /* The theme chunks have numbered names; the app's own do not. */
      if (gone && /\/_next\/static\/chunks\/\d+\.[^/]+\.js/.test(q.url())) q.respond({ status: 404, body: "" });
      else q.continue();
    });
    await page.goto(`${base}/`, { waitUntil: "networkidle0", timeout: 30000 });
    await page.waitForSelector(".sc-next", { timeout: 10000 });
    const before = await page.evaluate(() => document.documentElement.dataset.theme);
    gone = true;
    await page.click(".sc-next");
    await new Promise((r) => setTimeout(r, 4000));
    const r = await page.evaluate(() => ({
      h1: document.querySelector("h1")?.textContent.trim(),
      theme: document.documentElement.dataset.theme,
      email: [...document.querySelectorAll("a")].some((a) => a.textContent.trim() === "Email me"),
    }));
    const where = `old page after a deploy, files missing ${missing}`;
    if (r.h1 !== name) failures.push(`${where}: h1 is "${r.h1}"`);
    if (!r.email) failures.push(`${where}: no "Email me" control`);
    if (r.theme !== allSlugs[(allSlugs.indexOf(before) + 1) % allSlugs.length]) failures.push(`${where}: data-theme is ${r.theme}, was ${before}`);
    await page.close();
  }
} finally {
  await browser.close();
}
if (failures.length) {
  console.error(failures.map((f) => `FAIL ${f}`).join("\n"));
  console.error(`\nsmoke: ${failures.length} problem(s) across ${slugs.length} theme(s)`);
  process.exit(1);
}
console.log(`smoke: ${slugs.length} themes render (one h1 = name, Email me present, no overflow at 375)`);
