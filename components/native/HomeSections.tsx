import { renderCopy } from "@/lib/render-copy";
import { Section, Points } from "@/components/Layout";

export type PageJson = { h1?: string; heroText?: string; title?: string; description?: string; faqTitle?: string; sections: { id?: string; title?: string; body?: string; lead?: string; items?: unknown[]; steps?: unknown[]; table?: unknown }[]; faq?: { question: string; answer: string }[] };
export type NativeRouteProps = { route: { path: string }; content: PageJson; config: Record<string, unknown> };

const toText = (v: unknown): string => (typeof v === "string" ? v : Array.isArray(v) ? v.map(toText).join(" ") : v && typeof v === "object" && "text" in (v as object) ? String((v as { text: unknown }).text) : "");

export function RenderSection({ s }: { s: PageJson["sections"][number] }) {
  const items = (s.items ?? s.steps ?? []).map((it, i) => {
    const o = (typeof it === "object" && it ? it : { body: String(it) }) as Record<string, unknown>;
    return { title: o.title ? toText(o.title) : undefined, text: toText(o.body ?? o.text ?? ""), key: String(i) };
  });
  const table = s.table as { caption?: string; columns?: string[]; rows?: { cells: string[] }[] } | undefined;
  return (
    <Section key={s.id} id={s.id} title={s.title} lead={s.lead}>
      {s.body ? <p className="inner-body">{renderCopy(s.body)}</p> : null}
      {table?.rows?.length && table.columns ? (
        <div className="ss-scroll">
          <table className="ss-table">
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead><tr>{table.columns.map((h: string, i: number) => <th key={i} scope="col">{h}</th>)}</tr></thead>
          <tbody>{table.rows.map((r: { cells: string[] }, i: number) => <tr key={i}>{r.cells.map((c, j) => <td key={j}>{renderCopy(c)}</td>)}</tr>)}</tbody>
          </table></div>
      ) : null}
      {items.length ? <Points items={items} /> : null}
    </Section>
  );
}

export function HomeSections({ content }: { content: PageJson }) {
  return <div className="home-sections">{content.sections.map((s) => <RenderSection key={s.id} s={s} />)}</div>;
}
