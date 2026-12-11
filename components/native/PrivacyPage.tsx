// 需求雷达 · 隐私政策
//
// 读者来这里问一件事：我输入的方向去哪了。所以首屏就回答，左边一列目录让他
// 直接跳到关心的那一条，右边按内容里的顺序摊开每一节，末尾回到工具本身。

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

export default function PrivacyPage({ route, content, config }: Props) {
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
