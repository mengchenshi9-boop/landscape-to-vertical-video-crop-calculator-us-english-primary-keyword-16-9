import type { ReactNode } from "react";

/** Turns [label](url) in approved copy into a link; everything else is plain text. */
export function renderCopy(value: string): ReactNode {
  const text = String(value ?? "");
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <a key={i++} href={m[2]} rel={m[2].startsWith("http") ? "noopener noreferrer" : undefined}>
        {m[1]}
      </a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out.length === 1 && typeof out[0] === "string" ? out[0] : out;
}
