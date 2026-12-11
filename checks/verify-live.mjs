// 需求雷达 · the site's own real-use test.
//
// Run against a deployed address (SHIPSITE_URL) in Chromium or WebKit:
//   SHIPSITE_URL=https://… SHIPSITE_BROWSER=chromium node checks/verify-live.mjs
//
// It drives every control a visitor can use with a real input, checks what the
// visible result says for that input, and prints one VERIFY_LIVE line.

import { chromium, webkit } from "playwright";

const BASE = (process.env.SHIPSITE_URL || "").replace(/\/+$/, "");
if (!BASE) {
  console.error("SHIPSITE_URL is not set");
  process.exit(1);
}
const BROWSER = process.env.SHIPSITE_BROWSER === "webkit" ? "webkit" : "chromium";

const ROUTES = ["/", "/pricing/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund/"];

const results = {
  controls: [],
  overflow: [],
  consoleErrors: [],
  failedRequests: [],
};

function record(name, ok, detail) {
  results.controls.push({ name, ok, detail: String(detail ?? "").slice(0, 200) });
}
function assert(cond, message) {
  if (!cond) throw new Error(message);
}
async function check(name, fn) {
  try {
    const detail = await fn();
    record(name, true, detail ?? "ok");
  } catch (error) {
    record(name, false, error?.message || String(error));
  }
}

function watch(page) {
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (/\[Report Only\]|report-only mode/i.test(text)) return;
    if (results.consoleErrors.some((entry) => entry.text === text)) return;
    results.consoleErrors.push({ page: page.url().replace(BASE, "") || "/", text: text.slice(0, 300) });
  });
  page.on("requestfailed", (request) => {
    const url = request.url();
    if (!url.startsWith(BASE)) return;
    if (url.endsWith("/favicon.ico")) return;
    results.failedRequests.push({ url: url.slice(0, 300), error: request.failure()?.errorText ?? "failed" });
  });
  page.on("response", (response) => {
    const url = response.url();
    if (!url.startsWith(BASE)) return;
    if (response.status() < 400) return;
    if (url.endsWith("/favicon.ico")) return;
    results.failedRequests.push({ url: url.slice(0, 300), status: response.status() });
  });
}

async function noOverflow(page, width, label) {
  const size = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  if (size.scrollWidth > size.innerWidth + 1) {
    results.overflow.push({ page: label, width, scrollWidth: size.scrollWidth, innerWidth: size.innerWidth });
  }
  return size.scrollWidth;
}

const QUERY = 'input[data-tool-input="direction"], input[data-tool-input="query"]';
const CATEGORY = 'select[data-tool-input="category"]';
const SUBMIT = "button.radar-submit";
const OUTPUT = "[data-tool-output]";

