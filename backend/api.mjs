// 需求雷达 · the site's own Worker API.
//
// The site launches free-first: sales are held (lib/site-config.json
// publicSalesAllowed=false) and no payment provider key is on this Worker, so
// every paid route puts the visitor on a page that explains the state in their
// language — never raw JSON, never a dead end. The Stripe path below switches
// itself on through env alone, never through a build flag.

// The pricing contract's tiers, in the site's own words, with the limits the
// pricing page prints. Every paid tier differs from free in exports, brief
// categories and seats, and /api/pay/plan hands each one out as its own row.
const TIERS = [
  {
    id: "free",
    name: "免费档",
    price_usd: 0,
    period: "month",
    limits: { directions_per_search: 1, exports_per_month: 0, brief_categories: 0, seats: 1 },
    entitlements: ["一次检索 1 个方向", "不做清单整包导出", "不收类目简报", "1 个席位"],
    checkout: false,
  },
  {
    id: "pro",
    name: "深度档",
    price_usd: 19,
    intro_usd: 9,
    intro_first_month: true,
    price_annual_usd: 190,
    period: "month",
    limits: { directions_per_search: 3, exports_per_month: 200, brief_categories: 1, seats: 1 },
    entitlements: ["每次检索最多 3 个方向", "每月 200 次清单导出", "1 个类目简报", "1 个席位"],
    checkout: true,
  },
  {
    id: "pro-annual",
    name: "深度档（年付）",
    price_usd: 190,
    period: "year",
    limits: { directions_per_search: 3, exports_per_month: 200, brief_categories: 1, seats: 1 },
    entitlements: ["每次检索最多 3 个方向", "每月 200 次清单导出", "1 个类目简报", "1 个席位"],
    checkout: true,
  },
  {
    id: "studio",
    name: "工作室档",
    price_usd: 49,
    price_annual_usd: 490,
    period: "month",
    limits: { directions_per_search: 10, exports_per_month: 600, brief_categories: 7, seats: 2 },
    entitlements: ["每次检索最多 10 个方向", "每月 600 次清单导出", "全部 7 个类目简报", "2 个席位"],
    checkout: true,
  },
  {
    id: "studio-annual",
    name: "工作室档（年付）",
    price_usd: 490,
    period: "year",
    limits: { directions_per_search: 10, exports_per_month: 600, brief_categories: 7, seats: 2 },
    entitlements: ["每次检索最多 10 个方向", "每月 600 次清单导出", "全部 7 个类目简报", "2 个席位"],
    checkout: true,
  },
];

const FREE_LIMITS = TIERS[0].limits;

function tierById(id) {
  return TIERS.find((tier) => tier.id === id) ?? null;
}

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers,
    },
  });
}

function seeOther(location) {
  return new Response(null, { status: 303, headers: { location, "cache-control": "no-store" } });
}

function text(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

function paymentsReady(env) {
  return Boolean(env.STRIPE_SECRET_KEY && priceIdFor(env, "pro", "month"));
}

function salesOpen(env) {
  return String(env.PUBLIC_SALES_ALLOWED ?? "") === "true" && paymentsReady(env);
}

function priceIdFor(env, tier, period) {
  const key = `STRIPE_PRICE_${String(tier).toUpperCase()}_${String(period).toUpperCase()}`;
  return env[key] ?? "";
}

function cookieValue(request, name) {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? match[1] : "";
}

// ---------------------------------------------------------------------------
// contact form

async function handleContact(request, env) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400);
  }

  const email = text(body.email, 200);
  const message = text(body.message, 8000);
  const name = text(body.name, 120);
  const topic = text(body.topic, 80);

  if (!isEmail(email)) return json({ ok: false, error: "invalid_email" }, 400);
  if (message.length < 2) return json({ ok: false, error: "empty_message" }, 400);

  if (!env.DB) return json({ ok: false, error: "storage_unavailable" }, 503);

  try {
    await env.DB.prepare(
      "INSERT INTO shipsite_contact_messages (created_at, email, name, topic, message, user_agent) VALUES (?, ?, ?, ?, ?, ?)",
    )
      .bind(
        new Date().toISOString(),
        email,
        name,
        topic,
        message,
        text(request.headers.get("user-agent"), 300),
      )
      .run();
  } catch (error) {
    return json({ ok: false, error: "storage_failed" }, 500);
  }

  return json({ ok: true, stored: true });
}

