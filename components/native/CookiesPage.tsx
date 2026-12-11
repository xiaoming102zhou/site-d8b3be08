// 需求雷达 · Cookie 说明
//
// 访客真正想知道的是「我能关掉吗」。每一节左边一句标题、右边一句实话，按内容
// 顺序排下来；末尾把去工具和去隐私政策的两个方向都留着。

import type { PageContent } from "../../lib/content";
import { uiStringsFor } from "../../lib/ui-strings";
import type { ChromeConfig } from "../site/SiteChrome";
import { RichText } from "./RichText";
import { PageShell } from "./PageShell";
import { CopyTable, type CopySection } from "./DocParts";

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

export default function CookiesPage({ route, content, config }: Props) {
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
        </header>

        <div className="cookie-list">
          {sections.map((section) => (
            <section className="cookie-row" id={section.id} key={section.id} aria-labelledby={`${section.id}-title`}>
              <h2 id={`${section.id}-title`}>{section.title}</h2>
              <div className="cookie-copy">
                {section.body ? (
                  <p>
                    <RichText text={section.body} />
                  </p>
                ) : null}
                {(section.items ?? []).length > 0 ? (
                  <ul>
                    {(section.items ?? []).map((item, index) => (
                      <li key={index}>
                        {item.title ? <strong>{item.title}</strong> : null}
                        {item.title && item.body ? " " : null}
                        {item.body ? <RichText text={item.body} /> : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {section.table ? <CopyTable table={section.table} checkedLabel={t.docTableChecked} /> : null}
              </div>
            </section>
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
