import { chromium, webkit } from "playwright";

const base = (process.env.SHIPSITE_URL || "").replace(/\/$/, "");
const browserName = process.env.SHIPSITE_BROWSER || "chromium";
if (!base) { console.error("SHIPSITE_URL missing"); process.exit(1); }

const controls = [];
const overflow = [];
const consoleErrors = [];
const failedRequests = [];
let failed = false;
const ok = (name, good, detail) => { controls.push({ name, ok: !!good, detail }); if (!good) failed = true; };

function watch(page) {
  page.on("console", (m) => { const s = m.text(); if (m.type() === "error" && !/Report Only|report-only/.test(s)) consoleErrors.push(s.slice(0, 200)); });
  page.on("requestfailed", (r) => { if (r.url().startsWith(base)) failedRequests.push(`${r.method()} ${r.url()}`); });
  page.on("response", (r) => { if (r.url().startsWith(base) && r.status() >= 400) failedRequests.push(`${r.status()} ${r.url()}`); });
}

async function widths(page) {
  return page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
}
async function noOverflow(page, label) {
  const [sw, iw] = await widths(page);
  if (sw > iw + 1) overflow.push(`${label} ${sw}>${iw}`);
}
const output = (page) => page.locator("[data-tool-output]").innerText();

async function driveCalculator(page, phone) {
  await page.goto(base + "/", { waitUntil: "load" });
  await noOverflow(page, "home");
  const tool = page.locator("[data-capability=crop-calculator]");
  await tool.scrollIntoViewIfNeeded();
  const out = page.locator("[data-tool-output]");
  ok("default result", /608 x 1080/.test(await output(page)) && /X 656/.test(await out.innerText()), (await out.innerText()).replace(/\s+/g, " ").slice(0, 60));
  ok("diagram drawn", await page.locator("[data-crop-frame] rect").count() >= 2, "svg rects");

  // 4:5 on 3840x2160 -> 1728x2160, X 1056
  await page.fill("[data-tool-input=source-width]", "3840");
  await page.fill("[data-tool-input=source-height]", "2160");
  await page.selectOption("[data-tool-input=target]", "4/5");
  let t = await out.innerText();
  ok("3840x2160 4:5", /1728 x 2160/.test(t) && /X 1056/.test(t) && /Y 0/.test(t), t.replace(/\s+/g, " ").slice(0, 60));
  await page.selectOption("[data-tool-input=position]", "left");
  t = await out.innerText();
  ok("left -> X 0", /X 0\b/.test(t), t.replace(/\s+/g, " ").slice(0, 60));
  await page.selectOption("[data-tool-input=position]", "right");
  t = await out.innerText();
  ok("right -> X 2112", /X 2112/.test(t), t.replace(/\s+/g, " ").slice(0, 60));
  await page.selectOption("[data-tool-input=position]", "custom");
  await page.fill("[data-tool-input=offset-percent]", "25");
  t = await out.innerText();
  ok("custom 25% -> X 528", /X 528\b/.test(t), t.replace(/\s+/g, " ").slice(0, 60));

  // 1:1 on 1920x1080 -> 1080x1080, X 420, 56.25%
  await page.fill("[data-tool-input=source-width]", "1920");
  await page.fill("[data-tool-input=source-height]", "1080");
  await page.selectOption("[data-tool-input=target]", "1/1");
  await page.selectOption("[data-tool-input=position]", "center");
  t = await out.innerText();
  ok("1920x1080 1:1", /1080 x 1080/.test(t) && /X 420/.test(t) && /56\.25%/.test(t), t.replace(/\s+/g, " ").slice(0, 60));

  // portrait source cannot fill a 9:16 frame from height alone? 1080x1920 9:16 -> 1080x1920
  await page.selectOption("[data-tool-input=target]", "9/16");
  await page.fill("[data-tool-input=source-width]", "1080");
  await page.fill("[data-tool-input=source-height]", "1920");
  t = await out.innerText();
  ok("1080x1920 9:16", /1080 x 1920/.test(t) && /X 0\b/.test(t), t.replace(/\s+/g, " ").slice(0, 60));

  // invalid input: error shown, no stale result
  await page.fill("[data-tool-input=source-width]", "0");
  ok("error state", (await tool.getAttribute("data-state")) === "error" && (await out.count()) === 0 && /alert/.test(await page.locator("[role=alert]").first().getAttribute("role")), await page.locator("[data-error-text]").innerText().catch(() => "no error text"));

  // copy button
  await page.fill("[data-tool-input=source-width]", "1920");
  await page.fill("[data-tool-input=source-height]", "1080");
  const btn = page.locator("[data-copy-crop]");
  const before = (await btn.innerText()).trim();
  await page.context().grantPermissions?.([base ? new URL(base).origin : ""]).catch(() => {});
  await btn.click();
  await page.waitForTimeout(300);
  const after = (await btn.innerText()).trim();
  ok("copy button answers", after !== before || (await page.evaluate(() => navigator.clipboard?.readText?.().catch(() => "")).catch(() => "")) !== "", `${before} -> ${after}`);

  if (!phone) {
    const boxes = await page.evaluate(() => {
      const q = (s) => document.querySelector(s)?.getBoundingClientRect();
      const f = document.querySelector("[data-tool-input=source-width]")?.closest("form");
      return { input: q("[data-tool-input=source-width]"), button: q("[data-copy-crop]"), result: q("[data-tool-output]"), form: f?.getBoundingClientRect() };
    });
    const h = await page.evaluate(() => window.innerHeight);
    const bottom = Math.max(boxes.input.bottom, boxes.button.bottom, boxes.result.bottom);
    ok("loop in first screen at 1440x900", h === 900 ? bottom <= h : true, `bottom ${Math.round(bottom)} of ${h}`);
  }
}