// ---------------------------------------------------------------------------
// the site's event record (owner-accounts.md, "Events")

// A page's own step: lowercase, 2-40 characters. The same rule the site's
// measurement kit uses, so an event the kit sends is one the record accepts.
const EVENT_NAME = /^[a-z][a-z0-9_]{1,39}$/;

// Written by the Worker alone (the payment webhook, whose own rows are evs_ ids);
// a browser never sends these, and the route refuses them.
const RESERVED_EVENTS = new Set(["purchase", "refund", "checkout_started", "checkout_completed"]);

function eventId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return `evt_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

function eventProps(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "{}";
  const kept = {};
  let count = 0;
  for (const [key, raw] of Object.entries(value)) {
    if (count >= 20 || !/^[a-z][a-z0-9_]{0,39}$/i.test(key)) continue;
    if (typeof raw === "string") kept[key] = raw.slice(0, 300);
    else if (typeof raw === "number" && Number.isFinite(raw)) kept[key] = raw;
    else if (typeof raw === "boolean") kept[key] = raw;
    else continue;
    count += 1;
  }
  return JSON.stringify(kept).slice(0, 4000);
}

/** A row the Worker writes itself (a checkout, a purchase, a refund): evs_ + 16 lowercase hex. */
function serverEventId() {
  return (
    "evs_" +
    Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("")
  );
}

/**
 * The Worker's own measurement (owner-accounts.md, Events): checkout, purchase and refund are written
 * here, at the moment they happen, never accepted from a browser. Test-mode payments write here too,
 * marked test: true, so a QA row and a real buyer's row are told apart.
 */
async function recordServerEvent(env, name, path, props) {
  if (!env.DB) return null;
  const id = serverEventId();
  let body = "{}";
  try {
    body = JSON.stringify(props && typeof props === "object" ? props : {}).slice(0, 1000);
  } catch {
    body = "{}";
  }
  try {
    await env.DB.prepare(
      "INSERT INTO shipsite_events (id, name, path, props, sid, probe, occurred_at) VALUES (?, ?, ?, ?, NULL, 0, ?)",
    )
      .bind(id, name, path, body, new Date().toISOString())
      .run();
    return id;
  } catch {
    return null;
  }
}

/** Whether the Worker already recorded this order's event: a webhook retry must not count twice. */
async function serverEventSeen(env, name, order) {
  if (!env.DB || !order) return false;
  try {
    const row = await env.DB.prepare(
      "SELECT id FROM shipsite_events WHERE name = ? AND json_extract(props, '$.order') = ? LIMIT 1",
    )
      .bind(name, String(order))
      .first();
    return Boolean(row);
  } catch {
    return false;
  }
}

/** A visit id, else a hash of the connecting address (never the address itself): the rate limit's key. */
function visitorKey(request, sid) {
  if (sid) return `sid:${sid}`;
  const ip =
    request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "";
  if (!ip) return "";
  let h = 0x811c9dc5;
  for (let i = 0; i < ip.length; i += 1) {
    h ^= ip.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `ip:${h.toString(16)}`;
}

const EVENTS_PER_MINUTE = 120;

/** One visitor (or one script) cannot flood the record: over the minute's budget the row is refused. */
async function overEventRate(env, visitor) {
  const window = new Date().toISOString().slice(0, 16);
  try {
    await env.DB.prepare(
      "INSERT INTO event_rate (key, window, hits) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET hits = CASE WHEN event_rate.window = excluded.window THEN event_rate.hits + 1 ELSE 1 END, window = excluded.window",
    )
      .bind(visitor, window)
      .run();
    const row = await env.DB.prepare("SELECT hits, window FROM event_rate WHERE key = ?").bind(visitor).first();
    return row?.window === window && Number(row?.hits ?? 0) > EVENTS_PER_MINUTE;
  } catch {
    return false;
  }
}

/** The record is kept 90 days: older rows (and spent rate-limit rows) go as new ones arrive, on a 2% chance. */
function pruneEvents(env) {
  if (Math.random() > 0.02 || !env.DB) return;
  const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60_000).toISOString();
  const rateCutoff = new Date(Date.now() - 60 * 60_000).toISOString().slice(0, 16);
  void env.DB.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?")
    .bind(cutoff)
    .run()
    .catch(() => {});
  void env.DB.prepare("DELETE FROM event_rate WHERE window < ?")
    .bind(rateCutoff)
    .run()
    .catch(() => {});
}

async function handleEvents(request, env) {
  if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);

  let body = {};
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "invalid_json" }, 400);
  }

  const name = text(body?.name, 40);
  if (!EVENT_NAME.test(name)) return json({ ok: false, error: "invalid_name" }, 400);
  if (RESERVED_EVENTS.has(name)) return json({ ok: false, error: "reserved_name" }, 400);

  const path = text(body?.path, 300) || "/";
  const props = eventProps(body?.props);
  const sid = /^[0-9a-f]{16}$/.test(text(body?.sid, 32)) ? text(body?.sid, 32) : null;
  // An automated browser (the measurement kit marks it inside props) is nobody's visit:
  // its row is kept for QA and never counted.
  const probe = body?.probe === 1 || body?.props?.probe === 1 || request.headers.get("x-shipsite-qa-visit") ? 1 : 0;

  if (!env.DB) return json({ ok: false, error: "storage_unavailable" }, 503);

  const visitor = visitorKey(request, sid);
  if (visitor && (await overEventRate(env, visitor))) {
    return json({ ok: false, error: "rate_limited" }, 429);
  }

  try {
    await env.DB.prepare(
      "INSERT INTO shipsite_events (id, name, path, props, sid, probe, occurred_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
      .bind(eventId(), name, path, props, sid, probe, new Date().toISOString())
      .run();
  } catch {
    return json({ ok: false, error: "storage_failed" }, 500);
  }

  pruneEvents(env);
  return json({ ok: true, stored: true });
}

// ---------------------------------------------------------------------------
// account

async function currentUser(request, env) {
  const session = cookieValue(request, "shipsite_session");
  if (!session || !env.DB) return null;
  return env.DB.prepare(
    "SELECT s.user_id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ?",
  )
    .bind(session, new Date().toISOString())
    .first()
    .catch(() => null);
}

async function handleMe(request, env) {
  const row = await currentUser(request, env);
  if (!row) {
    return json({
      signed_in: false,
      account: null,
      tier: "free",
      billing_period: null,
      export_used: 0,
      export_limit: FREE_LIMITS.exports_per_month,
    });
  }

  const plan = await env.DB.prepare(
    "SELECT tier, status FROM subscriptions WHERE user_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1",
  )
    .bind(row.user_id)
    .first()
    .catch(() => null);
  const tier = plan?.tier && tierById(plan.tier) ? plan.tier : "free";
  const limits = tierById(tier)?.limits ?? FREE_LIMITS;
  const period = new Date().toISOString().slice(0, 7);

  const usage = await env.DB.prepare("SELECT used FROM export_usage WHERE user_id = ? AND period = ?")
    .bind(row.user_id, period)
    .first()
    .catch(() => null);

  return json({
    signed_in: true,
    account: { email: row.email, name: row.name },
    user_id: row.user_id,
    tier,
    billing_period: tierById(tier)?.period ?? null,
    export_used: Number(usage?.used ?? 0),
    export_limit: limits.exports_per_month,
  });
}

function signInConfigured(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

function handleAuthConfig(env) {
  return json({ sign_in_ready: signInConfigured(env), provider: "google" });
}

function handleGoogleStart(request, env) {
  const url = new URL(request.url);
  if (!signInConfigured(env)) {
    const wantsPage = String(request.headers.get("accept") ?? "").includes("text/html");
    if (wantsPage) return seeOther("/?sign_in=google_auth_not_configured");
    return json({ error: "google_auth_not_configured" }, 409);
  }
  const state = crypto.randomUUID();
  const redirectUri = `${url.origin}/api/auth/google/callback`;
  const target = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  target.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  target.searchParams.set("redirect_uri", redirectUri);
  target.searchParams.set("response_type", "code");
  target.searchParams.set("scope", "openid email profile");
  target.searchParams.set("state", state);
  target.searchParams.set("prompt", "select_account");
  return new Response(null, {
    status: 302,
    headers: {
      location: target.toString(),
      "set-cookie": `shipsite_oauth_state=${state}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
      "cache-control": "no-store",
    },
  });
}

