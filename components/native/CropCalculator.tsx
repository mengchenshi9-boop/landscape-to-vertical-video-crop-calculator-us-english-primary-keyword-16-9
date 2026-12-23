"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { computeCrop, TARGET_RATIO, type CropResult, type Position, type Target } from "@/lib/crop-math";
import { cropLines } from "@/lib/crop-math";
import type { UiStrings } from "@/lib/ui-strings";

const DEFAULTS = { width: 1920, height: 1080, target: "9/16" as Target, position: "center" as Position, custom: 50 };

/** The 16:9 frame with the crop window drawn in it, scaled from the real numbers. */
function FrameDiagram({ r, srcW, srcH, target, t }: { r: CropResult; srcW: number; srcH: number; target: Target; t: UiStrings }) {
  const [tw, th] = TARGET_RATIO[target];
  const W = 560, H = 315;
  const scale = Math.min(W / srcW, H / srcH);
  const fw = srcW * scale, fh = srcH * scale, fx = (W - fw) / 2, fy = (H - fh) / 2;
  const cw = r.width * scale, ch = r.height * scale;
  const lost = Math.round(100 - r.keptPercent);
  void tw; void th;
  return (
    <figure className="crop-fig" data-crop-figure>
      <svg viewBox={`0 0 ${W} ${H}`} width="560" height="315" role="img" aria-label={t.cropDiagramAlt} data-crop-frame className="crop-frame">
        <rect x={fx} y={fy} width={fw} height={fh} fill="#22301F" />
        <rect x={fx + r.x * scale} y={fy} width={cw} height={ch} fill="#CDE84A" fillOpacity="0.18" data-crop-window className="crop-window" />
        <rect x={fx} y={fy} width={r.x * scale} height={fh} fill="#17231B" fillOpacity="0.45" />
        <rect x={fx + (r.x + r.width) * scale} y={fy} width={(srcW - r.x - r.width) * scale} height={fh} fill="#17231B" fillOpacity="0.45" />
        <line x1={fx + r.x * scale} y1={fy} x2={fx + r.x * scale} y2={fy + fh} stroke="#CDE84A" strokeWidth="3" />
        <line x1={fx + (r.x + r.width) * scale} y1={fy} x2={fx + (r.x + r.width) * scale} y2={fy + fh} stroke="#CDE84A" strokeWidth="3" />
        <text x={fx + 12} y={fy + 30} fill="#CDE84A" fontSize="18" fontFamily="inherit">{`${srcW} x ${srcH}`}</text>
        <text x={fx + (r.x + r.width / 2) * scale} y={fy + fh / 2} textAnchor="middle" fill="#FFFFFF" fontSize="18" fontFamily="inherit">{`${r.width} x ${r.height}`}</text>
      </svg>
      <figcaption>{t.cropDiagramCaption} · {lost}% {t.cropLost.toLowerCase()}</figcaption>
    </figure>
  );
}

function legacyCopy(text: string): boolean {
  const ta = document.createElement("textarea");
  ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { ok = false; }
  document.body.removeChild(ta);
  return ok;
}

