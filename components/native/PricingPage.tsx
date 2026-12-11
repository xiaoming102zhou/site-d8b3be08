// 需求雷达 · 价格与额度
//
// 访客来这里只为一个问题：免费够不够用，不够的话升到哪一档。
// 所以首屏就是三档并排的价格与额度，下面一张额度对比表，再下面是什么时候该升，
// 最后是计费与退款的问答。卖的是每月导出与简报类目，不是检索次数。

import type { PageContent } from "../../lib/content";
import type { ChromeConfig } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { RichText } from "./RichText";
import { PageShell } from "./PageShell";
import {
  CopyTable,
  FaqList,
  cellsOf,
  visibleCtas,
  type CopySection,
  type FaqEntry,
} from "./DocParts";

type Props = {
  route: { path: string };
  content: PageContent;
  config: ChromeConfig & { publicSalesAllowed?: boolean };
};

type PricingContent = {
  h1: string;
  heroText: string;
  ctas?: { label: string; href: string; primary?: boolean; action?: string; product?: string }[];
  sections: CopySection[];
  faq?: FaqEntry[];
};

type Plan = {
  name: string;
  summary: string;
  headline: string;
  headlineUnit: string;
  was: string | null;
  note: string;
  facts: { label: string; value: string }[];
  featured: boolean;
};

function parsePlan(section: CopySection): Plan[] {
  const rows = section.table?.rows ?? [];
  const findRow = (needle: string) => rows.find((row) => (cellsOf(row)[0] ?? "").includes(needle));
  const monthlyRow = findRow("月付");
  const annualRow = findRow("年付");
  const factRows = rows.filter((row) => {
    const label = cellsOf(row)[0] ?? "";
    return !label.includes("月付") && !label.includes("年付");
  });

  return (section.items ?? []).map((item, index) => {
    const parts = (item.title ?? "").split(" · ");
    const name = parts[0] ?? "";
    const monthly = (monthlyRow ? cellsOf(monthlyRow)[index + 1] : undefined) ?? "";
    const annual = (annualRow ? cellsOf(annualRow)[index + 1] : undefined) ?? "";
    const numbers = monthly.match(/\d+/g) ?? [];
    const regular = numbers.length > 1 ? numbers[0] : numbers[0];
    const intro = numbers.length > 1 ? numbers[numbers.length - 1] : numbers[0];
    const hasIntro = numbers.length > 1 && intro !== regular;

    const annualNumber = Number((annual.match(/\d+/) ?? [])[0] ?? "");
    const yearlySaving =
      annualNumber > 0 && regular ? Number(regular) * 12 - annualNumber : 0;

    return {
      name,
      summary: item.body ?? "",
      headline: `$${hasIntro ? intro : regular ?? "0"}`,
      headlineUnit: hasIntro ? `首月，之后 $${regular}/月` : regular === "0" ? "一直免费" : "每月",
      was: hasIntro ? `$${regular}/月` : null,
      note: annualNumber
        ? `年付 $${annualNumber}/年${yearlySaving > 0 ? `，比按月付少 $${yearlySaving}` : ""}`
        : "",
      facts: factRows.map((row) => ({
        label: cellsOf(row)[0] ?? "",
        value: cellsOf(row)[index + 1] ?? "—",
      })),
      featured: name.includes("深度"),
    };
  });
}

export default function PricingPage({ route, content, config }: Props) {
  const c = content as unknown as PricingContent;
  const t = uiStringsFor(config.language ?? "zh");
  const salesOpen = config.publicSalesAllowed === true;
  const sections = c.sections ?? [];
  const plansSection = sections.find((section) => section.id === "plans");
  const plans = plansSection ? parsePlan(plansSection) : [];
  const compare = sections.find((section) => section.id === "comparison");
  const faqSection = sections.find((section) => section.id === "faq");
  const ctas = visibleCtas(c.ctas, salesOpen);
  const freeCta = ctas.find((cta) => !cta.action);

  return (
    <PageShell config={config} activePath={route.path}>
    <main id="main" className="page-main">
      <header className="doc-head price-head">
        <h1>{c.h1}</h1>
        <p>
          <RichText text={c.heroText} />
        </p>
        {freeCta ? (
          <div className="price-actions">
            <a className="button-primary" href={freeCta.href}>
              {freeCta.label}
            </a>
          </div>
        ) : null}
      </header>

      <div className="doc-body">
        {plans.length > 0 ? (
          <section id="plans" aria-labelledby="plans-title" className="price-section">
            <div className="section-head">
              <h2 id="plans-title">{plansSection?.title}</h2>
              {plansSection?.body ? (
                <p className="section-lead">
                  <RichText text={plansSection.body} />
                </p>
              ) : null}
            </div>
            <div className="price-grid">
              {plans.map((plan) => (
                <article
                  className="price-card"
                  key={plan.name}
                  data-featured={plan.featured ? "true" : "false"}
                >
                  <h3 className="price-name">{plan.name}</h3>
                  <p className="price-amount">
                    {plan.headline}
                    <span>{plan.headlineUnit}</span>
                  </p>
                  {plan.was ? <p className="price-was">原价 <s>{plan.was}</s></p> : null}
                  {plan.note ? <p className="price-note">{plan.note}</p> : null}
                  {plan.summary ? (
                    <p className="price-summary">
                      <RichText text={plan.summary} />
                    </p>
                  ) : null}
                  <ul className="price-facts">
                    {plan.facts.map((fact) => (
                      <li key={fact.label}>
                        <span className="price-fact-value">{fact.value}</span>
                        <span className="price-fact-label">{fact.label}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            {!salesOpen ? <p className="price-paused">{t.planUnavailable}</p> : null}
            {plansSection?.table ? (
              <CopyTable table={plansSection.table} checkedLabel={t.docTableChecked} />
            ) : null}
          </section>
        ) : null}

        {compare ? (
          <section id={compare.id} aria-labelledby={`${compare.id}-title`} className="price-section">
            <div className="section-head">
              <h2 id={`${compare.id}-title`}>{compare.title}</h2>
              {compare.body ? (
                <p className="section-lead">
                  <RichText text={compare.body} />
                </p>
              ) : null}
            </div>
            <ul className="points-list">
              {(compare.items ?? []).map((item, index) => (
                <li key={index}>
                  {item.title ? <h3>{item.title}</h3> : null}
                  {item.body ? (
                    <p>
                      <RichText text={item.body} />
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {faqSection ? (
          <FaqList faq={c.faq ?? []} title={faqSection.title} />
        ) : (
          <FaqList faq={c.faq ?? []} title={t.faqTitle} />
        )}

        <div className="page-end">
          <h2>{t.endTitle}</h2>
          <p>{t.endBody}</p>
          <a className="button-primary" href="/#tool">
            {t.endAction}
          </a>
        </div>
      </div>
    </main>
    </PageShell>
  );
}
