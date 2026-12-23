// Contact form and aggregate site events, kept in the D1 bound as DB.
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const hex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n))).map((b) => b.toString(16).padStart(2, "0")).join("");

async function readJson(request) {
  try {
    const text = await request.text();
    if (text.length > 20000) return null;
    return JSON.parse(text);
  } catch { return null; }
}

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const rateKey = request.headers.get("x-shipsite-qa-visit") || (request.headers.get("cf-connecting-ip") || "local");

  if (path === "/api/_site/contact") {
    if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
    if (!env.DB) return json({ ok: false, error: "not_connected" }, 503);
    const body = await readJson(request);
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: "invalid_email" }, 400);
    if (!message || message.length > 8000) return json({ ok: false, error: "invalid_message" }, 400);
    const payload = {};
    for (const [k, v] of Object.entries(body)) {
      if (typeof v === "string" && k.length <= 40) payload[k] = v.slice(0, 8000);
    }
    try {
      const hourAgo = new Date(Date.now() - 3600e3).toISOString();
      const ref = request.headers.get("referer");
      const source = ref ? new URL(ref).pathname : "/";
      const count = await env.DB.prepare("SELECT COUNT(*) AS c FROM shipsite_contact_messages WHERE created_at > ? AND json_extract(payload, '$.ip') = ?").bind(hourAgo, rateKey).first("c");
      // 5 messages an hour per visitor (per QA visit on the preview).
      if (Number(count) >= 5) return json({ ok: false, error: "rate_limited" }, 429);
      const id = "msg_" + hex(8);
      const createdAt = new Date().toISOString();
      await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)").bind(id, source, JSON.stringify({ ...payload, ip: rateKey }), createdAt).run();
      return json({ ok: true, retentionDays: 90 });
    } catch (error) {
      console.error("contact-store-failed", error?.message);
      return json({ ok: false, error: "store_failed" }, 500);
    }
  }

  if (path === "/api/_site/events") {
    if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405);
    const body = await readJson(request);
    if (!body || typeof body.name !== "string") return json({ ok: false, error: "invalid_event" }, 400);
    const name = body.name.slice(0, 64);
    // Aggregate only: no session or attempt identifiers are kept.
    const props = body.props && typeof body.props === "object" ? body.props : {};
    const summary = {};
    for (const k of ["path", "tool", "state", "error", "reason", "retry", "duration_ms", "target", "site_version_id", "probe", "funnel", "moment", "offer"]) {
      const v = props[k];
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") summary[k] = String(v).slice(0, 200);
    }
    if (env.DB) {
      try {
        await env.DB.prepare("INSERT INTO shipsite_events (name, path, props, created_at) VALUES (?, ?, ?, ?)").bind(name, typeof body.path === "string" ? body.path.slice(0, 200) : "/", JSON.stringify(summary), new Date().toISOString()).run();
      } catch (error) { console.error("event-store-failed", error?.message); }
    }
    return json({ ok: true });
  }

  if (path.startsWith("/api/")) return json({ ok: false, error: "not_found" }, 404);
  return null;
}
