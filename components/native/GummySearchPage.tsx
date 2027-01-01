import type { PageContent } from "../../lib/content";
import type { ChromeConfig } from "../site/SiteChrome";
import { PageShell } from "./PageShell";
import { CopySections, DocHead, DocToc, type CopySection } from "./DocParts";
import { RichText } from "./RichText";
import { uiStringsFor } from "../../lib/ui-strings";

type Props = { route: { path: string }; content: PageContent; config: ChromeConfig };

export default function GummySearchPage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language ?? "zh");
  const sections = (content.sections ?? []) as CopySection[];
  return (
    <PageShell config={config} activePath={route.path}>
      <main id="main" className="page-main doc-page">
        <DocHead h1={content.h1} heroText={content.heroText} />
        <div className="doc-layout">
          <article className="doc-article">
            <CopySections sections={sections} checkedLabel={t.docTableChecked} />
            {content.faq?.length ? (
              <section className="doc-section" id="questions">
                <h2>常见问题</h2>
                <div className="faq-list">
                  {content.faq.map((entry) => <details key={entry.question}><summary>{entry.question}</summary><p><RichText text={entry.answer} /></p></details>)}
                </div>
              </section>
            ) : null}
            <div className="page-end">
              <h2>开始一次真实检索</h2>
              <p>回到首页输入一个方向，查看需求雷达里的匹配卡片。</p>
              <a className="button-primary" href="/#tool">回首页输入一个方向</a>
            </div>
          </article>
          <DocToc sections={sections} label={t.docTocLabel} />
        </div>
      </main>
    </PageShell>
  );
}
