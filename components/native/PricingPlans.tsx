"use client";

// 价格页的三张卡与月付/年付切换。
// 两组价格都写在 HTML 里，切换只决定显示哪一组；没有支付通道时，
// 每张卡底下给一行状态，不放一个点了没反应的结账按钮。

import { useState } from "react";

export type PlanPrice = {
  headline: string;
  unit?: string;
  was?: string | null;
  note?: string;
};

export type PlanCard = {
  id: string;
  name: string;
  recommended?: boolean;
  bullets: string[];
  monthly: PlanPrice;
  yearly: PlanPrice;
  /** 一次性买断的档（免费、深度包）：价格不随月付/年付切换，也不带另一组价。 */
  oneOff?: boolean;
  state?: string;
};

type Props = {
  plans: PlanCard[];
  monthlyLabel: string;
  yearlyLabel: string;
  switchLabel: string;
  recommendedLabel: string;
};

export function PricingPlans({ plans, monthlyLabel, yearlyLabel, switchLabel, recommendedLabel }: Props) {
  const [period, setPeriod] = useState<"month" | "year">("month");

  return (
    <div className="plan-wrap">
      <div className="plan-switch" role="group" aria-label={switchLabel}>
        <button
          type="button"
          className="plan-switch-btn"
          aria-pressed={period === "month"}
          onClick={() => setPeriod("month")}
        >
          {monthlyLabel}
        </button>
        <button
          type="button"
          className="plan-switch-btn"
          aria-pressed={period === "year"}
          onClick={() => setPeriod("year")}
        >
          {yearlyLabel}
        </button>
      </div>

      <div className="plan-grid">
        {plans.map((plan) => {
          const active = period === "month" ? plan.monthly : plan.yearly;
          return (
            <article
              key={plan.id}
              className={`plan-card${plan.recommended ? " plan-card--lead" : ""}`}
              data-plan={plan.id}
            >
              <div className="plan-head">
                <h3 className="plan-name">{plan.name}</h3>
                {plan.recommended ? <span className="plan-badge">{recommendedLabel}</span> : null}
              </div>
              <p className="plan-price">
                <span className="plan-price-main">{active.headline}</span>
                {active.was ? <span className="plan-price-was">{active.was}</span> : null}
                {active.unit ? <span className="plan-price-unit">{active.unit}</span> : null}
              </p>
              {/* the other period stays in the HTML, out of the way */}
              {plan.oneOff ? null : (
                <p className="plan-alt">
                  {period === "month"
                    ? `按年付 ${plan.yearly.headline}${plan.yearly.unit ?? ""}`
                    : `按月付 ${plan.monthly.headline}${plan.monthly.unit ?? ""}`}
                </p>
              )}
              {active.note ? <p className="plan-note">{active.note}</p> : null}
              <ul className="plan-bullets">
                {plan.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
              {plan.state ? <p className="plan-state">{plan.state}</p> : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
