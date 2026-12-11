// 需求雷达 · 首页
//
// 首屏是工具本身：一句 h1、一句导语，然后是检索框、类目和一枚主动作。
// 工具下面按 content.home.sections 的顺序摊开：它的用法、它怎么筛、一张卡片
// 给什么、它不做什么，最后是问答，结尾把访客送回工具。

import { DemandRadar } from "./DemandRadar";
import { RichText } from "./RichText";
import { SiteFooter, SiteHeader, type ChromeConfig } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";

type Item = { title?: string; body?: string };
type Section = { id: string; title: string; body?: string; items?: Item[]; steps?: Item[] };
type Faq = { question: string; answer: string };

type HomeContent = {
  h1?: string;
  heroText?: string;
  sections?: Section[];
  faq?: Faq[];
};

type HomeRoute = { path: string };

export default function HomePage({ route, content, config }: { route: HomeRoute; content: HomeContent; config: ChromeConfig }) {
  const t = uiStringsFor(config.language ?? "zh-CN");
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];
  const first = sections[0]?.id === "tool" ? sections[0] : null;
  const rest = first ? sections.slice(1) : sections;

  return (
    <>
      <SiteHeader config={config} activePath={route.path} />
      <main id="main" className="page-main">
        <section className="hero" aria-labelledby="page-title">
          <h1 id="page-title">{content.h1}</h1>
          <p className="hero-lead">{content.heroText ? <RichText text={content.heroText} /> : null}</p>
          <DemandRadar t={t} />
        </section>

        {first ? (
          <section className="band wrap section-guide" id="tool-guide" aria-labelledby="guide-title">
            <div className="section-head">
              <h2 id="guide-title">{first.title}</h2>
              {first.body ? <p className="section-lead"><RichText text={first.body} /></p> : null}
            </div>
            {first.items?.length ? (
              <ul className="points-list">
                {first.items.map((item) => (
                  <li key={item.title}>
                    <h3>{item.title}</h3>
                    <p><RichText text={item.body ?? ""} /></p>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}

        {rest.map((section, index) => {
          if (section.id === "faq") return null;
          return (
            <section
              key={section.id}
              id={section.id}
              className={`band wrap${index % 2 === 1 ? " band-alt" : ""}`}
              aria-labelledby={`${section.id}-title`}
            >
              <div className="section-head">
                <h2 id={`${section.id}-title`}>{section.title}</h2>
                {section.body ? <p className="section-lead"><RichText text={section.body} /></p> : null}
              </div>
              {section.steps?.length ? (
                <ol className="step-list">
                  {section.steps.map((step) => (
                    <li key={step.title}>
                      <div>
                        <h3>{step.title}</h3>
                        <p><RichText text={step.body ?? ""} /></p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : null}
              {section.items?.length ? (
                <ul className="points-list">
                  {section.items.map((item) => (
                    <li key={item.title}>
                      <h3>{item.title}</h3>
                      <p><RichText text={item.body ?? ""} /></p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          );
        })}

        {faq.length ? (
          <section className="band wrap band-alt" id="faq" data-copy="faq" aria-labelledby="faq-title">
            <div className="section-head">
              <h2 id="faq-title">{t.faqTitle}</h2>
            </div>
            <dl className="faq-list">
              {faq.map((entry) => (
                <div key={entry.question} className="faq-item">
                  <dt>{entry.question}</dt>
                  <dd><RichText text={entry.answer} /></dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        <section className="band wrap page-end-band" aria-labelledby="end-title">
          <div className="page-end">
            <h2 id="end-title">{t.endTitle}</h2>
            <p>{t.endBody}</p>
            <a className="button-primary" href="#tool">{t.endAction}</a>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
