// 需求雷达 · 指南：需求卡片模板
//
// 读者来这里要的是一份能照着填的格式和逐字段的检查标准，不是再来一个工具。
// 所以页面是一份文档，和 /privacy/、/refund/ 同一套骨架：目录在右，正文在左，
// 按 content/guides-demand-card.json 的顺序原样摊开；空白模板那段是纯文本，
// 单独排进等宽块，好整段选中复制。收尾回到首页的检索框。
//
// 排版零件全部来自站内文档页（DocHead / DocToc / FaqList / points-list /
// page-end），不新增措辞，也不新做一套样式。

import rawGuide from "../../content/guides-demand-card.json";
import type { ChromeConfig } from "../site/SiteChrome";
import type { PageContent } from "../../lib/content";
import { uiStringsFor } from "../../lib/ui-strings";
import { PageShell } from "./PageShell";
import { EditableDemandCard } from "./EditableDemandCard";
import { RichText } from "./RichText";
import { DocHead, DocToc, FaqList, type CopyItem, type CopySection, type FaqEntry } from "./DocParts";

type GuideContent = PageContent & {
  sections?: CopySection[];
  faq?: FaqEntry[];
};

type Props = {
  route: { path: string };
  content: PageContent;
  config: ChromeConfig;
};

/** 一小节：标题 + 正文 + 逐条要点（点标题、正文各一段，站内文档同一套排法）。 */
function GuideSection({ section }: { section: CopySection }) {
  const items: CopyItem[] = section.items ?? [];
  return (
    <section className="doc-section" id={section.id} aria-labelledby={`${section.id}-title`}>
      <h2 id={`${section.id}-title`}>{section.title}</h2>
      {section.body ? (
        <p>
          <RichText text={section.body} />
        </p>
      ) : null}
      {items.length > 0 ? (
        <ul className="points-list">
          {items.map((item, index) => (
            <li key={`${section.id}-${index}`}>
              {item.title ? <h3>{item.title}</h3> : null}
              {item.body ? (
                <p>
                  <RichText text={item.body} />
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

/**
 * 空白模板那一节：正文前半段是说明，后半段是九行纯文本模板。
 * 文案用空行分隔两段、模板内部用单换行，所以按空行切开，剩下的一行一行排进
 * 等宽块——换行按文案原样保留，才谈得上「整段复制就能填」。
 */
function TemplateSection({ section, rawBody }: { section: CopySection; rawBody: string }) {
  // 站内统一的分句清洗（lib/content.ts 的 sanitizeProse）会把段内换行压成空格，
  // 模板那九行因此会挤成一段。这一节要的是「整段复制就能填」，所以用文案原文。
  const parts = (rawBody || section.body || "").split(/\n\s*\n/);
  const intro = parts[0] ?? "";
  const block = parts.slice(1).join("\n").replace(/\s+$/, "");
  return (
    <section className="doc-section" id={section.id} aria-labelledby={`${section.id}-title`}>
      <h2 id={`${section.id}-title`}>{section.title}</h2>
      {intro ? (
        <p>
          <RichText text={intro} />
        </p>
      ) : null}
      {block ? <pre className="doc-template">{block}</pre> : null}
    </section>
  );
}

export default function GuideDemandCardPage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language ?? "zh");
  const doc = content as GuideContent;
  const sections = doc.sections ?? [];
  const faq = doc.faq ?? [];
  const primary = doc.ctas?.find((cta) => cta.primary) ?? doc.ctas?.[0];
  const rawTemplateBody =
    (rawGuide as { sections?: { id?: string; body?: string }[] }).sections?.find(
      (section) => section.id === "template",
    )?.body ?? "";

  return (
    <PageShell config={config} activePath={route.path}>
      <main id="main" className="page-main doc-page">
        <DocHead h1={doc.h1} heroText={doc.heroText} />
        <div role="group" className="demand-card-guide-tool" aria-label="可编辑需求卡片示例">
          <EditableDemandCard />
        </div>

        <div className="doc-layout">
          <article className="doc-article">
            {sections.map((section) =>
              section.id === "template" ? (
                <TemplateSection key={section.id} section={section} rawBody={rawTemplateBody} />
              ) : (
                <GuideSection key={section.id} section={section} />
              ),
            )}
            {faq.length ? <FaqList faq={faq} title={t.faqTitle} /> : null}
          </article>
          <DocToc sections={sections} label={t.docTocLabel} />
        </div>

        {primary ? (
          <div className="page-end">
            <a className="button-primary" href={primary.href}>
              {primary.label}
            </a>
          </div>
        ) : null}
      </main>
    </PageShell>
  );
}
