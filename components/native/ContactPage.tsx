"use client";
import { useState } from "react";
import { uiStringsFor } from "@/lib/ui-strings";
import { InnerPage, type PageJson } from "./InnerPage";
import contentJson from "@/content/contact.json";

const content = contentJson as unknown as PageJson;

export function ContactForm() {
  const t = uiStringsFor("en");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [retention, setRetention] = useState("");
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setBusy(true); setStatus(t.contactSending);
    try {
      const r = await fetch("/api/_site/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(data)) });
      const j = await r.json().catch(() => ({})) as { ok?: boolean; retentionDays?: number; error?: string };
      if (r.ok && j.ok) { setStatus(t.contactSent); form.reset(); }
      else setStatus(t.contactFailed);
    } catch { setStatus(t.contactFailed); }
    setBusy(false);
  }
  return (
    <form className="contact-form" data-shipsite-contact onSubmit={onSubmit}>
      <label htmlFor="c-name">{t.contactName}</label>
      <input id="c-name" name="name" autoComplete="name" />
      <label htmlFor="c-email">{t.contactEmail}</label>
      <input id="c-email" type="email" name="email" required autoComplete="email" />
      <label htmlFor="c-message">{t.contactMessage}</label>
      <textarea id="c-message" name="message" rows={6} required />
      <p className="contact-retention" data-shipsite-retention>{retention || t.contactRetention}</p>
      <button className="ss-btn ss-btn-primary" type="submit" aria-busy={busy}>{busy ? t.contactSending : t.contactSend}</button>
      <p data-shipsite-status role="status" aria-live="polite">{status}</p>
    </form>
  );
}

export default function ContactPage() {
  const sections = content.sections;
  const [first, ...rest] = sections;
  return (
    <InnerPage content={{ ...content, sections: rest }}>
      {first ? <SectionCopy s={first} /> : null}
      <ContactForm />
    </InnerPage>
  );
}

function SectionCopy({ s }: { s: { id?: string; title?: string; body?: string; items?: unknown[] } }) {
  const { Section, Points } = require("@/components/Layout") as typeof import("@/components/Layout");
  const t = uiStringsFor("en");
  return (
    <Section id={s.id} title={s.title}>
      {s.body ? <p className="inner-body">{s.body}</p> : null}
      {s.items?.length ? <Points items={s.items.map((it, i) => { const o = (typeof it === "object" && it ? it : { body: String(it) }) as Record<string, unknown>; return { title: o.title ? String(o.title) : undefined, text: String(o.body ?? ""), key: String(i) }; })} /> : null}
      <p className="contact-line">{t.contactRetention}</p>
    </Section>
  );
}
