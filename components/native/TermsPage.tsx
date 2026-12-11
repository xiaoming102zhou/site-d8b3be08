// 需求雷达 · 服务条款
//
// 条款是拿来查的，不是拿来读的：首屏把适用范围一句话放好，下面的每一节按内容
// 顺序铺成两列条目，屏幕上能扫到条款名，点进哪一条都不用滚很久。

import type { PageContent } from "../../lib/content";
import { uiStringsFor } from "../../lib/ui-strings";
import type { ChromeConfig } from "../site/SiteChrome";
import { RichText } from "./RichText";
import { PageShell } from "./PageShell";
import { CopySectionView, DocToc, type CopySection } from "./DocParts";

type Props = {
  route: { path: string };
  content: PageContent;
  config: ChromeConfig;
};

type LegalContent = {
  h1: string;
  heroText: string;
  sections: CopySection[];
};

export default function TermsPage({ route, content, config }: Props) {
  const c = content as unknown as LegalContent;
  const t = uiStringsFor(config.language ?? "zh");
  const sections = c.sections ?? [];

  return (
    <PageShell config={config} activePath={route.path}>
      <main id="main" className="page-main doc-page">
        <header className="doc-head">
          <h1>{c.h1}</h1>
          <p>
            <RichText text={c.heroText} />
          </p>
          <nav className="doc-jump" aria-label={t.docTocLabel}>
            <ul>
              {sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>{section.title}</a>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        <div className="doc-terms">
          {sections.map((section) => (
            <CopySectionView key={section.id} section={section} checkedLabel={t.docTableChecked} />
          ))}
        </div>

        <div className="page-end">
          <h2>{t.endTitle}</h2>
          <p>{t.endBody}</p>
          <a className="button-primary" href="/#tool">
            {t.endAction}
          </a>
        </div>
      </main>
    </PageShell>
  );
}