async function handleGoogleCallback(request, env) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expected = cookieValue(request, "shipsite_oauth_state");
  if (!signInConfigured(env) || !code || !state || state !== expected) {
    return seeOther("/?sign_in=failed");
  }

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: `${url.origin}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }).toString(),
  }).catch(() => null);
  if (!tokenResponse || !tokenResponse.ok) return seeOther("/?sign_in=failed");
  const tokens = await tokenResponse.json().catch(() => null);
  const idToken = String(tokens?.id_token ?? "");
  const payload = idToken.split(".")[1];
  let profile = null;
  try {
    profile = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return seeOther("/?sign_in=failed");
  }
  const email = text(profile?.email, 200);
  if (!isEmail(email)) return seeOther("/?sign_in=failed");
  if (!env.DB) return seeOther("/?sign_in=failed");

  const userId = `google:${text(profile.sub, 120)}`;
  const now = new Date().toISOString();
  await env.DB.prepare(
    "INSERT INTO users (id, email, name, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name",
  )
    .bind(userId, email, text(profile?.name, 200), now)
    .run();
  const session = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, "");
  const expires = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
  await env.DB.prepare("INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
    .bind(session, userId, now, expires)
    .run();

  return new Response(null, {
    status: 303,
    headers: {
      location: "/",
      "set-cookie": `shipsite_session=${session}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`,
      "cache-control": "no-store",
    },
  });
}

// ---------------------------------------------------------------------------
// export (a paid entitlement; free visitors are told what they have)

function parseCardIds(body) {
  const raw = Array.isArray(body?.card_ids) ? body.card_ids : [];
  return raw
    .map((id) => text(id, 60))
    .filter((id) => /^[a-z0-9][a-z0-9-]{1,59}$/i.test(id))
    .slice(0, 60);
}

async function handleExport(request, env) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const cardIds = parseCardIds(body);
  if (!cardIds.length) return json({ error: "no_cards" }, 400);

  const row = await currentUser(request, env);
  if (!row) {
    return json(
      {
        error: "not_signed_in",
        message: "清单导出在订阅后开放；免费档可以在结果里直接复制开工清单。",
        sign_in: "/api/auth/google/start",
      },
      401,
    );
  }

  const plan = await env.DB.prepare(
    "SELECT tier, status FROM subscriptions WHERE user_id = ? AND status = 'active' ORDER BY created_at DESC LIMIT 1",
  )
    .bind(row.user_id)
    .first()
    .catch(() => null);
  const tier = plan?.tier && tierById(plan.tier) ? plan.tier : "free";
  if (tier === "free") {
    return json(
      {
        error: "upgrade_required",
        message: "免费档可以在结果里复制清单，批量导出需要深度档或工作室档。",
        limit: FREE_LIMITS.exports_per_month,
        offer: { tier_id: "pro", price_usd: 9, then_usd: 19, period: "month", href: "/pricing/" },
      },
      403,
    );
  }

  const limits = tierById(tier)?.limits ?? FREE_LIMITS;
  const period = new Date().toISOString().slice(0, 7);
  const usage = await env.DB.prepare("SELECT used FROM export_usage WHERE user_id = ? AND period = ?")
    .bind(row.user_id, period)
    .first()
    .catch(() => null);
  const used = Number(usage?.used ?? 0);
  if (used + 1 > limits.exports_per_month) {
    return json(
      {
        error: "export_quota_exceeded",
        used,
        limit: limits.exports_per_month,
        message: "这个月的清单导出次数用完了，下个月 1 号重置。",
      },
      429,
    );
  }

  await env.DB.prepare(
    "INSERT INTO export_usage (user_id, period, used) VALUES (?, ?, 1) ON CONFLICT(user_id, period) DO UPDATE SET used = used + 1",
  )
    .bind(row.user_id, period)
    .run();

  const csv = `card_id\r\n${cardIds.join("\r\n")}\r\n`;
  return new Response(csv, {
    status: 200,
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="demand-cards-${period}.csv"`,
      "cache-control": "no-store",
      "x-export-used": String(used + 1),
      "x-export-limit": String(limits.exports_per_month),
    },
  });
}

