// 需求雷达 · 价格与额度
//
// 访客来这儿只问一件事：免费够不够，不够该升哪一档。
// 首屏是四栏并排：免费 / 开工档（推荐）/ 工作室档 / 单类目深度包；
// 月付年付一个开关切换，两组价都在 HTML 里。往下按 content.pricing.sections
// 的顺序摊开：对照表、问答、放心下单的保证——区块顺序跟着文案阵列走。
//
// 价格取自定价合同：开工档首月 $9，之后 $19/月；年付 $190（折合 $15.83/月，省 $38）。
// 工作室档 $49/月；年付 $490（折合 $40.83/月，省 $98）。单类目深度包 $39 一次。
// 站点目前没有接支付通道（publicSalesAllowed=false），所以不放结账按钮，
// 「暂时不能在线购买」只在卡片下方说一次，并给出写信的入口。

import type { ChromeConfig } from "../site/SiteChrome";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { formatMessage, uiStringsFor } from "../../lib/ui-strings";
import { RichText } from "./RichText";
import { FaqList, cellsOf, type CopySection, type FaqEntry } from "./DocParts";
import { PricingPlans, type PlanCard } from "./PricingPlans";

type PricingContent = {
  h1?: string;
  /** 记在文案里的核对日期；页面上以「核对于 …」呈现给访客。 */
  lastUpdated?: string;
  heroText?: string;
  sections?: CopySection[];
  faq?: FaqEntry[];
};

type Props = {
  route: { path: string };
  content: PricingContent;
  config: ChromeConfig & { publicSalesAllowed?: boolean };
};

// 定价合同里的价与额度（与 content/pricing.json 的正文一致）。
const PRICE = {
  starter: {
    intro: "$9",
    now: "$19",
    annual: "$190",
    annualPerMonth: "$15.83",
    annualSave: "$38",
  },
  studio: {
    now: "$49",
    annual: "$490",
    annualPerMonth: "$40.83",
    annualSave: "$98",
  },
  pack: "$39",
};

const OMIT = new Set(["不含", "—", "-", ""]);
/** 计费周期一行在卡片的价位里已经说过一次，不再进要点列表。 */
const SKIP_LABELS = new Set(["计费周期"]);

/** 从对照表的一列里取这个档真正拿到的额度，行名 + 数值，逐条。 */
function bulletsFor(rows: string[][], column: number): string[] {
  return rows
    .map((cells) => [cells[0], cells[column]] as const)
    .filter(([label, value]) => typeof value === "string" && !OMIT.has(value) && !SKIP_LABELS.has(label))
    .map(([label, value]) => `${label}：${value}`);
}