export default function CropCalculator({ strings }: { strings: UiStrings }) {
  const [width, setWidth] = useState(String(DEFAULTS.width));
  const [height, setHeight] = useState(String(DEFAULTS.height));
  const [target, setTarget] = useState<Target>(DEFAULTS.target);
  const [position, setPosition] = useState<Position>(DEFAULTS.position);
  const [custom, setCustom] = useState(String(DEFAULTS.custom));
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const srcW = Number(width), srcH = Number(height);
  const outcome = computeCrop(srcW, srcH, target, position, Number(custom));
  const result = outcome.ok ? outcome.result : null;
  const error = !outcome.ok ? ({ invalid: strings.cropErrorInvalid, custom: strings.cropErrorCustom, wider: strings.cropErrorWider } as const)[outcome.reason] : null;
  const state = result ? "result" : "error";

  const submit = (e: FormEvent) => { e.preventDefault(); if (result) void copy(); };
  const copy = async () => {
    if (!result) return;
    const text = cropLines(result);
    // navigator.clipboard is absent on an insecure origin or an older browser: fall back to a hidden textarea.
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch { ok = legacyCopy(text); }
    setCopied(ok);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section className="ss-tool crop-tool" aria-label={strings.cropToolLabel} data-capability="crop-calculator" data-operation="tool-spec" data-state={state} data-error={error && !outcome.ok ? outcome.reason : undefined}>
      <form className="crop-form" onSubmit={submit} noValidate>
        <div className="ss-fields" data-columns={2}>
          <div className="ss-field">
            <label className="ss-field-label" htmlFor="crop-w">{strings.cropWidth}</label>
            <div className="ss-field-control"><input id="crop-w" data-tool-input="source-width" type="number" inputMode="numeric" min={1} step={1} placeholder="1920" value={width} onChange={(e) => setWidth(e.target.value)} /></div>
          </div>
          <div className="ss-field">
            <label className="ss-field-label" htmlFor="crop-h">{strings.cropHeight}</label>
            <div className="ss-field-control"><input id="crop-h" data-tool-input="source-height" type="number" inputMode="numeric" min={1} step={1} placeholder="1080" value={height} onChange={(e) => setHeight(e.target.value)} /></div>
          </div>
          <div className="ss-field">
            <label className="ss-field-label" htmlFor="crop-t">{strings.cropTarget}</label>
            <div className="ss-field-control">
              <select id="crop-t" data-tool-input="target" value={target} onChange={(e) => setTarget(e.target.value as Target)}>
                <option value="9/16">{strings.cropOpt916}</option>
                <option value="4/5">{strings.cropOpt45}</option>
                <option value="1/1">{strings.cropOpt11}</option>
              </select>
            </div>
          </div>
          <div className="ss-field">
            <label className="ss-field-label" htmlFor="crop-p">{strings.cropPosition}</label>
            <div className="ss-field-control">
              <select id="crop-p" data-tool-input="position" value={position} onChange={(e) => setPosition(e.target.value as Position)}>
                <option value="center">{strings.cropPosCenter}</option><option value="left">{strings.cropPosLeft}</option><option value="right">{strings.cropPosRight}</option><option value="custom">{strings.cropPosCustom}</option>
              </select>
            </div>
          </div>
          {position === "custom" ? (
            <div className="ss-field">
              <label className="ss-field-label" htmlFor="crop-x">{strings.cropCustomX}</label>
              <div className="ss-field-control"><input id="crop-x" data-tool-input="offset-percent" type="number" inputMode="numeric" min={0} max={100} step={1} placeholder="50" value={custom} aria-describedby="crop-x-hint" onChange={(e) => setCustom(e.target.value)} /></div>
              <p className="ss-field-hint" id="crop-x-hint">{strings.cropCustomHint}</p>
            </div>
          ) : null}
        </div>
        <div className="crop-actions">
          <button type="button" className="ss-primary capability-actions" data-copy-crop aria-disabled={!result} onClick={(e) => { e.preventDefault(); copy(); }}>{copied ? strings.cropCopied : strings.cropCopy}</button>
          
        </div>
        {error ? <p className="crop-error" role="alert" data-error-text>{error}</p> : null}
      </form>
      {result ? (
        <div className="crop-result" data-crop-output data-tool-output>
          <p className="crop-answer">{result.width} x {result.height}</p>
          <dl className="crop-figures">
            <div><dt>{strings.cropSize}</dt><dd>{result.width} x {result.height} px</dd></div>
            <div><dt>{strings.cropOffsetX}</dt><dd>X {result.x}</dd></div>
            <div><dt>{strings.cropOffsetY}</dt><dd>Y {result.y}</dd></div>
            <div><dt>{strings.cropKept}</dt><dd>{result.keptText}%</dd></div>
          </dl>
          <FrameDiagram r={result} srcW={srcW} srcH={srcH} target={target} t={strings} />
          
        </div>
      ) : null}
    </section>
  );
}
