// 需求雷达 · what the deployed copy can be measured for without a browser.
//
// It reads the deployed pages and the site's own Worker API: every route answers
// a page with one h1, the sitemap lists them, the tool's DOM hooks are in the
// server-rendered home, the contact endpoint stores a real message and refuses a
// bad address, and the pricing contract is served while no checkout is offered
// (no payment keys are bound). Prints one MEASURE line per question.

const BASE = (process.env.SHIPSITE_URL || "").replace(/\/+$/, "");
if (!BASE) {
  console.error("SHIPSITE_URL is not set");
  process.exit(1);
}

const ROUTES = ["/", "/pricing/", "/contact/", "/privacy/", "/terms/", "/cookies/", "/refund/"];
const rows = [];

function measure(name, ok, value, unit, detail) {
  rows.push({ name, ok, value, unit, detail: String(detail ?? "").slice(0, 240) });
  console.log("MEASURE " + JSON.stringify(rows[rows.length - 1]));
}

function stripTags(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchText(path) {
  const response = await fetch(BASE + path, { redirect: "follow" });
  return { status: response.status, text: await response.text(), headers: response.headers };
}

// 1. every route answers a real page with one h1
{
  const broken = [];
  let worst = { route: "/", chars: 100000 };
  for (const route of ROUTES) {
    try {
      const page = await fetchText(route);
      if (page.status !== 200) {
        broken.push(`${route} ${page.status}`);
        continue;
      }
      const headings = page.text.match(/<h1[\s>][\s\S]*?<\/h1>/gi) || [];
      const text = stripTags(page.text);
      if (headings.length !== 1) broken.push(`${route} h1×${headings.length}`);
      if (text.length < 400) broken.push(`${route} ${text.length} chars`);
      if (text.length < worst.chars) worst = { route, chars: text.length };
    } catch (error) {
      broken.push(`${route} ${error.message}`);
    }
  }
  measure("routes render a page with one h1", broken.length === 0, ROUTES.length - broken.length, "pages", broken.join("; ") || `smallest ${worst.route} ${worst.chars} chars`);
}

// 2. the sitemap and robots.txt list the site's own routes
{
  try {
    const sitemap = await fetchText("/sitemap.xml");
    const robots = await fetchText("/robots.txt");
    const missing = ROUTES.filter((route) => {
      const absolute = BASE + route;
      return !sitemap.text.includes(absolute) && !(route !== "/" && sitemap.text.includes(absolute.replace(/\/$/, "")));
    });
    const hasSitemapLine = /sitemap:\s*https?:\/\//i.test(robots.text);
    measure(
      "sitemap and robots list every route",
      sitemap.status === 200 && robots.status === 200 && missing.length === 0 && hasSitemapLine,
      ROUTES.length - missing.length,
      "routes",
      missing.length || !hasSitemapLine ? `missing ${missing.join(",")} robotsSitemap=${hasSitemapLine}` : "all listed",
    );
  } catch (error) {
    measure("sitemap and robots list every route", false, 0, "routes", error.message);
  }
}

// 3. the home's server-rendered HTML carries the tool's DOM hooks
{
  try {
    const home = await fetchText("/");
    const hooks = ['data-tool-input="query"', 'data-tool-input="category"', "data-tool-output"];
    const missing = hooks.filter((hook) => !home.text.includes(hook));
    measure("home html carries the tool hooks", missing.length === 0, hooks.length - missing.length, "hooks", missing.join(",") || "query, category, output");
  } catch (error) {
    measure("home html carries the tool hooks", false, 0, "hooks", error.message);
  }
}

// 4. the contact endpoint stores a real message and refuses a bad address
{
  try {
    const bad = await fetch(BASE + "/api/_site/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "not-an-email", message: "这条应该被拒" }),
    });
    const badBody = await bad.json().catch(() => ({}));
    const good = await fetch(BASE + "/api/_site/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "measure",
        email: "measure@example.com",
        message: "measure-site-facts: 站点自检写入的一行，用来确认 D1 表在预览环境里可写。",
      }),
    });
    const goodBody = await good.json().catch(() => ({}));
    const ok = bad.status === 400 && good.status === 200 && goodBody.ok === true;
    measure("contact endpoint stores and validates", ok, good.status, "status", `bad=${bad.status} ${badBody.error ?? ""} good=${good.status} stored=${goodBody.stored ?? false}`);
  } catch (error) {
    measure("contact endpoint stores and validates", false, 0, "status", error.message);
  }
}

// 5. the pricing contract is served, and no checkout is offered while sales are closed
{
  try {
    const response = await fetch(BASE + "/api/pay/plan");
    const body = await response.json();
    const plans = Array.isArray(body.plans) ? body.plans : [];
    const paid = plans.filter((plan) => Number(plan.price_usd) > 0);
    const withLimits = plans.filter((plan) => plan.limits && typeof plan.limits === "object");
    const pricing = await fetchText("/pricing/");
    const checkoutLinks = (pricing.text.match(/data-shipsite-checkout/g) || []).length;
    const salesClosed = body.sales_enabled === false;
    const ok =
      response.status === 200 &&
      paid.length >= 2 &&
      withLimits.length === plans.length &&
      (!salesClosed || checkoutLinks === 0);
    measure(
      "pricing contract served and no checkout while sales are closed",
      ok,
      paid.length,
      "paid plans",
      `status=${response.status} sales=${body.sales_enabled} checkoutLinks=${checkoutLinks} limits=${withLimits.length}/${plans.length}`,
    );
  } catch (error) {
    measure("pricing contract served and no checkout while sales are closed", false, 0, "paid plans", error.message);
  }
}

const failed = rows.filter((row) => !row.ok);
process.exit(failed.length === 0 ? 0 : 1);
