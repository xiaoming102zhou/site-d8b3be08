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
    name: "免费",
    price_usd: 0,
    period: "none",
    limits: { exports_per_month: 0, worklist_cards_per_export: 3, saved_directions: 5 },
    entitlements: [
      "输入一个方向就出卡片：谁在痛、抱怨原文、原帖链接全都能看，能点回原帖核对",
      "一键复制开工清单，每次最多 3 张卡",
      "浏览器里收藏 5 个方向，下次打开还在",
      "不用注册、不用登录，卡片数据不上传任何服务器",
    ],
    checkout: false,
  },
  {
    id: "pro",
    name: "开工档",
    price_usd: 19,
    intro_usd: 9,
    intro_first_month: true,
    price_annual_usd: 190,
    period: "month",
    most_popular: true,
    limits: { exports_per_month: 60, worklist_cards_per_export: 25, category_briefs_per_month: 4 },
    entitlements: [
      "一个类目一次带走 25 张卡：表格式的开工清单直接进你的文档，不用一条条复制",
      "每周一份写好的类目简报：新卡、谁在痛、现有工具缺的那一步，你不用再自己扫一遍社区",
      "收藏的方向跟着账号走，换台电脑接着看",
      "卡片的十栏全字段一次导出，缺哪栏一眼看到",
      "每月 60 次整类目导出，每次最多 25 张卡，每周 4 份类目简报",
    ],
    checkout: true,
  },
  {
    id: "pro-annual",
    name: "开工档",
    price_usd: 190,
    period: "year",
    annual_of: "pro",
    limits: { exports_per_month: 60, worklist_cards_per_export: 25, category_briefs_per_month: 4 },
    entitlements: [
      "一个类目一次带走 25 张卡：表格式的开工清单直接进你的文档，不用一条条复制",
      "每周一份写好的类目简报：新卡、谁在痛、现有工具缺的那一步，你不用再自己扫一遍社区",
      "收藏的方向跟着账号走，换台电脑接着看",
      "卡片的十栏全字段一次导出，缺哪栏一眼看到",
      "每月 60 次整类目导出，每次最多 25 张卡，每周 4 份类目简报",
    ],
    checkout: true,
  },
  {
    id: "studio",
    name: "工作室档",
    price_usd: 49,
    price_annual_usd: 490,
    period: "month",
    limits: { exports_per_month: 300, worklist_cards_per_export: 120, category_briefs_per_month: 4, custom_verifications_per_month: 1 },
    entitlements: [
      "一次把一个类目的 120 张卡全带走，几条产品线一起评估，不用分几次",
      "每月让编辑替你核一个方向：原帖逐条点开、字段补全，交回来的是一份能直接开工的版本",
      "新卡比免费档早 7 天看到",
      "每月 300 次导出，每次最多 120 张卡，每月 1 次人工核验",
    ],
    checkout: true,
  },
  {
    id: "studio-annual",
    name: "工作室档",
    price_usd: 490,
    period: "year",
    annual_of: "studio",
    limits: { exports_per_month: 300, worklist_cards_per_export: 120, category_briefs_per_month: 4, custom_verifications_per_month: 1 },
    entitlements: [
      "一次把一个类目的 120 张卡全带走，几条产品线一起评估，不用分几次",
      "每月让编辑替你核一个方向：原帖逐条点开、字段补全，交回来的是一份能直接开工的版本",
      "新卡比免费档早 7 天看到",
      "每月 300 次导出，每次最多 120 张卡，每月 1 次人工核验",
    ],
    checkout: true,
  },
  {
    id: "pack",
    name: "单类目深度包",
    price_usd: 39,
    period: "none",
    limits: { exports_per_month: 1, worklist_cards_per_export: 120, categories: 1, redeliveries: 1 },
    entitlements: [
      "只买一个类目：这个类目最多 120 张卡和十栏全字段表格一次给你，不订阅、不续费",
      "我们给这个类目上新之后，可以再下载一次",
      "1 个类目、1 次交付，含 1 次上新补发",
    ],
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

const GOOGLE_STATE_TTL_MS = 600_000;
const GOOGLE_PROOF_COOKIE_PREFIX = "shipsite_oauth_proof_";

function randomHex(bytes = 16) {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function googleProofCookieName(state) {
  return `${GOOGLE_PROOF_COOKIE_PREFIX}${state}`;
}

function googleProofCookie(request, state, proof, maxAge = GOOGLE_STATE_TTL_MS / 1000) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${googleProofCookieName(state)}=${encodeURIComponent(proof)}; Path=/; HttpOnly; SameSite=Lax${secure}; Max-Age=${maxAge}`;
}

async function ensureGoogleStateTable(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_google_oauth_states (
    state_hash TEXT PRIMARY KEY,
    proof_hash TEXT NOT NULL,
    expires_at_ms INTEGER NOT NULL,
    used_at_ms INTEGER
  )`).run();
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

  // 契约：id 是 msg_ + 16 位十六进制，payload 是这条留言的 JSON，path 是它从哪一页发来。
  const id =
    "msg_" +
    Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
  const path = text(body.path, 300) || "/contact/";
  const payload = JSON.stringify({
    name,
    email,
    message,
    topic,
    user_agent: text(request.headers.get("user-agent"), 300),
  });

  try {
    await env.DB.prepare(
      "INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)",
    )
      .bind(id, path, payload, new Date().toISOString())
      .run();
  } catch (error) {
    return json({ ok: false, error: "storage_failed" }, 500);
  }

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

async function handleGoogleStart(request, env) {
  const url = new URL(request.url);
  if (!signInConfigured(env)) {
    const wantsPage = String(request.headers.get("accept") ?? "").includes("text/html");
    if (wantsPage) return seeOther("/?sign_in=google_auth_not_configured");
    return json({ error: "google_auth_not_configured" }, 409);
  }
  if (!env.DB) return seeOther("/?sign_in=failed");

  // Keep each attempt independent. A second tab must not overwrite the first
  // tab's state, and the proof is stored only as a hash in the database.
  const state = randomHex();
  const proof = randomHex();
  const expiresAt = Date.now() + GOOGLE_STATE_TTL_MS;
  await ensureGoogleStateTable(env.DB);
  await env.DB.prepare(
    "INSERT INTO shipsite_google_oauth_states (state_hash, proof_hash, expires_at_ms) VALUES (?, ?, ?)",
  ).bind(await sha256Hex(state), await sha256Hex(proof), expiresAt).run();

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
      "set-cookie": googleProofCookie(request, state, proof),
      "cache-control": "no-store",
    },
  });
}

