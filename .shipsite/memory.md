# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-12-11 · Never point next.config distDir away from "dist" or replace the postbuild step to dodge a Windows "EBUSY rmdir dist": the lock is a leftover `npx serve dist`/wrangler process, and the workaround silently drops flatten-rs — why: Turn 15 moved the export to .next-export with a sync script; the build then shipped unflattened RSC payloads and no CSP manifest. Killing the stale serve processes freed dist and `npm run build` passed with the original config restored. (from run_b2436681-db2)

## Product decisions
- 2026-12-12 · 首页的「已核对公开抱怨」五列表格只出现一次，放在 what-you-get（冻结文案的「下面这块表」正指着它）；growth record strat-2026-12-12-fdc07c49 给 read-result 的同名表格是同一批行（recordKey 一致），不要再把它复制进 read-result 造成一页两张表的重复。 — why: 2026-12-12 执行该 record 时 read-result 与 what-you-get 各渲染了同一张五行表，一页重复；保留 read-result 的两条 item 文案、表格留在原区块，页面表格数回到 1。 (from run_cfd90f7e-233)
- 2026-12-11 · Sales-paused pricing page: the "暂时不能在线购买" fact is stated once, in a single .plan-state paragraph under the three cards (one quiet inline /contact/ link), and the three home-page direction examples are quiet underlined te — why: Post-launch findings: repeating the sentence in every card and three button-shaped examples beside the input broke "say each fact once" and the one-path first screen (P19/P5). The examples stay real <button data-shipsite-example> elements so the live tool pres (from run_3e098ff6-029)
- 2026-12-11 · 首页的工具下方顺序固定为：开场段落 →「输入一个方向，马上看命中的需求卡片」→ 三步（+旁栏图 /images/first-directions.png）→ 五件事表格 → 它不做什么 → 常见问题，回工具的动作「回到上面再筛一个方向」放在问答区块末尾、指向 #tool，边界区块不重复它。 — why: 冻结文案里 faq 是最后一个区块，回工具的动作若放在 limits 就会落到问答之前（上一轮记忆里已记录过同一个坑），页面结尾的呼应动作必须跟着最后一个区块走。 (from run_e420dc9a-be6)
- 2026-12-11 · Measurement lives in the site's own Worker: POST /api/_site/events writes shipsite_events (id 'evt_'+16hex) in D1 bound as DB; browser-only names refused, purchase/refund/checkout_started/checkout_completed are Worker-wr — why: The live POST answered 404 because the starter Worker answered no /api route; migration 0003/0004 must stay applied to preview and production D1 or every visit stops being recorded again. (from run_0bb172ed-c2a)
- 2026-12-11 · 首页的 composition 必须包含 faq 节点：冻结文案的 / 带一个 data-copy="faq" 的四问区块，而 frozen_sections 只列了 tool/how-it-works/what-you-get/limits，漏放 faq 会整段问答渲染不出，收尾的「再筛一个方向」也会跑到问答之前。 — why: copy/pages/home.html 的实际区块顺序是 opening→tool→how-it-works→what-you-get→limits→faq；route 的 section 清单与文案不完全一致，按清单搭树会丢区块。 (from run_67d900f1-6f1-design)

## Open issues
- 2026-12-11 · shipsite_contact_messages must match the Worker's insert exactly: (id "msg_"+16hex, path default /contact/, payload JSON with name/email/message, created_at) — a differently-shaped table makes POST /api/_site/contact ans — why: The post-launch finding "contact submit stored no row" came back because the D1 table's columns did not match backend/api.mjs handleContact; migration 0005 rebuilds it and must stay applied to preview and production DB. (from run_4d72827e-de2)
- 2026-12-11 · 本轮 render_draft 因站长 Cloudflare 浏览器当日额度用尽而无法出图（owner_browser_unavailable），首页首屏没有渲染稿；工程师须按 design_system.first_screen_brief 与 Components 章节搭首屏，不要等一张不存在的画。 — why: render_draft 返回 owner_browser_unavailable:daily_allowance_spent，重试同一代码也会被同一额度挡住；设计文档本身已通过 check_design。 (from run_e420dc9a-be6)

## Lessons
- 2026-12-28 · 首页工具当前已经按冻结顺序直接放在一行 h1 后，导语和内容区块在工具之后；不要为重复的版式建议移动或删减冻结文案。 — why: HomePage.tsx 的 home-stage 先渲染 h1、DemandRadar、隐私提示和导语，sections 随后渲染，符合平台的一路径首屏结构。 (from run_198a78a3-3eb)
- 2026-12-12 · 文档页的两处坑：`.page-end` 必须与 `.doc-body` 平级挂在 `main.page-main` 下（嵌进 `.doc-body` 会再吃一层内边距，比别的区块多缩进 24px）；手机端堆叠表格规则只能作用于 `.doc-table tbody th`，把 thead 的 th 也设成 display:block/width:100% 会把它压成 24px 宽 273px 高的竖条。 — why: 2026-12-12 修复 post-launch 的两条对齐/表头 finding：/contact/ 的 page-end 缩进和全站 th 24×273 都由这两条 CSS/结构引起，改结构而不是加页面级 override。 (from run_67b1f2cf-160)
- 2026-12-11 · check_design 的 components 检查要求文档正文里出现英文小标题「primary button / secondary button / not-ready button / upload area / text input / select / slider」，每项写清外观与 hover/focus/active/未就绪状态；只写中文「主按钮、次级按钮、下拉、滑轨」会被判未指定，整份文档不通过。 — why: 本轮 check_design 连续四次以同一条 components 失败返回，直到正文改用英文小标题才通过；期间中文描述已很完整，说明检查器按英文关键词匹配。 (from run_e420dc9a-be6)
- 2026-12-11 · render_draft 的草稿里不能出现任何站外 URL（连截图用的 news.ycombinator.com 原帖链接都不行），否则整份草稿被 design_comp_external_url 拒回；示例原帖一律写成 href="#tool" 之类的页内锚点。 — why: 上一轮首页草稿两次被拒/一次无效渲染，其中一次就因草稿里放了 HN 原帖外链；草稿里的外链不是页面内容，会被当作外部资源校验。 (from run_8033c7a0-5f4-design)