// ---------------------------------------------------------------------------
// payments

function handleCheckout(request, env) {
  const url = new URL(request.url);
  const tier = url.searchParams.get("plan") ?? "pro";
  const target = tierById(tier);
  if (!target || !target.checkout) return seeOther("/pricing/");
  if (!salesOpen(env)) return seeOther("/pricing/?pay=setup");

  const period = String(target.period ?? "month");
  const price = priceIdFor(env, tier.replace(/-annual$/, ""), period);
  if (!price) return seeOther("/pricing/?pay=setup");

  const origin = new URL(request.url).origin;
  const form = new URLSearchParams();
  form.set("mode", "subscription");
  form.set("line_items[0][price]", price);
  form.set("line_items[0][quantity]", "1");
  form.set("success_url", `${origin}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`);
  form.set("cancel_url", `${origin}/pricing/?pay=cancelled`);
  form.set("metadata[shipsite_project_id]", env.SHIPSITE_PROJECT_ID ?? "");
  form.set("metadata[shipsite_tier_id]", tier);
  form.set("subscription_data[metadata][shipsite_tier_id]", tier);

  return fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
  })
    .then(async (response) => {
      if (!response.ok) return seeOther("/pricing/?pay=failed");
      const session = await response.json();
      if (!session?.url) return seeOther("/pricing/?pay=failed");
      // The checkout starts now, at the provider's hosted page: one row, written by the Worker.
      await recordServerEvent(env, "checkout_started", "/pricing/", {
        plan: tier,
        test: !String(env.STRIPE_SECRET_KEY ?? "").includes("_live_"),
      });
      return seeOther(session.url);
    })
    .catch(() => seeOther("/pricing/?pay=failed"));
}

