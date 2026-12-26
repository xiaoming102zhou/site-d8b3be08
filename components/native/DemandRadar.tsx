"use client";

// 需求雷达 · 工具（在访客的浏览器里跑）
//
// 输入、开始与结果按同一条阅读路径排列：先检索，再在下方核对卡片和开工清单。
// 每条索引行带八格打孔条，展开是五件事和可回到原帖的出处；开工清单可复制或下载。

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ALL_CATEGORIES, CATEGORIES, DEMAND_CARDS, EXAMPLE_DIRECTIONS } from "../../lib/features";
import { evidenceOf, matchDemand, type Hit, type MatchResult } from "../../lib/demand-match";
import { formatMessage, type UiStrings } from "../../lib/ui-strings";

type ToolState = "idle" | "working" | "result";

export function DemandRadar({ t }: { t: UiStrings }) {
  const [query, setQuery] = useState(EXAMPLE_DIRECTIONS[0]?.query ?? "");
  const [category, setCategory] = useState<string>(ALL_CATEGORIES);
  const [state, setState] = useState<ToolState>("idle");
  const [result, setResult] = useState<MatchResult | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<"none" | "ok" | "fail">("none");
  const [progress, setProgress] = useState(0);
  const [planUrl, setPlanUrl] = useState("");

  const queryRef = useRef<HTMLInputElement | null>(null);
  const outRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<number[]>([]);
  const uid = useId();
  const queryId = `${uid}-query`;
  const categoryId = `${uid}-category`;
  const slipTitleId = `${uid}-slip`;

  const ready = query.trim().length > 0 || category !== ALL_CATEGORIES;

  useEffect(() => () => { timers.current.forEach((id) => window.clearTimeout(id)); }, []);

  // 清单也存成一份文件：复制之外，访客可以把它下载到本地带走。
  useEffect(() => {
    const text = result?.plan ?? "";
    if (!text) {
      setPlanUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
    setPlanUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [result]);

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

  const fullEvidence = result?.hits.filter((hit) => {
    const evidence = evidenceOf(hit.card);
    return evidence.filled === evidence.total;
  }).length ?? 0;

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
      id="radar"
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
              data-tool-input="direction"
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
                {result.kind === "hit" ? (
                  <>
                    <div className="radar-readout">
                      <p className="radar-readout-text" data-readout>
                        {formatMessage(t.toolEvidenceLine, { count: result.hits.length, full: fullEvidence })}
                      </p>
                      <PunchStrip filled={fullEvidence && result.hits.length ? 8 : 0} label={formatMessage(t.toolEvidenceStamp, { filled: fullEvidence && result.hits.length ? 8 : 0 })} />
                    </div>
                    {result.category && result.category !== ALL_CATEGORIES ? (
                      <p className="radar-panel-hint">{formatMessage(t.toolResultCategoryNote, { category: result.category })}</p>
                    ) : null}

                    <div className="radar-result-grid">
                      <ol className="radar-index">
                        {result.hits.map((hit, index) => (
                          <IndexRow key={hit.card.id} hit={hit} t={t} defaultOpen={index === 0} />
                        ))}
                      </ol>

                      {result.plan ? (
                        <aside className="radar-slip" aria-labelledby={slipTitleId}>
                          <p className="radar-slip-kicker">{t.toolPlanKicker}</p>
                          <h3 id={slipTitleId} className="radar-slip-title">{t.toolPlanTitle}</h3>
                          <p className="radar-slip-hint">{t.toolPlanHint}</p>
                          {/* 两个带走清单的动作放在清单顶部：清单本身可以很长，按钮不能被推到纸尾。 */}
                          <div className="radar-slip-tools">
                            <button
                              type="button"
                              className="radar-copy"
                              onClick={copyPlan}
                              aria-live="polite"
                            >
                              {copied === "ok" ? t.toolCopied : t.toolCopy}
                            </button>
                            {planUrl ? (
                              <a
                                className="radar-copy radar-download"
                                href={planUrl}
                                download={t.toolDownloadFile}
                                data-tool-download="worklist"
                              >
                                {t.toolDownload}
                              </a>
                            ) : null}
                          </div>
                          <p className="radar-copy-status" role="status" aria-live="polite">
                            {copied === "ok" ? t.toolCopied : copied === "fail" ? t.toolCopyFailed : ""}
                          </p>
                          <pre className="radar-slip-text">{result.plan}</pre>
                        </aside>
                      ) : null}
                    </div>
                  </>
                ) : (
                  <div className="radar-empty">
                    <div className="radar-readout">
                      <p className="radar-readout-text">{t.toolNoMatchTitle}</p>
                    </div>
                    <p className="radar-panel-hint">
                      {result.nearest.length
                        ? formatMessage(t.toolNoMatchBody, { categories: result.adjacent.join("、"), count: result.nearest.length })
                        : t.toolNoMatchEmpty}
                    </p>

                    {result.adjacent.length ? (
                      <ul className="radar-chips" aria-label={t.toolCategoryLabel}>
                        {result.adjacent.map((name) => (
                          <li key={name}>
                            <button type="button" className="radar-chip" onClick={() => runWith(query, name)}>
                              {name}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}

                    {result.nearest.length ? (
                      <>
                        <h3 className="radar-panel-title radar-near-title">{t.toolNearestTitle}</h3>
                        <ol className="radar-index radar-index-near">
                          {result.nearest.map((hit) => (
                            <IndexRow key={hit.card.id} hit={hit} t={t} defaultOpen={false} />
                          ))}
                        </ol>
                      </>
                    ) : null}
                  </div>
                )}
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

/** 八格打孔条：亮的是这张卡已经核过的证据格。 */
function PunchStrip({ filled, label }: { filled: number; label: string }) {
  return (
    <span className="radar-punch" role="img" aria-label={label}>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((hole) => (
        <span key={hole} className="radar-hole" data-on={hole < filled ? "1" : "0"} />
      ))}
    </span>
  );
}

function isVerifiablePostUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && Boolean(url.hostname) && !/^www?\.demandhunt\.site$/i.test(url.hostname);
  } catch {
    return false;
  }
}

function IndexRow({ hit, t, defaultOpen }: { hit: Hit; t: UiStrings; defaultOpen: boolean }) {
  const { card } = hit;
  const evidence = evidenceOf(card);
  const sourceUrl = isVerifiablePostUrl(card.sourceUrl) ? card.sourceUrl : null;
  return (
    <li className="radar-index-item">
      <details className="radar-index-card" open={defaultOpen}>
        <summary className="radar-index-summary">
          <PunchStrip filled={evidence.filled} label={formatMessage(t.toolPunchLabel, { filled: evidence.filled })} />
          <span className="radar-index-main">
            <span className="radar-index-title">{card.title}</span>
            <span className="radar-index-meta">
              <span>{card.community}</span>
              <span>{card.postedAt}</span>
              <span className="radar-index-cat">{card.category}</span>
            </span>
          </span>
        </summary>
        <div className="radar-index-body">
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
          <div className="radar-index-foot">
            {sourceUrl ? (
              <a className="radar-post-link" href={sourceUrl} target="_blank" rel="noopener noreferrer nofollow">
                {t.toolPostLink}：{card.community}
              </a>
            ) : (
              <span className="radar-post-link radar-post-unlisted">{t.toolPostLink}：未收录</span>
            )}
            <span className="radar-grade">{formatMessage(t.toolEvidenceStamp, { filled: evidence.filled })}</span>
            <span className="radar-observed">{formatMessage(t.toolObserved, { date: card.observedAt })}</span>
          </div>
        </div>
      </details>
    </li>
  );
}
