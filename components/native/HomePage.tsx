// 需求雷达 · 首页
//
// 首屏只有一件事：一行 h1 和工具本身（方向短语、类目、检索）。
// 导语、用法、字段、边界和问答都在工具下面，按 content.home.sections 的顺序摊开；
// 最后一个区块是问答，结尾把访客送回检索框（#tool）。

import { CopyTable, type CopyTableShape } from "./DocParts";
import { DemandRadar } from "./DemandRadar";
import { EditableDemandCard } from "./EditableDemandCard";
import { RichText } from "./RichText";
import { SiteFooter, SiteHeader, type ChromeConfig } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";

type Item = { title?: string; body?: string };
type Section = {
  id: string;
  title: string;
  body?: string;
  items?: Item[];
  steps?: Item[];
  table?: CopyTableShape | null;
};
type Faq = { question: string; answer: string };

type HomeContent = {
  h1?: string;
  heroText?: string;
  sections?: Section[];
  faq?: Faq[];
};

type HomeRoute = { path: string };

export default function HomePage({
  route,
  content,
  config,
}: {
  route: HomeRoute;
  content: HomeContent;
  config: ChromeConfig;
}) {
  const t = uiStringsFor(config.language ?? "zh-CN");
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];

  return (
    <>
      <SiteHeader config={config} activePath={route.path} />
      <main id="main" className="page-main">
        <section className="hero home-stage" id="tool" aria-labelledby="page-title">
          <h1 id="page-title">{content.h1}</h1>
          <DemandRadar t={t} />
          <p className="home-hint radar-privacy">{t.toolPrivacy}</p>
          {content.heroText ? (
            <p className="home-hint">
              <RichText text={content.heroText} />
            </p>
          ) : null}
        </section>

        {sections.map((section, index) => (
          <section
            key={section.id}
            id={section.id === "tool" ? "tool-guide" : section.id === "filled-card" ? "what-you-get" : section.id}
            data-section={section.id}
            className={`band wrap${index % 2 === 1 ? " band-alt" : ""}`}
            aria-labelledby={`${section.id}-title`}
          >
            <div className="section-head">
              <h2 id={`${section.id}-title`}>{section.title}</h2>
              {section.body ? (
                <p className="section-lead">
                  <RichText text={section.body} />
                </p>
              ) : null}
            </div>

            {section.id === "filled-card" ? <EditableDemandCard /> : null}

            {section.steps?.length ? (
              <>
              <ol className="step-list">
                {section.steps.map((step) => (
                  <li key={step.title}>
                    <div>
                      <h3>{step.title}</h3>
                      <p>
                        <RichText text={step.body ?? ""} />
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              {section.id === "how-it-works" ? (
                <figure className="home-figure directions-figure">
                  <img src="/images/first-directions.png" alt="从一个方向到需求卡片的示意" loading="lazy" />
                  <figcaption>从方向到可核验需求卡片的实际路径。</figcaption>
                </figure>
              ) : null}
              </>
            ) : null}

            {section.items?.length ? (
              <ul className="points-list">
                {section.items.map((item) => (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <p>
                      <RichText text={item.body ?? ""} />
                    </p>
                  </li>
                ))}
              </ul>
            ) : null}

            {section.table ? <CopyTable table={section.table} checkedLabel={t.docTableChecked} /> : null}
          </section>
        ))}

        {faq.length ? (
          <section className="band wrap band-alt home-faq" id="faq" data-copy="faq" aria-labelledby="faq-title">
            <div className="section-head">
              <h2 id="faq-title">{t.faqTitle}</h2>
            </div>
            <dl className="faq-list">
              {faq.map((entry) => (
                <div key={entry.question} className="faq-item">
                  <dt>{entry.question}</dt>
                  <dd>
                    <RichText text={entry.answer} />
                  </dd>
                </div>
              ))}
            </dl>
            <div className="faq-end">
              <p>{t.endBody}</p>
              <a className="button-primary" href="#tool">
                {t.endAction}
              </a>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