async function driveContact(page) {
  await page.goto(base + "/contact/", { waitUntil: "load" });
  await noOverflow(page, "contact");
  const form = page.locator("form[data-shipsite-contact]");
  ok("contact form present", (await form.count()) === 1, "form[data-shipsite-contact]");
  const status = page.locator("[data-shipsite-status]");
  await form.locator("input[name=email]").fill("qa@example.com");
  await form.locator("textarea[name=message]").fill("QA check: 1920x1080 to 9:16 gives 608x1080, X 656.");
  await form.locator("button[type=submit]").click();
  await page.waitForFunction(() => document.querySelector("[data-shipsite-status]")?.textContent?.trim().length > 0, null, { timeout: 15000 }).catch(() => {});
  const s = (await status.innerText()).trim();
  ok("contact status line answers", s.length > 0, s.slice(0, 90));
}

async function readPages(page) {
  for (const p of ["/about/", "/privacy/", "/terms/", "/cookies/"]) {
    const r = await page.goto(base + p, { waitUntil: "load" });
    ok(`page ${p}`, !!r && r.status() === 200 && (await page.locator("h1").count()) === 1, `status ${r?.status()}`);
    await noOverflow(page, p);
  }
}

const browser = browserName === "webkit" ? await webkit.launch() : await chromium.launch();
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage(); watch(page);
  await driveCalculator(page, false);
  await driveContact(page);
  await readPages(page);
  await ctx.close();
}
if (browserName === "chromium") {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { delete Navigator.prototype.gpu; });
  const page = await ctx.newPage(); watch(page);
  await driveCalculator(page, true);
  const h = await page.evaluate(() => window.innerHeight);
  const start = await page.locator("[data-copy-crop]").evaluate((e) => e.getBoundingClientRect().bottom);
  ok("start button on phone first screen", start <= h, `bottom ${Math.round(start)} of ${h}`);
  await page.goto(base + "/contact/", { waitUntil: "load" });
  await noOverflow(page, "contact phone");
  const menu = page.locator("header button").first();
  if (await menu.count()) { await menu.click(); await page.waitForTimeout(200); await menu.click(); }
  await ctx.close();
}
await browser.close();
for (const [name, list] of [["overflow", overflow], ["consoleErrors", consoleErrors], ["failedRequests", failedRequests]]) if (list.length) failed = true;
console.log("VERIFY_LIVE " + JSON.stringify({ controls, overflow, consoleErrors, failedRequests }));
process.exit(failed ? 1 : 0);