async function handleGoogleCallback(request, env) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!signInConfigured(env) || !env.DB || !code || !state || !/^[0-9a-f]{32}$/.test(state)) {
    return seeOther("/?sign_in=failed");
  }

  // Validate the proof for this exact state, then consume it conditionally
  // before contacting Google. The conditional update makes duplicate or
  // concurrent callbacks fail closed while allowing callbacks in either order.
  const proof = cookieValue(request, googleProofCookieName(state));
  if (!/^[0-9a-f]{32}$/.test(proof)) return seeOther("/?sign_in=failed");
  await ensureGoogleStateTable(env.DB);
  const stateHash = await sha256Hex(state);
  const consumed = await env.DB.prepare(
    "UPDATE shipsite_google_oauth_states SET used_at_ms = ? WHERE state_hash = ? AND proof_hash = ? AND expires_at_ms > ? AND used_at_ms IS NULL RETURNING state_hash",
  ).bind(Date.now(), stateHash, await sha256Hex(proof), Date.now()).first();
  if (!consumed) return seeOther("/?sign_in=failed");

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
  if (path === "/api/_site/events") {
    if (method !== "POST") return json({ error: "method_not_allowed" }, 405);
    return handleSiteEvent(request, env);
  }

  return json({ error: "not_found" }, 404);
}

// The measurement kit (lib/shipsite-events.ts, platform-owned) posts here with
// fetch keepalive or navigator.sendBeacon. An event the page sends is always
// answered 2xx: a visitor's page must never carry a failed request because a
// row could not be written (Mashup Maker, 2026-11-14). Names the Worker writes
// itself (a purchase or a refund comes from the payment webhook) are refused
// from a browser, so a page cannot report money it did not take.
const SERVER_ONLY_EVENTS = new Set(["purchase", "refund", "checkout_started", "checkout_completed"]);

function eventId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return "evt_" + Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function handleSiteEvent(request, env) {
  let body = null;
  try {
    body = await request.json();
  } catch {
    return json({ ok: true, stored: 0 }, 202);
  }
  const events = Array.isArray(body) ? body.slice(0, 20) : body ? [body] : [];
  const db = env?.DB;
  if (!db) return json({ ok: true, stored: 0 }, 202);
  const now = new Date().toISOString();
  const country = request.cf?.country ?? null;
  const statements = [];
  for (const event of events) {
    const name = String(event?.name ?? "").trim().slice(0, 40);
    if (!/^[a-z][a-z0-9_]{1,39}$/.test(name) || SERVER_ONLY_EVENTS.has(name)) continue;
    let props = null;
    try {
      props = event?.props && typeof event.props === "object" ? JSON.stringify(event.props).slice(0, 2000) : null;
    } catch {
      props = null;
    }
    const path = typeof event?.path === "string" ? event.path.slice(0, 200) : null;
    statements.push(
      db
        .prepare("INSERT INTO shipsite_events (id, name, path, props, country, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .bind(eventId(), name, path, props, country, now),
    );
  }
  if (!statements.length) return json({ ok: true, stored: 0 }, 202);
  try {
    await db.batch(statements);
  } catch (error) {
    console.warn(`site-event-insert-failed: ${error?.message ?? error}`);
  }
  return json({ ok: true, stored: statements.length }, 202);
}
