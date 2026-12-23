"use client";
import { PageShell, SiteHeader, SiteFooter, SkipLink } from "@/components/site/SiteChrome";
import { Section, Points, Faq, Closing } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";

type SectionJson = { id?: string; title?: string; body?: string; items?: unknown[] };
export type PageJson = { h1?: string; heroText?: string; sections: SectionJson[]; faq?: { question: string; answer: string }[] };

const toText = (v: unknown): string => (typeof v === "string" ? v : Array.isArray(v) ? v.map(toText).join(" ") : v && typeof v === "object" && "text" in (v as object) ? String((v as { text: unknown }).text) : "");

/** Shared bones for the inner pages: each page file composes its own sections on them. */
export function InnerPage({ content, children, toolLink = true }: { content: PageJson; children?: React.ReactNode; toolLink?: boolean }) {
  const t = uiStringsFor("en");
  return (
    <PageShell>
      <main id="main">
        <header className="inner-head">
          <h1>{content.h1}</h1>
          {content.heroText ? <p>{renderCopy(content.heroText)}</p> : null}
        </header>
        {children}
        {content.sections.map((s) => (
          <Section key={s.id} id={s.id} title={s.title}>
            {s.body ? <p className="inner-body">{renderCopy(s.body)}</p> : null}
            {s.items?.length ? (
              <Points
                items={s.items.map((it, i) => {
                  const o = (typeof it === "object" && it ? it : { body: String(it) }) as Record<string, unknown>;
                  const text = toText(o.body ?? "");
                  return { title: o.title ? toText(o.title) : undefined, text, key: String(i) };
                })}
              />
            ) : null}
          </Section>
        ))}
        {content.faq?.length ? <Section id="faq" title="Questions"><Faq items={content.faq.map((f, i) => ({ ...f, key: String(i) }))} /></Section> : null}
        {toolLink ? <Closing id="back-to-tool" title={t.innerBackTitle} line={t.innerBackLine} action={<a className="ss-btn ss-btn-primary" href="/#crop-calculator">{t.innerBackAction}</a>} /> : null}
      </main>
    </PageShell>
  );
}


function renderCopy(value: string) {
  const text = String(value ?? "");
  const MARKUP = new RegExp("(\\*\\*[^*]+\\*\\*|\\[[^\\]]+\\]\\([^)\\s]+\\))", "g");
  const chunks = text.split(MARKUP);
  return chunks.map((chunk, index) => {
    const bold = new RegExp("^\\*\\*([^*]+)\\*\\*$").exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = new RegExp("^\\[([^\\]]+)\\]\\(([^)\\s]+)\\)$").exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
