// 需求雷达 · 退款与取消
//
// 买之前读退款页的人只问：什么时候能退、怎么取消。首屏一句话把两个答案都给出，
// 下面按内容顺序讲清楚，再把这一档值多少钱摆回价格页，末尾回到工具。

import type { PageContent } from "../../lib/content";
import { uiStringsFor } from "../../lib/ui-strings";
import type { ChromeConfig } from "../site/SiteChrome";
import { RichText } from "./RichText";
import { PageShell } from "./PageShell";
import { CopySections, DocToc, type CopySection } from "./DocParts";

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

export default function RefundPage({ route, content, config }: Props) {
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

        <div className="doc-layout doc-layout-narrow">
          <article className="doc-article">
            <CopySections sections={sections} checkedLabel={t.docTableChecked} />
          </article>
          <DocToc sections={sections} label={t.docTocLabel} />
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
