// 需求雷达 · 隐私政策
//
// 读者来这里问一件事：我输入的方向去哪了。所以首屏就回答，左边一列目录让他
// 直接跳到关心的那一条，右边按内容里的顺序摊开每一节，末尾回到工具本身。

import type { PageContent } from "../../lib/content";
import { formatMessage, uiStringsFor } from "../../lib/ui-strings";
import type { ChromeConfig } from "../site/SiteChrome";
import { PageShell } from "./PageShell";
import { CopySections, DocHead, DocToc, type CopySection } from "./DocParts";

type Props = {
  route: { path: string };
  content: PageContent;
  config: ChromeConfig;
};

type LegalContent = {
  h1: string;
  heroText: string;
  lastUpdated?: string;
  sections: CopySection[];
};

export default function PrivacyPage({ route, content, config }: Props) {
  const c = content as unknown as LegalContent;
  const t = uiStringsFor(config.language ?? "zh");
  const sections = c.sections ?? [];

  return (
    <PageShell config={config} activePath={route.path}>
      <main id="main" className="page-main doc-page">
        <DocHead h1={c.h1} heroText={c.heroText} lastUpdated={
            c.lastUpdated
              ? {
                  dateTime: c.lastUpdated,
                  text: formatMessage(t.docLastUpdated, { date: c.lastUpdated }),
                }
              : undefined
          }
        />

        <div className="doc-layout">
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
