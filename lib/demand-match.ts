// 需求雷达 · 匹配引擎（纯函数，浏览器里跑；不联网、不写日志）
//
// 规则（首页「它怎么筛出卡片」写的就是这一套）：
// 1. 方向短语里出现卡片标签（两个字以上），这张卡片就算命中；标签命中越多、覆盖越满，排得越前；
// 2. 一个标签都没命中时，方向短语和卡片正文的两字片段重合够多也算命中，刻度会明显偏低；
// 3. 选了类目就只在该类目里排序，方向短语用于排序而不是过滤；
// 4. 一张都不命中时不编卡片，给出相邻类目与最接近的三张。

import { ALL_CATEGORIES, DEMAND_CARDS, type DemandCard } from "./features";
import { isConcreteSourceUrl } from "./source-url";

export type Hit = {
  card: DemandCard;
  score: number;
  /** 方向短语里被标签覆盖的比例，0..1 */
  coverage: number;
  /** 方向短语与卡片正文的两字片段重合比例，0..1 */
  overlap: number;
  matchedTags: string[];
  /** 页边栏刻度（1..5） */
  ticks: number;
};

export type MatchResult = {
  kind: "hit" | "none";
  query: string;
  category: string;
  hits: Hit[];
  nearest: Hit[];
  adjacent: string[];
  plan: string;
  libraryCount: number;
};

/**
 * 一张卡在打孔条上亮几格（共 8 格）：五件事各一格、原帖一格、社区与日期一格、观察日期一格。
 * 页面的读数「证据 8/8 的有几张」就是数这里满格的卡片，不另编等级。
 */
export function evidenceOf(card: DemandCard): { filled: number; total: number } {
  const total = 8;
  const facts = [card.pain, card.workaround, card.gap, card.shape, card.users];
  let filled = facts.filter((value) => Boolean(value && value.trim())).length;
  if (isConcreteSourceUrl(card.sourceUrl)) filled += 1;
  if (card.community && card.postedAt) filled += 1;
  if (card.observedAt) filled += 1;
  return { filled, total };
}

const PUNCT = /[\s\u3000，。、？！：；,.?!:;'"“”‘’（）()《》〈〉「」【】\[\]\-—–~·…/\\]/g;

function normalize(value: string): string {
  return value.replace(PUNCT, "").toLowerCase();
}

function bigrams(value: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < value.length - 1; i += 1) out.push(value.slice(i, i + 2));
  return out;
}

function haystack(card: DemandCard): string {
  return normalize([card.title, card.tags.join(""), card.pain, card.workaround, card.gap, card.shape, card.users].join(""));
}

function scoreCard(card: DemandCard, query: string): Hit {
  const empty: Hit = { card, score: 0, coverage: 0, overlap: 0, matchedTags: [], ticks: 1 };
  if (!query) return empty;

  const matchedTags = card.tags.filter((tag) => {
    const t = normalize(tag);
    if (!t) return false;
    return query.includes(t) || (t.includes(query) && query.length >= 2);
  });

  // 命中标签在方向短语里覆盖了哪些字（同一次出现只算一次）
  const covered = new Array(query.length).fill(false);
  for (const tag of matchedTags) {
    const t = normalize(tag);
    let from = query.indexOf(t);
    while (from !== -1) {
      for (let i = from; i < from + t.length; i += 1) covered[i] = true;
      from = query.indexOf(t, from + 1);
    }
  }
  const coverage = query.length ? covered.filter(Boolean).length / query.length : 0;

  const grams = bigrams(query);
  const hay = haystack(card);
  const overlap = grams.length ? grams.filter((g) => hay.includes(g)).length / grams.length : 0;

  const score = coverage * 100 + matchedTags.length * 8 + overlap * 24;
  return {
    card,
    score: Math.round(score * 10) / 10,
    coverage,
    overlap,
    matchedTags,
    ticks: Math.max(1, Math.min(5, Math.round(coverage * 5) || (overlap >= 0.25 ? 1 : 0))),
  };
}

function byScore(a: Hit, b: Hit): number {
  return b.score - a.score || a.card.title.localeCompare(b.card.title, "zh");
}

function planFor(cards: DemandCard[], heading: string): string {
  const lines: string[] = [heading];
  cards.forEach((card, index) => {
    lines.push(
      "",
      `${index + 1}. ${card.title}`,
      `   类目：${card.category}`,
      `   谁在痛：${card.pain}`,
      `   现在怎么凑合：${card.workaround}`,
      `   现有工具缺哪一步：${card.gap}`,
      `   最小可做形态：${card.shape}`,
      `   第一批用户在哪：${card.users}`,
      ...(isConcreteSourceUrl(card.sourceUrl)
        ? [`   原帖链接：${card.sourceUrl}（${card.community} · ${card.postedAt}）`]
        : ["   原帖链接：未核验（缺少可打开的具体原帖链接）"]),
    );
  });
  return lines.join("\n");
}

/** 一次检索：方向短语 + 类目 → 命中的卡片、开工清单或相邻类目。 */
export function matchDemand(rawQuery: string, category: string, cards: DemandCard[] = DEMAND_CARDS): MatchResult {
  const query = normalize(rawQuery);
  const verifiedCards = cards.filter((card) => isConcreteSourceUrl(card.sourceUrl));
  const inCategory = Boolean(category) && category !== ALL_CATEGORIES;

  if (inCategory) {
    const pool = verifiedCards.filter((card) => card.category === category);
    const hits = pool.map((card) => scoreCard(card, query)).sort(byScore).slice(0, 6);
    return {
      kind: "hit",
      query: rawQuery,
      category,
      hits,
      nearest: [],
      adjacent: [],
      plan: planFor(hits.map((hit) => hit.card), `开工清单 · 类目：${category} · ${hits.length} 张卡片`),
      libraryCount: cards.length,
    };
  }

  const scored = verifiedCards.map((card) => scoreCard(card, query)).sort(byScore);
  // 一张卡片算命中：两个以上标签落在方向短语里，或一个标签就盖住了三分之一以上的字，
  // 或整句几乎都是用卡片自己的说法写的（正文两字片段重合一半以上）。
  // 只碰上「宠物」这种两个字、方向短语八成是别的东西时，宁可说没有命中。
  const hits = scored.filter(
    (hit) => hit.matchedTags.length >= 2 || hit.coverage >= 0.35 || hit.overlap >= 0.55,
  );
  if (hits.length) {
    const top = hits.slice(0, 6);
    return {
      kind: "hit",
      query: rawQuery,
      category: ALL_CATEGORIES,
      hits: top,
      nearest: [],
      adjacent: [],
      plan: planFor(top.map((hit) => hit.card), `开工清单 · 方向：${rawQuery.trim()} · ${top.length} 张卡片`),
      libraryCount: cards.length,
    };
  }

  const nearest = scored.filter((hit) => hit.score > 0).slice(0, 3);
  const adjacent: string[] = [];
  for (const hit of nearest) if (!adjacent.includes(hit.card.category)) adjacent.push(hit.card.category);

  return {
    kind: "none",
    query: rawQuery,
    category: ALL_CATEGORIES,
    hits: [],
    nearest,
    adjacent,
    // 没有命中就不出开工清单：清单是从命中卡片长出来的一步计划，
    // 相邻类目的卡片只用来指路，不冒充这个方向的答案，复制按钮也不出现。
    plan: "",
    libraryCount: cards.length,
  };
}
