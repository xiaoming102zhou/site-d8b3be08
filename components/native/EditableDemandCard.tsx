"use client";

import { useState } from "react";
import { DEMAND_CARDS, type DemandCard } from "../../lib/features";
import { isConcreteSourceUrl } from "../../lib/source-url";

type EditableField = "title" | "pain" | "workaround" | "gap" | "shape" | "users";

const FIELDS: { key: EditableField; label: string }[] = [
  { key: "title", label: "一句话标题" },
  { key: "pain", label: "谁在痛" },
  { key: "workaround", label: "现在怎么凑合" },
  { key: "gap", label: "现有工具缺哪一步" },
  { key: "shape", label: "最小可做形态" },
  { key: "users", label: "第一批用户在哪" },
];

export function EditableDemandCard() {
  const source = DEMAND_CARDS[0];
  const [card, setCard] = useState<DemandCard>(source);

  function update(key: EditableField, value: string) {
    setCard((current) => ({ ...current, [key]: value }));
  }

  return (
    <article className="editable-demand-card" data-example-card="filled-editable">
      <div className="editable-demand-card-head">
        <div>
          <p className="editable-demand-card-kicker">{isConcreteSourceUrl(card.sourceUrl) ? "真实示例 · 可编辑副本" : "未核验记录 · 可编辑副本"}</p>
          <p className="editable-demand-card-meta">{card.community} · {card.postedAt} · {card.category}</p>
        </div>
        {isConcreteSourceUrl(card.sourceUrl) ? (
          <a href={card.sourceUrl} target="_blank" rel="noopener noreferrer">查看原帖</a>
        ) : (
          <span role="status">未核验：缺少可打开的具体原帖链接</span>
        )}
      </div>
      <div className="editable-demand-card-fields">
        {FIELDS.map(({ key, label }) => (
          <label key={key} className={key === "title" ? "editable-demand-card-field editable-demand-card-title" : "editable-demand-card-field"}>
            <span>{label}</span>
            {key === "title" ? (
              <input value={card[key]} onChange={(event) => update(key, event.target.value)} />
            ) : (
              <textarea rows={3} value={card[key]} onChange={(event) => update(key, event.target.value)} />
            )}
          </label>
        ))}
      </div>
      <p className="editable-demand-card-note">编辑只发生在当前页面，不会改动需求雷达的卡片库。</p>
    </article>
  );
}
