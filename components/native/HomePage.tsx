import { PageShell } from "@/components/site/SiteChrome";
import { HeroTool, Section, Points, Faq, Closing } from "@/components/Layout";
import CropCalculator from "@/components/native/CropCalculator";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import contentJson from "@/content/home.json";
const content = contentJson as unknown as NativeRouteProps["content"];
import { HomeSections } from "./HomeSections";

export default function HomePage() {
  const t = uiStringsFor("en");
  return (
    <PageShell>
      <main id="main">
        <HeroTool id="crop-calculator" title={content.h1}>
          <CropCalculator strings={t} />
        </HeroTool>
        <HomeSections content={content} />
        {content.faq?.length ? (
          <Section id="faq" title="Questions">
            <Faq items={content.faq.map((f, i) => ({ ...f, key: String(i) }))} />
          </Section>
        ) : null}
        <Closing id="back" title={t.homeBackTitle} line={t.homeBackLine} action={<a className="ss-btn ss-btn-primary" href="#crop-calculator">{t.homeBackAction}</a>} />
      </main>
    </PageShell>
  );
}
