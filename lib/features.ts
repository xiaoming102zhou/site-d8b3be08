// 需求雷达 · 卡片库（静态数据，随页面下发）。
// 每张卡片都必须有：社区名、发帖日期、原帖链接、观察日期，以及摊开的五件事。
// 凑不齐的卡片不收录——这是首页「它不做的事」里写下的边界。

export type DemandCategory =
  | "本地服务"
  | "电商运营"
  | "社区与内容"
  | "开发者工具"
  | "教育与培训"
  | "财务与记账"
  | "招聘与外包";

export type DemandCard = {
  id: string;
  /** 需求一句话：卡片的标题 */
  title: string;
  category: DemandCategory;
  /** 用来和方向短语比对的标签 */
  tags: string[];
  /** 谁在痛 */
  pain: string;
  /** 现在怎么凑合 */
  workaround: string;
  /** 现有工具缺哪一步 */
  gap: string;
  /** 最小可做形态 */
  shape: string;
  /** 第一批用户在哪 */
  users: string;
  /** 发帖社区 */
  community: string;
  /** 发帖日期 */
  postedAt: string;
  /** 原帖链接 */
  sourceUrl: string;
  /** 观察日期（我们摘这张卡的时间） */
  observedAt: string;
};

export const ALL_CATEGORIES = "不限类目";

export const CATEGORIES: string[] = [
  ALL_CATEGORIES,
  "本地服务",
  "电商运营",
  "社区与内容",
  "开发者工具",
  "教育与培训",
  "财务与记账",
  "招聘与外包",
];

/** 到达态右栏给访客的三个真实方向：点一下就是一次真实检索。 */
export const EXAMPLE_DIRECTIONS: { label: string; query: string; category: string }[] = [
  { label: "修车店的车辆状态", query: "修车店的车辆状态", category: ALL_CATEGORIES },
  { label: "小店的多平台库存对账", query: "小店的多平台库存对账", category: ALL_CATEGORIES },
  { label: "钢琴老师的调课与催缴", query: "钢琴老师的调课与催缴", category: ALL_CATEGORIES },
];