export default function PricingPage({ route, content, config }: Props) {
  const t = uiStringsFor(config.language ?? "zh-CN");
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];
  const comparison = sections.find((section) => section.id === "comparison");
  const table = comparison?.table;
  const columns: string[] = table?.columns ?? [];
  const rows: string[][] = (table?.rows ?? []).map(cellsOf);
  const plansSection = sections.find((section) => section.id === "plans");
  // 卡片只写这一档自己的那句话；额度细目归下面的对照表，同一件事不说两遍。
  const cardSummaries =
    (plansSection as { cardSummaries?: string[] } | undefined)?.cardSummaries ?? [];
  const cardBullets = (column: number): string[] => {
    const summary = cardSummaries[column - 1];
    return summary ? [summary] : bulletsFor(rows, column);
  };

  const nameFree = columns[1] ?? t.planFree;
  const nameStarter = columns[2] ?? "";
  const nameStudio = columns[3] ?? "";
  const namePack = columns[4] ?? "";

  const plans: PlanCard[] = [
    {
      id: "free",
      name: nameFree,
      bullets: cardBullets(1),
      // 档名已经写着「免费」，大字价位写 $0，同一张卡上不再重复一个词。
      monthly: { headline: "$0" },
      yearly: { headline: "$0" },
      oneOff: true,
    },
    {
      id: "pro",
      name: nameStarter,
      recommended: true,
      bullets: cardBullets(2),
      monthly: {
        headline: PRICE.starter.intro,
        was: PRICE.starter.now,
        unit: t.planPerMonth,
        note: `${formatMessage(t.planIntro, { price: PRICE.starter.intro })}，${formatMessage(t.planThen, { price: PRICE.starter.now })}`,
      },
      yearly: {
        headline: PRICE.starter.annualPerMonth,
        unit: t.planPerMonth,
        note: `${formatMessage(t.planYearlyNote, { price: PRICE.starter.annual })}，${formatMessage(t.planSave, { amount: PRICE.starter.annualSave })}`,
      },
    },
    {
      id: "studio",
      name: nameStudio,
      bullets: cardBullets(3),
      monthly: { headline: PRICE.studio.now, unit: t.planPerMonth },
      yearly: {
        headline: PRICE.studio.annualPerMonth,
        unit: t.planPerMonth,
        note: `${formatMessage(t.planYearlyNote, { price: PRICE.studio.annual })}，${formatMessage(t.planSave, { amount: PRICE.studio.annualSave })}`,
      },
    },
    {
      id: "pack",
      name: namePack,
      bullets: cardBullets(4),
      monthly: { headline: PRICE.pack, unit: t.planPerOnce },
      yearly: { headline: PRICE.pack, unit: t.planPerOnce },
      oneOff: true,
    },
  ];

  let faqRendered = false;

  return (
    <>
      <SiteHeader config={config} activePath={route.path} />
      <main id="main" className="page-main pricing-page">
        <section className="page-head wrap" aria-labelledby="page-title">
          <h1 id="page-title">{content.h1}</h1>
          {content.heroText ? (
            <p className="page-lede">
              <RichText text={content.heroText} />
            </p>
          ) : null}
          {content.lastUpdated ? (
            <p className="doc-meta">
              <time dateTime={content.lastUpdated}>
                {formatMessage(t.docLastUpdated, { date: content.lastUpdated })}
              </time>
            </p>
          ) : null}
        </section>

        {sections.map((section, index) => {
          const band = `band wrap${index % 2 === 1 ? " band-alt" : ""}`;

          if (section.id === "plans") {
            return (
              <section
                key={section.id}
                className={band}
                id="plans"
                data-section="plans"
                aria-labelledby="plans-title"
              >
                <div className="section-head">
                  <h2 id="plans-title">{section.title}</h2>
                  {section.body ? (
                    <p className="section-lead">
                      <RichText text={section.body} />
                    </p>
                  ) : null}
                </div>
                <PricingPlans
                  plans={plans}
                  monthlyLabel={t.planMonthly}
                  yearlyLabel={t.planYearly}
                  switchLabel={`${t.planMonthly} / ${t.planYearly}`}
                  recommendedLabel={t.planRecommended}
                />
                <p className="plan-state">
                  <RichText text={t.planUnavailable} />
                </p>
              </section>
            );
          }

          if (section.id === "comparison" && table) {
            return (
              <section
                key={section.id}
                className={band}
                id="comparison"
                data-section="comparison"
                aria-labelledby="comparison-title"
              >
                <div className="section-head">
                  <h2 id="comparison-title">{section.title}</h2>
                  {section.body ? (
                    <p className="section-lead">
                      <RichText text={section.body} />
                    </p>
                  ) : null}
                </div>
                <div className="table-scroll">
                  <table className="compare-table">
                    {table.caption ? <caption>{table.caption}</caption> : null}
                    <thead>
                      <tr>
                        {columns.map((column, cellIndex) => (
                          <th
                            key={column}
                            scope="col"
                            className={cellIndex === 0 ? "compare-rowhead" : undefined}
                          >
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((cells) => (
                        <tr key={cells[0]}>
                          {cells.map((cell, cellIndex) =>
                            cellIndex === 0 ? (
                              <th key={cellIndex} scope="row">
                                {cell}
                              </th>
                            ) : (
                              <td key={cellIndex} data-label={columns[cellIndex] ?? ""}>
                                {cell}
                              </td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          }

          if (section.id === "faq") {
            if (!faq.length) return null;
            faqRendered = true;
            return (
              <section
                key={section.id}
                className={`${band} reading-band`}
                id="faq"
                data-section="faq"
                aria-labelledby="faq-title"
              >
                <FaqList faq={faq} title={section.title || t.faqTitle} />
              </section>
            );
          }

          if (section.id === "trust") {
            return (
              <section
                key={section.id}
                className={`${band} trust-band`}
                id="trust"
                data-section="trust"
                aria-labelledby="trust-title"
              >
                <div className="section-head">
                  <h2 id="trust-title">{section.title}</h2>
                  {section.body ? (
                    <p className="section-lead">
                      <RichText text={section.body} />
                    </p>
                  ) : null}
                </div>
                <p className="trust-links">
                  <a className="button-primary" href="/contact/">
                    {t.docContactAction}
                  </a>
                  <a className="text-link" href="/refund/">
                    {t.docRefund}
                  </a>
                </p>
              </section>
            );
          }

          return (
            <section
              key={section.id}
              className={band}
              id={section.id}
              data-section={section.id}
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
            </section>
          );
        })}

        {!faqRendered && faq.length ? (
          <section className="band wrap reading-band" id="faq" data-section="faq" aria-labelledby="faq-title">
            <FaqList faq={faq} title={t.faqTitle} />
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