async function handleReturn(request, env) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get("session_id");
  if (sessionId && env.STRIPE_SECRET_KEY && env.DB) {
    const response = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      { headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}` } },
    ).catch(() => null);
    if (response && response.ok) {
      const session = await response.json().catch(() => null);
      const tier = session?.metadata?.shipsite_tier_id;
      if (tier) return seeOther(`/?plan=${encodeURIComponent(tier)}`);
    }
  }
  return seeOther("/");
}

function handlePortal(request, env) {
  if (!paymentsReady(env)) return seeOther("/contact/?topic=billing");
  return seeOther("/contact/?topic=billing");
}

async function handleWebhook(request, env) {
  if (!env.STRIPE_SECRET_KEY || !env.STRIPE_WEBHOOK_SECRET) {
    return json({ error: "payments_not_configured" }, 503);
  }
  let event = null;
  try {
    event = await request.json();
  } catch {
    return json({ error: "invalid_payload" }, 400);
  }
  const type = String(event?.type ?? "");
  const object = event?.data?.object ?? {};
  const tier = text(object?.metadata?.shipsite_tier_id, 40);
  const amountUsd = Number(object?.amount_total ?? object?.amount_paid ?? 0) / 100;

  if (env.DB) {
    try {
      if (type === "checkout.session.completed" && tierById(tier)) {
        const userId = text(object?.client_reference_id || object?.metadata?.shipsite_user_id, 120);
        if (userId) {
          const now = new Date().toISOString();
          await env.DB.prepare(
            "INSERT INTO subscriptions (id, user_id, tier, status, amount_usd, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET tier = excluded.tier, status = excluded.status, updated_at = excluded.updated_at",
          )
            .bind(String(object.subscription ?? object.id ?? ""), userId, tier, "active", amountUsd, now, now)
            .run();
        }
      } else if (type === "charge.refunded" || type === "refund.created") {
        const order = String(object?.payment_intent ?? object?.charge ?? object?.id ?? "");
        if (!(await serverEventSeen(env, "refund", order))) {
          await recordServerEvent(env, "refund", "/pricing/", {
            plan: tier || text(object?.metadata?.shipsite_tier_id, 40) || "",
            amount_usd: Number(object?.amount_refunded ?? object?.amount ?? 0) / 100,
            order,
            test: !String(env.STRIPE_SECRET_KEY ?? "").includes("_live_"),
          });
        }
      } else if (type === "customer.subscription.deleted") {
        await env.DB.prepare("UPDATE subscriptions SET status = 'cancelled', updated_at = ? WHERE id = ?")
          .bind(new Date().toISOString(), String(object.id ?? ""))
          .run();
      }
    } catch {
      return json({ error: "storage_failed" }, 500);
    }
  }
  return json({ received: true });
}

function handlePlan(env) {
  return json({
    sales_enabled: salesOpen(env),
    currency: "usd",
    project: env.SHIPSITE_PROJECT_ID ?? null,
    plans: TIERS,
    entry_offer: {
      id: "pro-intro",
      tier_id: "pro",
      price_usd: 9,
      then_usd: 19,
      period: "month",
      terms: "首月 $9，之后 $19/月，随时可取消",
      active: salesOpen(env),
    },
  });
}

function handleStatus(env) {
  return json({
    keysBound: paymentsReady(env),
    mode: String(env.STRIPE_SECRET_KEY ?? "").startsWith("sk_live_") ? "live" : "test",
    project: env.SHIPSITE_PROJECT_ID ?? null,
    products: TIERS.filter((tier) => tier.checkout).map((tier) => ({
      tier_id: tier.id,
      price_id: priceIdFor(env, tier.id.replace(/-annual$/, ""), tier.period) || null,
    })),
  });
}

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();

  if (path === "/api/_site/contact") {
    if (method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
    return handleContact(request, env);
  }
  if (path === "/api/_site/events") return handleEvents(request, env);
  if (path === "/api/auth/me") return handleMe(request, env);
  if (path === "/api/auth/config") return handleAuthConfig(env);
  if (path === "/api/auth/google/start") return handleGoogleStart(request, env);
  if (path === "/api/auth/google/callback") return handleGoogleCallback(request, env);
  if (path === "/api/export") {
    if (method !== "POST") return json({ error: "method_not_allowed" }, 405);
    return handleExport(request, env);
  }
  if (path === "/api/pay/plan") return handlePlan(env);
  if (path === "/api/pay/status") return handleStatus(env);
  if (path === "/api/pay/checkout") return handleCheckout(request, env);
  if (path === "/api/pay/return") return handleReturn(request, env);
  if (path === "/api/pay/portal") return handlePortal(request, env);
  if (path === "/api/pay/webhook") {
    if (method !== "POST") return json({ error: "method_not_allowed" }, 405);
    return handleWebhook(request, env);
  }

  return json({ error: "not_found" }, 404);
}