async function runHomeFlows(page, label) {
  await page.goto(BASE + "/", { waitUntil: "load" });
  const query = page.locator(QUERY);
  const category = page.locator(CATEGORY);
  const submit = page.locator(SUBMIT);
  const out = page.locator(OUTPUT);
  await query.waitFor({ timeout: 15000 });

  // not ready: an empty path keeps its shape, says what is missing, and answers a press
  await check(`${label} not-ready state`, async () => {
    await query.fill("");
    await category.selectOption({ index: 0 });
    const wording = (await submit.innerText()).trim();
    const aria = await submit.getAttribute("aria-disabled");
    assert(wording.length > 0, "the start button has no words");
    assert(wording !== "检索", `the start button says "${wording}" while not ready to be a verb`);
    assert(aria === "true", `aria-disabled is ${aria} while not ready`);
    // The site keeps the not-ready button pressable on purpose (aria-disabled, not
    // disabled), so the press is dispatched past Playwright's aria-disabled guard.
    await submit.click({ force: true });
    await page.waitForTimeout(250);
    const alert = await page.locator('[role="alert"], .radar-error, .radar-form-error').innerText().catch(() => "");
    const focused = await page.evaluate(() => document.activeElement?.getAttribute("data-tool-input") ?? "");
    assert(alert.trim().length > 0 || focused === "direction" || focused === "query", "a press on the not-ready button neither says why nor moves focus to the input");
    return `${wording} → ${alert.trim().slice(0, 40) || "focus on query"}`;
  });

  // category-only search: the whole library of one category with source links and a plan
  await check(`${label} category search`, async () => {
    await page.goto(BASE + "/", { waitUntil: "load" });
    await query.fill("");
    await category.selectOption({ label: "电商运营" });
    await submit.click();
    await out.waitFor({ timeout: 15000 });
    const text = await out.innerText();
    assert(/电商运营/.test(text), "the result does not name the category that was chosen");
    assert(/原帖/.test(text), "the result has no source links");
    assert(/开工清单/.test(text), "the result has no working plan");
    const links = await out.locator('a[href^="http"]').count();
    assert(links > 0, "no card carries a source link");
    return `${links} cards with sources · ${text.split("\n")[0].slice(0, 50)}`;
  });

  // phrase search on a real direction
  await check(`${label} phrase search`, async () => {
    await page.goto(BASE + "/", { waitUntil: "load" });
    await query.fill("修车店的车辆状态");
    await category.selectOption({ index: 0 });
    await submit.click();
    await out.waitFor({ timeout: 15000 });
    const text = await out.innerText();
    assert(/修车|车辆状态|车主/.test(text), "no card speaks about the direction that was typed");
    assert(/最小可做形态/.test(text), "a hit card has no minimal shape");
    assert(/第一批用户在哪/.test(text), "a hit card has no first-user field");
    const cards = await out.locator(".radar-index-item, .radar-card").count();
    assert(cards > 0, "no cards were rendered");

    // a details control (when the plan is folded) opens the plan the copy button copies
    const summary = page.locator("details.radar-plan > summary").first();
    if ((await summary.count()) > 0) await summary.click();
    const plan = await page.locator("pre.radar-slip-text, pre.radar-plan-text").first().innerText();
    assert(plan.trim().length > 30, `the working plan is empty (${plan.length})`);
    assert(/修车|车辆状态|车主/.test(plan), "the plan does not name the direction");
    return `${cards} cards · plan ${plan.length} chars`;
  });

  // copy the plan
  await check(`${label} copy plan`, async () => {
    const copy = page.locator("button.radar-copy").first();
    await copy.click();
    await page.waitForTimeout(400);
    const status = (await page.locator(".radar-copy-status").first().innerText().catch(() => "")).trim();
    assert(status.length > 0, "pressing copy says nothing");
    if (BROWSER === "chromium") {
      assert(status.startsWith("已复制"), `copy reported "${status}"`);
    }
    const clipboard = await page.evaluate(() => navigator.clipboard?.readText?.().catch(() => "") ?? "").catch(() => "");
    if (clipboard && clipboard.trim().length > 0) {
      assert(/修车|车辆状态/.test(clipboard), "the clipboard does not hold the plan that was shown");
    }
    return status.slice(0, 40);
  });

  // a direction the library has no card for: an honest empty answer, no invented cards
  await check(`${label} no-match answer`, async () => {
    await page.goto(BASE + "/", { waitUntil: "load" });
    await query.fill("量子纠缠宠物美容");
    await category.selectOption({ index: 0 });
    await submit.click();
    await out.waitFor({ timeout: 15000 });
    const text = await out.innerText();
    assert(/没有命中的卡片/.test(text), `a made-up direction returned hits: ${text.slice(0, 120)}`);
    assert(/相邻类目/.test(text), "an empty answer does not say where the nearest cards come from");
    assert(!/命中 \d+ 张卡片/.test(text), "an empty answer still claims hits");
    assert((await page.locator("button.radar-copy").count()) === 0, "an empty answer still offers a plan to copy");
    return text.split("\n")[1]?.slice(0, 80) ?? "empty answer";
  });

  // the example directions beside the tool run a real search
  await check(`${label} example direction`, async () => {
    await page.goto(BASE + "/", { waitUntil: "load" });
    const example = page
      .locator("button.radar-example, [data-tool-example], .radar-examples button")
      .first();
    assert((await example.count()) > 0, "no example direction button beside the tool");
    const wording = (await example.innerText()).trim();
    await example.click();
    await out.waitFor({ timeout: 15000 });
    const value = await query.inputValue();
    assert(value.trim().length > 0, "the example left the input empty");
    assert(wording.length > 0, "the example button has no words");
    const text = await out.innerText();
    assert(text.trim().length > 30, "the example produced an empty result");
    return `${wording.slice(0, 30)} → ${value.slice(0, 20)}`;
  });

  // the whole loop sits on the first desktop screen once a result is in
  if (label !== "phone") {
    await check(`${label} first screen`, async () => {
      await page.goto(BASE + "/", { waitUntil: "load" });
      await query.fill("修车店的车辆状态");
      await submit.click();
      await out.waitFor({ timeout: 15000 });
      const boxes = await page.evaluate(() => {
        const selectors = [
          'input[data-tool-input="direction"], input[data-tool-input="query"]',
          'select[data-tool-input="category"]',
          "button.radar-submit",
          "[data-tool-output]",
          "button.radar-copy",
        ];
        return selectors.map((selector) => {
          const element = document.querySelector(selector);
          if (!element) return { selector, top: null, bottom: null };
          const rect = element.getBoundingClientRect();
          let top = rect.top;
          let bottom = rect.bottom;
          // The result list is long by nature and scrolls inside the tool panel on a
          // desktop, so what the visitor sees is the box it is seen through: measure
          // the visible part of the panel, not the height of the whole list.
          let node = element.parentElement;
          while (node && node !== document.body) {
            const style = getComputedStyle(node);
            if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 1) {
              const box = node.getBoundingClientRect();
              top = Math.max(top, box.top);
              bottom = Math.min(bottom, box.bottom);
              break;
            }
            node = node.parentElement;
          }
          return { selector, top: Math.round(top), bottom: Math.round(bottom) };
        });
      });
      const height = await page.evaluate(() => window.innerHeight);
      const outside = boxes.filter(
        (box) => box.bottom === null || box.bottom > height + 1 || box.top < 0 || box.top >= height,
      );
      assert(outside.length === 0, `outside the first screen (${height}px): ${JSON.stringify(outside)}`);
      return boxes.map((box) => `${box.selector.split("=")[0]}…${box.bottom}`).join(" ");
    });
  }
}

