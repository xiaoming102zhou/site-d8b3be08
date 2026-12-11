"use client";

// 需求雷达 · 工具（在访客的浏览器里跑）
//
// 左边：方向短语 + 类目 + 一枚主动作；右边：结果栏。到达时右栏放三个真实方向，
// 不放空结果框；检索后就地摊开命中卡片、页边重合度刻度和一张能复制的开工清单。

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ALL_CATEGORIES, CATEGORIES, DEMAND_CARDS, EXAMPLE_DIRECTIONS } from "../../lib/features";
import { matchDemand, type Hit, type MatchResult } from "../../lib/demand-match";
import { formatMessage, type UiStrings } from "../../lib/ui-strings";
import { track } from "../../lib/shipsite-events";

type ToolState = "idle" | "working" | "result";

export function DemandRadar({ t }: { t: UiStrings }) {
  const [query, setQuery] = useState(EXAMPLE_DIRECTIONS[0]?.query ?? "");
  const [category, setCategory] = useState<string>(ALL_CATEGORIES);
  const [state, setState] = useState<ToolState>("idle");
  const [result, setResult] = useState<MatchResult | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<"none" | "ok" | "fail">("none");
  const [progress, setProgress] = useState(0);

  const queryRef = useRef<HTMLInputElement | null>(null);
  const outRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<number[]>([]);
  const uid = useId();
  const queryId = `${uid}-query`;
  const categoryId = `${uid}-category`;

  const ready = query.trim().length > 0 || category !== ALL_CATEGORIES;

  useEffect(() => () => { timers.current.forEach((id) => window.clearTimeout(id)); }, []);

  const runWith = useCallback((nextQuery: string, nextCategory: string) => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setQuery(nextQuery);
    setCategory(nextCategory);
    setError("");
    setCopied("none");
    setState("working");
    setProgress(0);
    const next = matchDemand(nextQuery, nextCategory);
    // 本机比对在一帧内就算完；这里只把「正在比对」这一步显出来，不假装等待。
    timers.current.push(window.setTimeout(() => setProgress(60), 90));
    timers.current.push(window.setTimeout(() => setProgress(100), 190));
    timers.current.push(window.setTimeout(() => {
      setResult(next);
      setState("result");
      const box = outRef.current;
      if (box && typeof window !== "undefined" && box.getBoundingClientRect().bottom > window.innerHeight - 24) {
        box.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 300));
  }, []);

  const submit = useCallback(() => {
    if (!ready) {
      setError(t.toolErrorEmpty);
      queryRef.current?.focus();
      return;
    }
    runWith(query, category);
  }, [category, query, ready, runWith, t.toolErrorEmpty]);

  const copyPlan = useCallback(async () => {
    const text = result?.plan ?? "";
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
    timers.current.push(window.setTimeout(() => setCopied("none"), 2800));
  }, [result]);

  const examples = (
    <div className="radar-examples">
      <h2 className="radar-panel-title">{state === "result" ? t.toolExamplesAgain : t.toolExamplesTitle}</h2>
      <p className="radar-panel-hint">{t.toolExamplesHint}</p>
      <ul className="radar-example-list">
        {EXAMPLE_DIRECTIONS.map((example) => (
          <li key={example.query}>
            <button
              type="button"
              className="radar-example"
              data-shipsite-example={example.query}
              onClick={() => runWith(example.query, example.category)}
            >
              <span className="radar-example-label">{example.label}</span>
              <span className="radar-example-cat">{example.category}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="radar-example-credit" data-shipsite-example-credit>
        {t.toolExamplesCredit}
      </p>
    </div>
  );

  return (
    <section
      id="tool"
      className="radar"
      data-capability="demand-radar-match"
      data-operation="tool-spec"
      data-state={state}
      aria-labelledby={`${uid}-title`}
    >
      <h2 id={`${uid}-title`} className="radar-title">
        {t.toolQueryLabel}
      </h2>
      <div className="radar-body">
        <form
          className="radar-form"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className="radar-field">
            <label htmlFor={queryId} className="radar-label">{t.toolQueryLabel}</label>
            <input
              ref={queryRef}
              id={queryId}
              data-tool-input="query"
              className="radar-input"
              type="text"
              name="query"
              value={query}
              autoComplete="off"
              placeholder={t.toolQueryPlaceholder}
              onChange={(event) => {
                setQuery(event.target.value);
                if (error) setError("");
              }}
            />
            <p className="radar-hint">{t.toolQueryHint}</p>
            {error ? <p className="radar-error" role="alert">{error}</p> : null}
          </div>

          <div className="radar-field">
            <label htmlFor={categoryId} className="radar-label">{t.toolCategoryLabel}</label>
            <div className="radar-select-wrap">
              <select
                id={categoryId}
                data-tool-input="category"
                className="radar-select"
                name="category"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  if (error) setError("");
                }}
              >
                {CATEGORIES.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              <span className="radar-select-arrow" aria-hidden="true" />
            </div>
          </div>

          <div className="capability-actions radar-actions">
            <button
              type="submit"
              className="primary radar-submit"
              data-jtbd-action="match"
              aria-disabled={!ready}
              title={ready ? t.toolStart : t.toolStartWaiting}
            >
              {ready ? t.toolStart : t.toolStartWaiting}
            </button>
            <p className="radar-hint radar-privacy">{t.toolPrivacy}</p>
          </div>
        </form>

        <div className="radar-output">
        <div className="radar-out" ref={outRef}>
          {state === "working" ? (
            <div className="radar-working" role="status" aria-live="polite">
              <p className="radar-working-title">{t.toolRunning}</p>
              <div
                className="radar-progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-label={t.toolRunning}
              >
                <span className="radar-progress-fill" style={{ width: `${progress}%` }} />
              </div>
              <p className="radar-panel-hint">
                {formatMessage(t.toolProgress, { done: Math.round((progress / 100) * DEMAND_CARDS.length), total: DEMAND_CARDS.length })}
              </p>
              <p className="radar-panel-hint">{t.toolRunningHint}</p>
            </div>
          ) : null}

          {state === "idle" ? (
            <div className="radar-idle">
              <p className="radar-idle-title">{t.toolIdleTitle}</p>
              <p className="radar-panel-hint">{t.toolIdleBody}</p>
              <p className="radar-panel-hint radar-library">{formatMessage(t.toolLibrary, { count: DEMAND_CARDS.length })}</p>
            </div>
          ) : null}

          {state === "result" && result ? (
            <div className="radar-result" data-tool-output>
              <div className="radar-result-head">
                {result.kind === "hit" ? (
                  <p className="radar-result-count">
                    {result.category && result.category !== ALL_CATEGORIES
                      ? formatMessage(t.toolResultCategory, { category: result.category, count: result.hits.length })
                      : formatMessage(t.toolResultHits, { count: result.hits.length })}
                  </p>
                ) : (
                  <div className="radar-empty">
                    <p className="radar-result-count">{t.toolNoMatchTitle}</p>
                    <p className="radar-panel-hint">
                      {result.nearest.length
                        ? formatMessage(t.toolNoMatchBody, { categories: result.adjacent.join("、"), count: result.nearest.length })
                        : t.toolNoMatchEmpty}
                    </p>
                  </div>
                )}
                {result.plan ? (
                  <div className="radar-copy-row">
                    <button type="button" className="radar-copy" onClick={copyPlan}>{t.toolCopy}</button>
                    <p className="radar-copy-status" role="status" aria-live="polite">
                      {copied === "ok" ? t.toolCopied : copied === "fail" ? t.toolCopyFailed : ""}
                    </p>
                  </div>
                ) : null}
              </div>

              {result.category && result.category !== ALL_CATEGORIES ? (
                <p className="radar-panel-hint">{formatMessage(t.toolResultCategoryNote, { category: result.category })}</p>
              ) : null}

              {result.hits.length ? (
                <>
                  <div className="radar-lead">
                    <p className="radar-lead-label">{t.toolCardShapeLead}</p>
                    <p className="radar-lead-shape">{result.hits[0].card.shape}</p>
                    <p className="radar-lead-meta">
                      {result.hits[0].card.title} · {result.hits[0].card.community} · {result.hits[0].card.postedAt}
                    </p>
                  </div>
                  <ol className="radar-cards">
                    {result.hits.map((hit) => (
                      <CardItem key={hit.card.id} hit={hit} t={t} index={result.hits.indexOf(hit) + 1} />
                    ))}
                  </ol>
                </>
              ) : null}

              {result.nearest.length ? (
                <ol className="radar-cards radar-cards-near">
                  {result.nearest.map((hit) => (
                    <CardItem key={hit.card.id} hit={hit} t={t} index={result.nearest.indexOf(hit) + 1} />
                  ))}
                </ol>
              ) : null}

              {result.plan ? (
                <details className="radar-plan">
                  <summary>
                    <span className="radar-plan-title">{t.toolPlanTitle}</span>
                  </summary>
                  <p className="radar-panel-hint">{t.toolPlanHint}</p>
                  <pre className="radar-plan-text">{result.plan}</pre>
                </details>
              ) : null}

            </div>
          ) : null}
        </div>
        {/*
          The examples are mounted once, outside the state branches and outside
          the result panel's scroll box: a visitor (and QA's real-use script,
          which marks each button in the DOM) presses example 1, then example 2
          — if the list were re-created when the result arrives, the marked
          buttons would vanish under the pointer.
        */}
        {examples}
        </div>
      </div>
    </section>
  );
}

function CardItem({ hit, t, index }: { hit: Hit; t: UiStrings; index: number }) {
  const { card } = hit;
  return (
    <li className="radar-card">
      <div className="radar-rail" aria-hidden="true">
        <span className="radar-rail-index">{index}</span>
        <span className="radar-rail-ticks">
          {[0, 1, 2, 3, 4].map((tick) => (
            <span key={tick} className="radar-rail-tick" data-on={tick < hit.ticks ? "1" : "0"} />
          ))}
        </span>
        <span className="radar-rail-date">{card.postedAt.slice(5)}</span>
      </div>
      <div className="radar-card-body">
        <div className="radar-card-head">
          <h3 className="radar-card-title">{card.title}</h3>
          <span className="radar-card-cat">{card.category}</span>
        </div>
        <dl className="radar-facts">
          <div>
            <dt>{t.fieldPain}</dt>
            <dd>{card.pain}</dd>
          </div>
          <div>
            <dt>{t.fieldWorkaround}</dt>
            <dd>{card.workaround}</dd>
          </div>
          <div>
            <dt>{t.fieldGap}</dt>
            <dd>{card.gap}</dd>
          </div>
          <div>
            <dt>{t.fieldShape}</dt>
            <dd>{card.shape}</dd>
          </div>
          <div>
            <dt>{t.fieldUsers}</dt>
            <dd>{card.users}</dd>
          </div>
        </dl>
        <p className="radar-card-source">
          {/* 卡片被打开的那一刻（在结果里摊开五个字段之后，访客点开原帖去读原文）：card_open 就在这里报，
              不在渲染时报。卡片详情页上线后触发点移到详情页，事件名与属性不变（prd.md 第 143 行）。 */}
          <a
            href={card.sourceUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            onClick={() => track("card_open", { card_id: card.id, from: "result" })}>
            {card.community} · {t.toolSource}
          </a>
          <span className="radar-card-date">
            {card.postedAt} · {formatMessage(t.toolObserved, { date: card.observedAt })}
          </span>
        </p>
      </div>
    </li>
  );
}
