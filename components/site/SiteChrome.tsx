"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import config from "@/lib/site-config.json";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import "./site-chrome.css";

const links = [
  { href: "/about/", label: "About" },
  { href: "/contact/", label: "Contact" },
];



export function SkipLink() {
  return <a className="site-skip" href="#main">{uiStringsFor("en").skipToContent}</a>;
}

export function SiteHeader({ config: cfg = config as unknown as SiteConfig, currentPath }: { config?: SiteConfig; currentPath?: string } = {}) {
  const t = uiStringsFor("en");
  const pathname = usePathname();
  const active = currentPath ?? pathname ?? "";
  const isActive = (href: string) => active.replace(/\/$/, "") === href.replace(/\/$/, "");
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="site-header-row">
      <a className="site-brand" href="/" aria-label={cfg.brandName}>
        {cfg.brandLogo ? <img className="brand-logo" src={config.brandLogo} alt="" width="28" height="28" /> : null}
        <span className="brand-wordmark">16:9 Crop Calculator</span>
      </a>
      <nav className="site-nav" aria-label="Site">
        {config.nav.map((l) => (
          <a key={l.href} href={l.href} aria-current={isActive(l.href) ? "page" : undefined}>{l.label}</a>
        ))}
        {links.map((l) => (
          <a key={l.href} href={l.href} aria-current={isActive(l.href) ? "page" : undefined}>{l.label}</a>
        ))}
      </nav>
      <button type="button" className="site-menu" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
        {open ? t.menuClose : t.menuOpen}
      </button>
      </div>
      {open ? (
        <nav id="site-menu" className="site-menu-panel" aria-label="Site">
          {[...cfg.nav, ...links].map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</a>
          ))}
        </nav>
      ) : null}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-grid">
        {config.footerGroups.map((g) => (
          <div key={g.title} className="site-footer-col">
            <p className="site-footer-title">{g.title}</p>
            <ul>
              {g.links.map((l) => (
                <li key={l.href}><a href={l.href}>{l.label}</a></li>
              ))}
            </ul>
          </div>
        ))}
        <div className="site-footer-col site-footer-brand">
          <p className="site-footer-title">{config.brandName}</p>
          <p>Crop figures for 9:16, 4:5 and 1:1 from any landscape frame.</p>
        </div>
      </div>
      <div className="site-footer-inner">
      <p className="site-smallprint">{config.footerNote ? <span>{config.footerNote} </span> : null}© {new Date().getFullYear()} {config.brandName}</p>
      </div>
    </footer>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
    </>
  );
}
