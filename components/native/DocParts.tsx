// 站内文档页共用的零件：章节、表格、问答、目录。
// 只负责把已批准的文案按内容里的顺序摆出来，不含任何自己的措辞。

import { RichText } from "./RichText";

export type CopyItem = { title?: string; body?: string };
export type CopyRow = { cells?: string[] } & Record<string, unknown>;
export type CopyTableShape = {
  caption?: string;
  columns?: string[];
  rows?: CopyRow[];
  lastCheckedAt?: string | null;
};
export type CopySection = {
  id: string;
  title: string;
  body?: string;
  items?: CopyItem[];
  steps?: CopyItem[];
  table?: CopyTableShape | null;
};
export type FaqEntry = { question: string; answer: string };
export type Cta = {
  label: string;
  href: string;
  primary?: boolean;
  action?: string;
  product?: string;
};

export function cellsOf(row: CopyRow): string[] {
  if (Array.isArray(row.cells)) return row.cells;
  return Object.values(row).filter((value): value is string => typeof value === "string");
}

/**
 * 文档页的头部：h1 在冒号处断成「页名 + 它回答的问题」两行。
 * 文字与内容文件一字不差（冒号留在第一行），只是让长标题在中文里断得好看。
 */
export function DocHead({
  h1,
  heroText,
  lastUpdated,
}: {
  h1: string;
  heroText?: string;
  /** 页面内容里记录的更新日期：有就渲染「最后更新于 …」，措辞取自 ui-strings。 */
  lastUpdated?: { dateTime: string; text: string };
}) {
  const at = h1.search(/[：:]/);
  const main = at > 0 ? h1.slice(0, at + 1) : h1;
  const sub = at > 0 ? h1.slice(at + 1) : "";
  return (
    <header className="doc-head">
      <h1>
        {main}
        {sub ? <span className="doc-h1-sub">{sub}</span> : null}
      </h1>
      {heroText ? (
        <p>
          <RichText text={heroText} />
        </p>
      ) : null}
      {lastUpdated ? (
        <p className="doc-meta">
          <time dateTime={lastUpdated.dateTime}>{lastUpdated.text}</time>
        </p>
      ) : null}
    </header>
  );
}

export function CopyTable({
  table,
  checkedLabel,
}: {
  table: CopyTableShape;
  checkedLabel: string;
}) {
  const columns = table.columns ?? [];
  const rows = table.rows ?? [];
  if (columns.length === 0) return null;
  return (
    <div className="doc-table-wrap">
      <table className="doc-table">
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {cellsOf(row).map((cell, cellIndex) =>
                cellIndex === 0 ? (
                  <th key={cellIndex} scope="row">
                    {cell}
                  </th>
                ) : (
                  <td key={cellIndex}>
                    {/^https?:\/\//.test(cell) ? (
                      <a href={cell} target="_blank" rel="noopener noreferrer nofollow">
                        {cell}
                      </a>
                    ) : (
                      cell
                    )}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {table.lastCheckedAt ? (
        <p className="doc-meta">
          <time dateTime={table.lastCheckedAt}>{checkedLabel.replace("{date}", table.lastCheckedAt)}</time>
        </p>
      ) : null}
    </div>
  );
}

export function CopySectionView({
  section,
  checkedLabel,
}: {
  section: CopySection;
  checkedLabel: string;
}) {
  const items = section.items ?? [];
  const steps = section.steps ?? [];
  return (
    <section className="doc-section" id={section.id} aria-labelledby={`${section.id}-title`}>
      <h2 id={`${section.id}-title`}>{section.title}</h2>
      {section.body ? (
        <p>
          <RichText text={section.body} />
        </p>
      ) : null}
      {items.length > 0 ? (
        <ul>
          {items.map((item, index) => (
            <li key={index}>
              {item.title ? <strong>{item.title}</strong> : null}
              {item.title && item.body ? " " : null}
              {item.body ? <RichText text={item.body} /> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {steps.length > 0 ? (
        <ol className="step-list">
          {steps.map((step, index) => (
            <li key={index}>
              <div>
                {step.title ? <h3>{step.title}</h3> : null}
                {step.body ? (
                  <p>
                    <RichText text={step.body} />
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      {section.table ? <CopyTable table={section.table} checkedLabel={checkedLabel} /> : null}
    </section>
  );
}

export function CopySections({
  sections,
  checkedLabel,
}: {
  sections: CopySection[];
  checkedLabel: string;
}) {
  return (
    <>
      {sections.map((section) => (
        <CopySectionView key={section.id} section={section} checkedLabel={checkedLabel} />
      ))}
    </>
  );
}

export function DocToc({
  sections,
  label,
  headingLevel = 2,
}: {
  sections: CopySection[];
  label: string;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 3 ? "h3" : "h2";
  return (
    <nav className="doc-toc" aria-label={label}>
      <Heading>{label}</Heading>
      <ul>
        {sections.map((section) => (
          <li key={section.id}>
            <a href={`#${section.id}`}>{section.title}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function FaqList({ faq, title }: { faq: FaqEntry[]; title: string }) {
  if (faq.length === 0) return null;
  return (
    <section className="doc-section" id="faq" aria-labelledby="faq-title">
      <h2 id="faq-title">{title}</h2>
      <ul className="faq-list">
        {faq.map((entry) => (
          <li className="faq-item" key={entry.question}>
            <h3>{entry.question}</h3>
            <p>
              <RichText text={entry.answer} />
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** CTAs the page may show: a checkout control is only shown while sales are open. */
export function visibleCtas(ctas: Cta[] | undefined, salesOpen: boolean): Cta[] {
  return (ctas ?? []).filter((cta) => salesOpen || cta.action !== "checkout");
}