async function runContact(page, label) {
  await check(`${label} contact form`, async () => {
    await page.goto(BASE + "/contact/", { waitUntil: "load" });
    const form = page.locator("form[data-shipsite-contact]");
    await form.waitFor({ timeout: 15000 });
    const fields = await form.locator("input, textarea").count();
    assert(fields >= 2, `the form has ${fields} fields`);
    await page.fill('form[data-shipsite-contact] input[name="name"]', "验收测试").catch(() => {});
    await page.fill('form[data-shipsite-contact] input[name="email"]', "verify@example.com");
    await page.fill(
      'form[data-shipsite-contact] textarea[name="message"]',
      `verify-live ${BROWSER} run: 这是一封来自站点自检的信，用来确认表单把消息存进了站点的库。`,
    );
    await form.locator('button[type="submit"]').click();
    const status = page.locator("[data-shipsite-status]");
    await page.waitForFunction(
      () => {
        const element = document.querySelector("[data-shipsite-status]");
        return !!element && (element.textContent || "").trim().length > 0 && element.getAttribute("data-state") !== "idle";
      },
      { timeout: 20000 },
    );
    const text = (await status.innerText()).trim();
    const state = await status.getAttribute("data-state");
    assert(state === "ok", `the form answered "${text}" (${state})`);
    return text.slice(0, 60);
  });
}

async function runLinks(page) {
  await check("site links", async () => {
    await page.goto(BASE + "/", { waitUntil: "load" });
    const hrefs = await page.evaluate(() =>
      Array.from(document.querySelectorAll("header a[href], footer a[href]"))
        .map((anchor) => anchor.getAttribute("href") || "")
        .filter((href) => href.startsWith("/"))
        .filter((href) => !href.startsWith("/api/")),
    );
    const unique = Array.from(new Set(hrefs));
    assert(unique.length >= 6, `the chrome links only ${unique.length} pages`);
    const broken = [];
    for (const href of unique) {
      const response = await page.request.get(BASE + href, { maxRedirects: 5 }).catch(() => null);
      if (!response || response.status() >= 400) broken.push(`${href} → ${response ? response.status() : "no answer"}`);
    }
    assert(broken.length === 0, broken.join(", "));
    return `${unique.length} links`;
  });
}

