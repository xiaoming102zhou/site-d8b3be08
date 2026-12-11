// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.

/** Every string the site's code uses, in the primary language. */
const primary = {
  skipToContent: "跳到主要内容",

  // ---- chrome ----
  menuLabel: "菜单",
  navLabel: "主导航",
  footerLabel: "站内链接",
  accountSignIn: "登录",
  accountComingSoon: "登录即将开放",
  accountSignOut: "退出登录",
  accountManage: "管理订阅",
  accountUpgrade: "升级",
  accountArea: "账户",
  accountPlan: "套餐：{plan}",
  planFree: "免费档",

  // ---- the tool ----
  toolQueryLabel: "方向短语",
  toolQueryPlaceholder: "例如：修车店的车辆状态",
  toolQueryHint: "写一句你现在能说出口的方向，不用把模型想清楚。",
  toolCategoryLabel: "类目",
  toolStart: "检索",
  toolStartWaiting: "先写一个方向",
  toolErrorEmpty: "先写一个方向，或从类目里选一个再检索。",
  toolRunning: "正在比对卡片",
  toolRunningHint: "在你的浏览器里比对标签，不联网。",
  toolProgress: "已比对 {done} / {total} 张卡片",
  toolResultHits: "命中 {count} 张卡片",
  toolResultCategory: "类目「{category}」命中 {count} 张卡片",
  toolResultCategoryNote: "类目已筛到「{category}」，方向短语只用来排序。",
  toolNoMatchTitle: "没有命中的卡片",
  toolNoMatchBody: "还没有这类卡片：这个方向在库里没有收录。相邻类目里最接近的几张落在这里：{categories}。按类目再筛一遍，或者换一个相邻的说法。",
  toolNoMatchEmpty: "这个方向在库里还没有卡片，也没有足够接近的卡片。换一个相邻的说法，或者从类目里选一个。",
  toolExamplesTitle: "今天可以试的三个方向",
  toolExamplesHint: "点一下就是一次真实检索。",
  toolExamplesAgain: "换个方向再试",
  toolExamplesCredit: "示例方向由本站自有整理，不来自外部授权素材。",
  toolLibrary: "卡片库共 {count} 张，每张都带社区名、发帖日期和原帖链接。",
  toolIdleTitle: "结果会落在这一栏",
  toolIdleBody: "左边写一个方向，或者选一个类目，按「检索」，这里会摊开命中的卡片和一张开工清单。",
  toolTickLabel: "标签重合度 {n}/5",
  toolCardShapeLead: "最先能做的样子",
  toolObserved: "观察于 {date}",
  toolSource: "原帖链接",
  toolPlanTitle: "开工清单",
  toolPlanHint: "整段复制，贴进备忘录或项目文档就能开工。",
  toolCopy: "一键复制开工清单",
  toolCopied: "已复制到剪贴板",
  toolCopyFailed: "没能写入剪贴板，请手动选取上面的清单。",
  toolPrivacy: "检索在你这台设备上完成，方向短语不上传、不写日志。",
  toolRerun: "再筛一次",
  toolEvidenceLine: "命中 {count} 张卡片，其中证据 8/8 的有 {full} 张",
  toolEvidenceStamp: "证据 {filled}/8",
  toolPunchLabel: "证据 {filled}/8 格，共 8 格",
  toolCardOpenLabel: "展开五件事",
  toolPostLink: "原帖",
  toolNearestTitle: "最接近的三张",
  toolPlanKicker: "今天的单子",
  toolDownload: "下载这份清单",
  toolDownloadFile: "需求雷达-开工清单.md",

  // ---- card fields ----
  fieldPain: "谁在痛",
  fieldWorkaround: "现在怎么凑合",
  fieldGap: "现有工具缺哪一步",
  fieldShape: "最小可做形态",
  fieldUsers: "第一批用户在哪",

  // ---- contact form ----
  contactEmailLabel: "回信邮箱",
  contactMessageLabel: "要问的事",
  contactEmailHint: "我们只拿它回这一封信，不做别的事。",
  contactMessageHint: "写上你卡在哪一步、想拿需求雷达做什么，我们好答到点上。",
  contactSubmit: "发送消息",
  contactSending: "正在发送…",
  contactSent: "收到了。我们会回到你留的邮箱。",
  contactFailed: "没发出去（{reason}）。稍等一下再用上面的表单发一次。",
  contactRequired: "先填上邮箱和要问的事。",
  contactName: "怎么称呼",
  contactNamePlaceholder: "例如：阿明",
  contactEmail: "回信邮箱",
  contactEmailPlaceholder: "you@example.com",
  contactMessage: "要问的事",
  contactMessagePlaceholder: "你卡在哪一步、想拿需求雷达做什么，写清楚我们好答到点上。",
  planUnavailable: "三个付费档暂时都不能在线购买：想先开通、问额度或对不上账，[写信给需求雷达](/contact/) 说一句你要的档位，我们在回信里答清楚。",
  docRefund: "退款与取消",

  contactFormTitle: "写一封短信",
  contactAsideTitle: "可以写信说这些",

  // ---- document pages ----
  docTocLabel: "本页目录",
  docBackToTool: "回到需求雷达检索",
  docContactAction: "写信给我们",
  docTableChecked: "核对于 {date}",
  docLastUpdated: "最后更新于 {date}",
  faqTitle: "常见问题",
  endTitle: "再筛一个方向",
  endBody: "换一个说法、换一个类目，看看今天还有哪些需求能开工。",
  endAction: "回到检索框",
  footerBuiltWith: "由 ShipSite 搭建",

  // ---- pricing ----
  planMonthly: "按月",
  planYearly: "按年",
  planPerMonth: "/月",
  planPerYear: "/年",
  planIntro: "新客首月 {price}",
  planThen: "之后 {price}/月",
  planYearlyNote: "按年 {price} 一次付清",
  planSave: "省 {amount}",
  planRecommended: "推荐档",
  planPerOnce: "/ 一次",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code. */
const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it. */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