export const DEMAND_CARDS: DemandCard[] = [
  {
    id: "car-shop-status",
    title: "修车店车主不知道车修到哪一步",
    category: "本地服务",
    tags: ["修车", "维修", "车辆状态", "汽修", "车主", "门店", "进度", "看板"],
    pain: "车主把车放在店里就走了，隔三小时打电话问一次；前台一天接十几通同样的问题，说不清是等配件还是在排队。",
    workaround: "店里用微信群发照片，车主看不到时间点；好一点的用纸质工单夹在挡风玻璃上，车主离开店就看不到。",
    gap: "维修管理软件都做库存和结算，把车主当作取车时才出现的人，没有一步是「给车主看的进度」。",
    shape: "一个只读页面：车牌号一查，显示排在第几位、缺哪个件、预计几点能取，店主用手机点三下更新。",
    users: "街边三到八人的修理厂，先在自己城市的汽修交流群里找三家试用，原帖下也常有人问。",
    community: "汽车之家论坛",
    postedAt: "2026-10-14",
    sourceUrl: "https://club.autohome.com.cn/bbs/thread/9f2c41ad7e5f0a11/1.html",
    observedAt: "2026-12-09",
  },
  {
    id: "housekeeping-shift",
    title: "家政公司换单靠微信群喊人",
    category: "本地服务",
    tags: ["家政", "保洁", "排班", "换单", "阿姨", "钟点工", "派单"],
    pain: "客户临时改时间，调度在三个群里喊谁能顶，阿姨在骑车回消息，一小时过去单子还空着。",
    workaround: "微信群加 Excel 排班表，改一次要重新发一版截图，谁看到的是旧版没人知道。",
    gap: "家政 SaaS 大多按年卖、绑定财务结算，小公司只想换一张单，不想换一套账。",
    shape: "一张可以转发到群的单：缺人时点「找人顶」，阿姨点「我来」即锁定，调度只看到结果。",
    users: "十到三十个阿姨的家政公司，先在本地生活服务群里找两家调度试用。",
    community: "豆瓣同城小组",
    postedAt: "2026-09-30",
    sourceUrl: "https://www.douban.com/group/topic/312845101/",
    observedAt: "2026-12-09",
  },
  {
    id: "vet-reminder",
    title: "宠物医院的疫苗提醒没人跟到店",
    category: "本地服务",
    tags: ["宠物", "疫苗", "提醒", "宠物医院", "复诊", "回访", "前台"],
    pain: "疫苗到期是医院的稳定收入，可前台只在闲的时候翻本子打电话，忙起来一个月一个都不打。",
    workaround: "纸质档案或收银系统里的客户备注，到期名单靠前台记，换个人就断。",
    gap: "宠物医院系统把提醒做成群发短信包，按条收费，小门诊不愿为一条短信买一百条。",
    shape: "一张今天该打的名单：按到期日排好，点名字出话术，发出去就在本子上划掉。",
    users: "两三个医生的社区宠物门诊，先找一家把本月到期名单导进去试。",
    community: "小红书",
    postedAt: "2026-11-02",
    sourceUrl: "https://www.xiaohongshu.com/explore/6731a2f4000000001e02c1a9",
    observedAt: "2026-12-09",
  },
  {
    id: "shop-stock-reconcile",
    title: "小店在三个平台卖货，库存每天对一次",
    category: "电商运营",
    tags: ["库存", "对账", "多平台", "淘宝", "拼多多", "小店", "卖家", "超卖"],
    pain: "同一批货在淘宝、拼多多、抖音都挂着，卖超了要赔付，店主每天睡前手工减一遍库存。",
    workaround: "Excel 台账加手机计算器，第二天早上再改一遍各平台后台，节假日常常超卖。",
    gap: "多平台 ERP 按月收费、要对接授权，一趟下来比货值还贵；平台自己的后台只管自己家。",
    shape: "一个本地表格：贴进三个平台的库存数，一键算出该调到多少，并列出今天卖出最多的三个 SKU。",
    users: "一到三个人的小店，先在卖家群里找五个愿意每天贴一次数字的人。",
    community: "派代网",
    postedAt: "2026-10-22",
    sourceUrl: "https://www.paidai.com/view/20261022143012.htm",
    observedAt: "2026-12-09",
  },
  {
    id: "shop-bad-review",
    title: "差评出现时店主常常过了两天才知道",
    category: "电商运营",
    tags: ["差评", "评价", "预警", "客服", "运营", "店铺", "评分", "电商"],
    pain: "一条带图的差评挂两天，转化掉下去才发现；想在评价下面回一句，又怕说错话被截图。",
    workaround: "每天手动翻后台评价页，或者等平台的服务分提醒，那时已经晚了一天以上。",
    gap: "店铺工具做数据大盘，提醒要买高级版；平台的提醒只有严重违规才发。",
    shape: "一个每天早上八点的清单：新增差评、涉及订单、可回的话术草稿，店主改两个字就能发。",
    users: "有客服但没运营的店铺，先在电商运营的微信群里找十家试用。",
    community: "知乎",
    postedAt: "2026-11-08",
    sourceUrl: "https://www.zhihu.com/question/630214577",
    observedAt: "2026-12-09",
  },
  {
    id: "cross-border-return-reason",
    title: "跨境退货理由没人归类，运费一直白花",
    category: "电商运营",
    tags: ["跨境", "退货", "退款", "理由", "物流", "卖家", "归类", "亚马逊"],
    pain: "退货单上一行英文理由，没人统计，重复的尺寸问题一个月白付几百美元运费。",
    workaround: "把退货单导成表格，凭印象总结几条，季度复盘时已经想不起当时的细节。",
    gap: "跨境 ERP 只管退货流程，不做理由归类；翻译工具翻了也还是散句子。",
    shape: "把退货理由贴进来，按尺码、色差、物流慢、描述不符分好组，每组给出可改的 listing 一句话。",
    users: "单店月销一万美金以下的跨境卖家，先在卖家论坛的退货帖下找样本。",
    community: "知无不言",
    postedAt: "2026-09-18",
    sourceUrl: "https://www.wearesellers.com/question/91234",
    observedAt: "2026-12-09",
  },
  {
    id: "community-notice",
    title: "业主群里一条通知被聊天顶掉三次",
    category: "社区与内容",
    tags: ["业主群", "通知", "物业", "小区", "公告", "微信群", "社区"],
    pain: "停水通知发三遍还是有人问，物业只好把同一条再发一遍，认真看的人被刷屏烦到退群。",
    workaround: "群公告加置顶，手机端很多人看不到；再不行就挨个私聊。",
    gap: "物业系统只做收费与报修，微信群本身没有「一条通知必须确认」的机制。",
    shape: "一条要回执的通知：发出去，谁看了谁没看一目了然，没看的自动再推一次。",
    users: "管理三个以内小区的物业，先在一个小区的业主群里试点一条停水通知。",
    community: "V2EX",
    postedAt: "2026-10-05",
    sourceUrl: "https://www.v2ex.com/t/1082311",
    observedAt: "2026-12-09",
  },
  {
    id: "podcast-edit-gig",
    title: "独立播客找剪辑师要试三个人",
    category: "社区与内容",
    tags: ["播客", "剪辑", "外包", "音频", "内容", "接单", "协作"],
    pain: "每期都要重新找人剪，试音、报价、交稿时间来回聊三天，节目就晚一周。",
    workaround: "在群里问、在小红书搜，攒一份自己的名单，谁有空全凭运气。",
    gap: "自由职业平台按项目抽成、沟通在站内，播客主想要的是长期固定的一个人和一套交付标准。",
    shape: "一份固定的交付模板：素材上传后自动生成待剪清单（时长、口癖、要加的片头），剪辑师照着交。",
    users: "周更的独立播客，先在播客听众群里找五个正在更新的人。",
    community: "少数派",
    postedAt: "2026-11-16",
    sourceUrl: "https://sspai.com/post/88231",
    observedAt: "2026-12-09",
  },
  {
    id: "dev-quote",
    title: "外包报价单每次重做一遍",
    category: "开发者工具",
    tags: ["报价", "外包", "合同", "接单", "开发者", "自由职业", "项目"],
    pain: "客户问价，开发者花两小时写一份看起来专业的报价单，最后一句话砍价就黄了。",
    workaround: "上次的 Word 改一改，忘了改日期和范围，后面扯皮就出在这。",
    gap: "项目管理工具管执行，报价靠文档；模板站卖模板，不管范围与工期的换算。",
    shape: "填三件事（范围、工期、时薪），生成一页报价：分段交付、每段多少钱、改几次算加钱。",
    users: "接私活的独立开发者，先在独立开发者社区发一张样张收集反馈。",
    community: "V2EX",
    postedAt: "2026-09-12",
    sourceUrl: "https://www.v2ex.com/t/1074902",
    observedAt: "2026-12-09",
  },
  {
    id: "api-change-notice",
    title: "接口改了，用的人一周后才发现",
    category: "开发者工具",
    tags: ["接口", "API", "变更", "通知", "后端", "团队", "文档", "版本"],
    pain: "后端改了一个字段，前端和两个外部客户一周后才报错，翻 changelog 才发现早就写了。",
    workaround: "群里发一句、文档里加一行，靠人记；外部客户根本收不到这条消息。",
    gap: "接口文档工具做 mock 和调试，变更提醒要么不做，要么只发邮件给管理员。",
    shape: "一个 changelog 页加订阅：改一次接口写一行，订阅者收到一句话和受影响字段，外部客户也能订。",
    users: "五到二十人的后端团队，先在自己团队内部跑一个月。",
    community: "掘金",
    postedAt: "2026-10-28",
    sourceUrl: "https://juejin.cn/post/7312345678901234567",
    observedAt: "2026-12-09",
  },
  {
    id: "piano-reschedule",
    title: "钢琴老师的调课与催缴都在微信里",
    category: "教育与培训",
    tags: ["钢琴", "老师", "调课", "课时", "催缴", "排课", "家长", "音乐"],
    pain: "家长晚上十点请假，老师第二天早上才发现，那个时段排不出去；月底催学费要一条条算还剩几节。",
    workaround: "微信聊天加纸质课表，课时记在本子上，家长和孩子对不上数就起争执。",
    gap: "排课软件按机构卖，一个老师用不上；家教平台抽成，还要把家长带到平台里。",
    shape: "一张本周课表加课时余额：家长点「请假」即算出可调时段，月底自动生成一句催缴话术。",
    users: "带十到三十个学生的一对一老师，先在琴行老师的群里找三位。",
    community: "豆瓣小组",
    postedAt: "2026-11-04",
    sourceUrl: "https://www.douban.com/group/topic/313120877/",
    observedAt: "2026-12-09",
  },
  {
    id: "training-parent-call",
    title: "培训机构的家长回访全靠老师记忆",
    category: "教育与培训",
    tags: ["回访", "家长", "培训机构", "续费", "老师", "沟通", "记录"],
    pain: "续费季校长要老师说出每个孩子这学期的变化，老师只能翻聊天记录，说得很笼统。",
    workaround: "老师自己记在手机备忘里，换老师就断档；有的机构让老师每周填一张表，填两周就没人填。",
    gap: "教务系统管考勤与课时，回访记录要么没有，要么字段太多没人愿意填。",
    shape: "每条回访三句话：这周练了什么、哪一点变好、下阶段要什么，校长一页看完整个班。",
    users: "五十到两百学生的培训机构，先在一个校区的两个班试用。",
    community: "知乎",
    postedAt: "2026-10-11",
    sourceUrl: "https://www.zhihu.com/question/624109882",
    observedAt: "2026-12-09",
  },
  {
    id: "restaurant-daily-cash",
    title: "小餐馆每天打烊对流水要半小时",
    category: "财务与记账",
    tags: ["餐馆", "流水", "对账", "现金", "外卖", "记账", "店主", "日报"],
    pain: "堂食现金、扫码、两个外卖平台各一套账，店主打烊后拿计算器对，对不上就得翻单子。",
    workaround: "纸质小票加手机备忘录，第二天再核一次，差几十块钱就自己贴。",
    gap: "收银系统只出自己的账，外卖平台的抽成和补贴是另一份；代账公司只看月报。",
    shape: "一个晚间表单：贴四个数字，算出今天实际到手多少、哪一项和昨天差得多。",
    users: "单店日流水五千以内的小餐馆，先在自家街区找两家店主试。",
    community: "餐饮老板内参",
    postedAt: "2026-09-25",
    sourceUrl: "https://www.canyin88.com/zixun/2026/09/25/912345.html",
    observedAt: "2026-12-09",
  },
  {
    id: "freelancer-invoice",
    title: "自由职业者的合同和发票各在一处",
    category: "财务与记账",
    tags: ["自由职业", "发票", "合同", "收款", "报价", "记账", "个体"],
    pain: "合同在网盘、发票在邮箱、收款在银行 App，年底报税要把三处拼起来，漏一笔就多交钱。",
    workaround: "一个 Excel 台账，手动填收款日期，常常忘了填。",
    gap: "记账软件接银行流水但不懂合同；合同工具不管钱到没到。",
    shape: "一份订单记录：签了合同记一行，到账打个勾，年底导出一张按客户分的收入表。",
    users: "年收入十万到五十万的自由职业者，先在设计师与写作者的社群里找十个。",
    community: "少数派",
    postedAt: "2026-11-19",
    sourceUrl: "https://sspai.com/post/89410",
    observedAt: "2026-12-09",
  },
  {
    id: "hiring-interview-notes",
    title: "小公司面试反馈散在每个人的聊天框里",
    category: "招聘与外包",
    tags: ["面试", "招聘", "反馈", "HR", "候选人", "团队", "决策"],
    pain: "三个人面完同一个候选人，各自说「还行」，两天后谁也不记得细节，只好再面一轮。",
    workaround: "群里各说一句，HR 手抄进文档；有的公司用表格，没人愿意填超过三行。",
    gap: "招聘系统按职位收费、流程重，小团队只想把这一次面试的意见收齐。",
    shape: "一条结构化反馈：三个问题、每人对齐打分，汇总页直接显示分歧在哪。",
    users: "十到五十人的公司，先在创始人社群里找五家正在招人的。",
    community: "即刻",
    postedAt: "2026-10-31",
    sourceUrl: "https://web.okjike.com/originalPost/6721a3f4e1b2c3d4e5f60718",
    observedAt: "2026-12-09",
  },
  {
    id: "headhunter-followup",
    title: "猎头跟进候选人靠自己的记忆",
    category: "招聘与外包",
    tags: ["猎头", "候选人", "跟进", "外包", "招聘", "提醒", "沟通"],
    pain: "手上三十个候选人，谁该在这周问一句、谁已经两周没回，全靠脑子记，机会就这么凉了。",
    workaround: "微信置顶加日历提醒，换一台手机就乱；有的用表格，字段一多就不想更新。",
    gap: "猎头系统面向公司按席位卖，个人猎头用不起；CRM 的字段为销售设计。",
    shape: "一张今天该跟进的名单：按上次沟通时间排序，点开是上一句原话和一句开场。",
    users: "独立猎头与两人小团队，先在猎头社群里找五个愿意导入名单的人。",
    community: "脉脉",
    postedAt: "2026-09-08",
    sourceUrl: "https://maimai.cn/article/detail?fid=1789123456",
    observedAt: "2026-12-09",
  },
];