const engine = BROWSER === "webkit" ? webkit : chromium;
const browser = await engine.launch();

const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
// The tool's copy button writes to the clipboard; without the permission a headless
// browser reports the manual-selection fallback instead of exercising the real path.
// WebKit knows neither clipboard permission name and rejects the whole context when
// it is asked for them ("Unknown permission: clipboard-write" surfaced at newPage),
// so only Chromium is granted them.
if (BROWSER === "chromium") {
  try {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
  } catch {
    /* without the permission the copy control still reports its fallback line */
  }
}
const page = await context.newPage();
watch(page);

await check("every page renders", async () => {
  const bad = [];
  for (const route of ROUTES) {
    const response = await page.goto(BASE + route, { waitUntil: "load" });
    if (!response || response.status() !== 200) {
      bad.push(`${route} → ${response ? response.status() : "no answer"}`);
      continue;
    }
    const shape = await page.evaluate(() => ({
      headings: document.querySelectorAll("h1").length,
      text: (document.querySelector("main")?.innerText || "").trim().length,
    }));
    if (shape.headings !== 1) bad.push(`${route} has ${shape.headings} h1`);
    if (shape.text < 200) bad.push(`${route} main text ${shape.text} chars`);
    await noOverflow(page, 1440, route);
  }
  assert(bad.length === 0, bad.join("; "));
  return `${ROUTES.length} pages`;
});

for (const route of ROUTES) {
  await page.goto(BASE + route, { waitUntil: "load" });
  await noOverflow(page, 1440, route);
}

await runHomeFlows(page, "desktop");
await runContact(page, "desktop");
await runLinks(page);

if (BROWSER === "chromium") {
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  // A real phone grants clipboard access to the page when the button is pressed;
  // without it the headless context refuses the write and reports a false failure.
  try {
    await phone.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
  } catch {
    /* the copy control falls back to its manual-selection line */
  }
  await phone.addInitScript(() => {
    try {
      delete Navigator.prototype.gpu;
    } catch {
      /* older engines */
    }
  });
  const phonePage = await phone.newPage();
  watch(phonePage);

  await check("phone pages fit", async () => {
    const wide = [];
    for (const route of ROUTES) {
      const response = await phonePage.goto(BASE + route, { waitUntil: "load" });
      if (!response || response.status() !== 200) wide.push(`${route} → ${response ? response.status() : "no answer"}`);
      const width = await noOverflow(phonePage, 390, route);
      if (width > 391) wide.push(`${route} scrollWidth ${width}`);
    }
    assert(wide.length === 0, wide.join("; "));
    return `${ROUTES.length} pages at 390`;
  });

  await runHomeFlows(phonePage, "phone");

  await check("phone menu", async () => {
    await phonePage.goto(BASE + "/", { waitUntil: "load" });
    // The chrome opens its phone menu with a <details>/<summary> pair: a labelled
    // disclosure that reports its state through [open].
    const menu = phonePage.locator("header details.chrome-menu").first();
    assert((await menu.count()) > 0, "the phone header has no menu");
    const toggle = menu.locator("summary").first();
    const label = await toggle.getAttribute("aria-label");
    assert(label && label.trim().length > 0, "the menu toggle has no label");
    assert(!(await menu.getAttribute("open")), "the phone menu starts open");
    await toggle.click();
    await phonePage.waitForTimeout(250);
    assert((await menu.getAttribute("open")) !== null, "the menu toggle does not open the menu");
    const links = await phonePage.locator("header .chrome-menu-panel a:visible").count();
    assert(links >= 2, `the phone menu shows ${links} links`);
    return `${label} · ${links} links`;
  });

  await phone.close();
}

await context.close();
await browser.close();

const failed = results.controls.filter((entry) => !entry.ok);
const clean =
  failed.length === 0 &&
  results.overflow.length === 0 &&
  results.consoleErrors.length === 0 &&
  results.failedRequests.length === 0;

console.log(
  "VERIFY_LIVE " +
    JSON.stringify({
      controls: results.controls,
      overflow: results.overflow,
      consoleErrors: results.consoleErrors,
      failedRequests: results.failedRequests,
      browser: BROWSER,
      url: BASE,
    }),
);

process.exit(clean ? 0 : 1);
