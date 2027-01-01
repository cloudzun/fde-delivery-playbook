import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const DOCS_DIR = path.join(REPO_ROOT, "docs");
const SRC_DIR = path.join(__dirname, "src");
const DIST_DIR = path.join(__dirname, "dist");

const SITE_URL = "https://fde-playbook.huaqloud.com";
const GITHUB_URL = "https://github.com/cloudzun/fde-delivery-playbook";
const MAIN_SITE_URL = "https://fde.huaqloud.com/";

const GUIDE_CHAPTERS = [
  {
    num: "01",
    slug: "01-use-case-triage",
    short: "用例筛选与立项",
    title: "第 1 章 用例筛选与立项",
    gate: "排除非智能体 → 双维检核",
    deliverable: "《用例筛选表》",
    summary: "先排除规则、模型与单次调用等简单解法，再按技术、商业与准备度分流去向。",
    labSlug: "01-use-case-triage",
    screen: 1
  },
  {
    num: "02",
    slug: "02-discovery-and-baseline",
    short: "需求探索与基线采集",
    title: "第 2 章 需求探索与基线采集",
    gate: "访谈挖隐性规则 → 基线存档",
    deliverable: "基线报告 & ARD v0.1",
    summary: "访谈跟岗挖出旧文档漏掉的隐性规则，首日发起权限评审并留存基线。",
    labSlug: "02-discovery-and-baseline",
    screen: 2
  },
  {
    num: "03",
    slug: "03-target-workflow-design",
    short: "目标流程与方案设计",
    title: "第 3 章 目标流程与方案设计",
    gate: "开建前书面确认验收标准",
    deliverable: "目标泳道 & 验收清单",
    summary: "目标流程画到与现状同细，划清人机分工、不可逆红线检查点与唯一决策人。",
    labSlug: "03-target-workflow-design",
    screen: 3
  },
  {
    num: "04",
    slug: "04-pilot-and-30d-activation",
    short: "试点设计与 30 天激活",
    title: "第 4 章 试点设计与 30 天激活",
    gate: "ROI 有分母 → 第 30 天有结论",
    deliverable: "Delivery Plan Pack",
    summary: "选定首批团队，用基线算清 ROI，规划从监督到委托的 30 天节奏。",
    labSlug: "04-pilot-and-30d-activation",
    screen: 4
  },
  {
    num: "05",
    slug: "05-delivery-and-quality-gates",
    short: "交付执行与质量门",
    title: "第 5 章 交付执行与质量门",
    gate: "黄金集达标 → 影子模式验证",
    deliverable: "评测报告 & 影子证据包",
    summary: "用真实案件建黄金集与验证集，按错误代价加权评分，经调优与影子模式验证。",
    labSlug: "05-delivery-and-quality-gates",
    screen: 5
  },
  {
    num: "06",
    slug: "06-signoff-and-rollout",
    short: "上线签核与分阶段推出",
    title: "第 6 章 上线签核与分阶段推出",
    gate: "书面签核 & 无需开会即回滚",
    deliverable: "签核包 & 推出回滚预案",
    summary: "对照锁定标准与影子证据书面签核，写清分阶段放行、回滚触发线与一线培训。",
    labSlug: "06-signoff-and-rollout",
    screen: 6
  },
  {
    num: "07",
    slug: "07-operations-handover",
    short: "运维交接与持续改进",
    title: "第 7 章 运维交接与持续改进",
    gate: "变更回归 & SOP 同步更新",
    deliverable: "维护四件套 & 告警清单",
    summary: "移交给内部团队长期维护，持续监控质量漂移与成本，错案回填并同步 SOP。",
    labSlug: "07-operations-handover",
    screen: 7
  }
];

const LAB_MANUALS = [
  { num: "01", slug: "01-use-case-triage", title: "实验 1 用例筛选与立项", short: "5 候选需求分流校验", screen: 1, guideSlug: "01-use-case-triage" },
  { num: "02", slug: "02-discovery-and-baseline", title: "实验 2 需求探索与基线采集", short: "200 单基线与 ARD v0.1", screen: 2, guideSlug: "02-discovery-and-baseline" },
  { num: "03", slug: "03-target-workflow-design", title: "实验 3 目标流程与方案设计", short: "本地领域模型与红线校验", screen: 3, guideSlug: "03-target-workflow-design" },
  { num: "04", slug: "04-pilot-and-30d-activation", title: "实验 4 试点设计与 30 天激活", short: "组装 Delivery Plan Pack", screen: 4, guideSlug: "04-pilot-and-30d-activation" },
  { num: "05", slug: "05-delivery-and-quality-gates", title: "实验 5 交付执行与质量门", short: "v0→v2 评测调优与影子流", screen: 5, guideSlug: "05-delivery-and-quality-gates" },
  { num: "06", slug: "06-signoff-and-rollout", title: "实验 6 上线签核与分阶段推出", short: "分桶签核与回滚阈值", screen: 6, guideSlug: "06-signoff-and-rollout" },
  { num: "07", slug: "07-operations-handover", title: "实验 7 运维交接与持续改进", short: "漂移告警、回填与 SOP 同步", screen: 7, guideSlug: "07-operations-handover" },
  { num: "08", slug: "08-scenario-b-backflow", title: "实验 8 可选：能力回注第二场景", short: "零改代码切换 IT 服务台", screen: 8, guideSlug: null },
  { num: "卡", slug: "cards", source: "offline-cards/workshop-cards.md", title: "线下小组讨论引导卡", short: "第 1 章四象限 & 第 6 章签核会", screen: 1, guideSlug: null }
];

const DELIVERABLES = [
  { tag: "CH 01", title: "用例筛选表", sub: "两道检核、去向与补齐清单" },
  { tag: "CH 02", title: "ARD v0.1 & 基线报告", sub: "七部分需求文档与 ROI 分母" },
  { tag: "CH 03", title: "目标流程与验收标准", sub: "目标泳道、分工与红线检查点" },
  { tag: "CH 04", title: "Delivery Plan Pack", sub: "试点设计、ROI 与种子用户计划" },
  { tag: "CH 05", title: "黄金数据集与评分器", sub: "真实快照、验证集与加权评分" },
  { tag: "CH 05", title: "影子模式证据包", sub: "质量、延迟与单件成本对照" },
  { tag: "CH 06", title: "上线签核与回滚预案", sub: "书面放行决定与回滚触发线" },
  { tag: "CH 07", title: "运维交接四件套", sub: "手册、评测、配置与回滚流程" }
];

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugifyHeading(text) {
  const clean = text.replace(/<[^>]+>/g, "").trim();
  return clean
    .toLowerCase()
    .replace(/[^\u4e00-\u9fa5a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-") || "section";
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writePage(relPath, html) {
  const full = path.join(DIST_DIR, relPath);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, html, "utf-8");
}

function renderMarkdownWithToc(md, linkRewriter) {
  const toc = [];
  const usedIds = new Map();
  const renderer = new marked.Renderer();

  renderer.heading = function ({ tokens, depth }) {
    const text = this.parser.parseInline(tokens);
    let id = slugifyHeading(text);
    if (usedIds.has(id)) {
      const n = usedIds.get(id) + 1;
      usedIds.set(id, n);
      id = `${id}-${n}`;
    } else {
      usedIds.set(id, 1);
    }
    if (depth === 2) {
      toc.push({ id, text: text.replace(/<[^>]+>/g, "") });
    }
    return `<h${depth} id="${id}">${text}</h${depth}>\n`;
  };

  renderer.code = function ({ text, lang }) {
    const language = (lang || "").trim().toLowerCase();
    if (language === "mermaid") {
      return `<div class="mermaid-frame"><pre class="mermaid">${escapeHtml(text)}</pre></div>\n`;
    }
    const label = language || "text";
    return `<div class="code-wrap"><div class="code-head"><span>${escapeHtml(label)}</span><button type="button" class="copy-btn">复制</button></div><pre><code class="language-${escapeHtml(label)}">${escapeHtml(text)}</code></pre></div>\n`;
  };

  renderer.link = function ({ href, title, tokens }) {
    const text = this.parser.parseInline(tokens);
    let target = href || "";
    if (linkRewriter) target = linkRewriter(target);
    const isExt = /^https?:\/\//i.test(target) && !target.startsWith(SITE_URL);
    const attrs = isExt ? ' target="_blank" rel="noopener noreferrer"' : "";
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
    return `<a href="${escapeHtml(target)}"${titleAttr}${attrs}>${text}</a>`;
  };

  const html = marked.parse(md, { gfm: true, breaks: false, renderer });
  return { html, toc };
}

function layout({ title, description, activeNav, canonicalPath, bodyHtml, extraCss = [], extraScripts = [], needsMermaid = false }) {
  const navItems = [
    { key: "home", label: "总览", href: "/" },
    { key: "guide", label: "7 章手册", href: "/guide/" },
    { key: "lab", label: "8 屏演练", href: "/lab/", dot: true },
    { key: "labs", label: "实验与沙盒", href: "/labs/" },
    { key: "about", label: "关于作者", href: "/about/" }
  ];

  const desktopNav = navItems
    .map(
      (n) =>
        `<a class="vtab${activeNav === n.key ? " active" : ""}" href="${n.href}">${n.dot ? '<span class="dot"></span>' : ""}${n.label}</a>`
    )
    .join("\n        ");

  const mobileNav = navItems
    .map(
      (n) => `<a class="${activeNav === n.key ? "active" : ""}" href="${n.href}">${n.label}</a>`
    )
    .join("\n      ");

  const cssLinks = [
    `<link rel="stylesheet" href="/assets/styles.css">`,
    ...extraCss.map((c) => `<link rel="stylesheet" href="${c}">`)
  ].join("\n  ");

  const scripts = [
    ...(needsMermaid ? [`<script src="/assets/mermaid.min.js" defer></script>`] : []),
    `<script src="/assets/app.js" defer></script>`,
    ...extraScripts.map((s) => `<script src="${s}" defer></script>`)
  ].join("\n  ");

  const canonical = `${SITE_URL}${canonicalPath}`;

  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="zh_CN">
  <meta property="og:site_name" content="FDE 交付实战手册">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <script>
    (function () {
      var t = "light";
      try {
        var s = localStorage.getItem("fde_playbook_theme");
        if (s === "light" || s === "dark") t = s;
      } catch (e) {}
      document.documentElement.setAttribute("data-theme", t);
    })();
  </script>
  ${cssLinks}
</head>
<body>
  <div id="grid" aria-hidden="true"></div>
  <div id="vig" aria-hidden="true"></div>

  <header class="site-header">
    <div class="wrap hrow">
      <a class="brand" href="/">
        <img class="brand-mark" src="/favicon.svg" alt="" width="26" height="26">
        <span>FDE 交付实战手册</span>
        <span class="sep">·</span>
        <span class="sub">开源中文版</span>
      </a>

      <nav class="vtabs" aria-label="主导航">
        ${desktopNav}
      </nav>

      <div class="hact">
        <a class="icon-btn" href="${GITHUB_URL}" target="_blank" rel="noopener noreferrer" aria-label="GitHub 仓库" title="GitHub 仓库">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5A12 12 0 0 0 8.2 23.9c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0C17.3 4.7 18.3 5 18.3 5c.6 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z"/></svg>
        </a>
        <button id="themeToggle" class="icon-btn" type="button" aria-label="切换浅色/深色主题" title="切换主题">
          <svg class="ico-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          <svg class="ico-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
        </button>
        <a class="cta-btn" href="${MAIN_SITE_URL}" target="_blank" rel="noopener noreferrer">FDE 企业内训 ↗</a>
        <button id="navToggle" class="icon-btn nav-toggle" type="button" aria-expanded="false" aria-label="展开菜单">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>
        </button>
      </div>
    </div>
    <nav id="mmenu" class="mmenu" aria-label="移动端导航">
      ${mobileNav}
      <a href="${MAIN_SITE_URL}" target="_blank" rel="noopener noreferrer">FDE 企业内训 ↗</a>
    </nav>
  </header>

  <main class="site-main">
    <div class="wrap">
      ${bodyHtml}
    </div>
  </main>

  <footer class="site-footer">
    <div class="wrap foot-row">
      <div>FDE 交付实战手册 · 开源中文教程与沙盒 ｜ 基于 Anthropic 公开方法论独立整理（非官方）</div>
      <div>作者：<a href="/about/">程尊华 (Abraham Cheng)</a> ｜ 微信 <code>flagzun</code> ｜ <a href="mailto:info@cloudzun.com">info@cloudzun.com</a> ｜ <a href="https://www.huaqloud.com" target="_blank" rel="noopener noreferrer">程尊华 · HuaQloud 官网 ↗</a> ｜ 文档 <a href="${GITHUB_URL}/blob/main/LICENSE-CONTENT" target="_blank" rel="noopener noreferrer">CC BY-NC-SA 4.0</a> · 代码 <a href="${GITHUB_URL}/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT</a></div>
    </div>
  </footer>

  ${scripts}
  <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"72f03345f82e4fa69b0f49a4080e5a50"}'></script>
</body>
</html>
`;
}

function buildHome() {
  const stageCards = GUIDE_CHAPTERS.map(
    (c) => `
      <article class="stage-card">
        <div class="stage-top">
          <span class="stage-code">CH ${c.num}</span>
          <span class="stage-gate">${escapeHtml(c.gate)}</span>
        </div>
        <h3>${escapeHtml(c.short)}</h3>
        <p>${escapeHtml(c.summary)}</p>
        <div class="stage-deliver">核心交付物：<strong>${escapeHtml(c.deliverable)}</strong></div>
        <div class="stage-links">
          <a href="/guide/${c.slug}/">读手册</a>
          <a class="lab-link" href="/lab/#screen-${c.screen}">练第 ${c.screen} 屏</a>
          <a href="/labs/${c.labSlug}/">实验 ${c.num}</a>
        </div>
      </article>`
  ).join("\n");

  const bonusCard = `
      <article class="stage-card bonus">
        <div class="stage-top">
          <span class="stage-code">BONUS · 屏 8</span>
          <span class="stage-gate">零改代码跨场景复用</span>
        </div>
        <h3>能力回注第二场景</h3>
        <p>不改评分器与通用协议，仅替换 <code>domain_model.yaml</code> 与数据，即可复用至 IT 服务台。</p>
        <div class="stage-deliver">核心验证：<strong>IT 红线 0 漏检 · 93.3% 准确率</strong></div>
        <div class="stage-links">
          <a href="/labs/08-scenario-b-backflow/">读实验 8</a>
          <a class="lab-link" href="/lab/#screen-8">练第 8 屏</a>
        </div>
      </article>`;

  const deliverHtml = DELIVERABLES.map(
    (d) => `
      <div class="deliver-item">
        <div class="d-tag">${escapeHtml(d.tag)}</div>
        <div class="d-title">${escapeHtml(d.title)}</div>
        <div class="d-sub">${escapeHtml(d.sub)}</div>
      </div>`
  ).join("\n");

  const body = `
    <section class="hero">
      <div class="eyebrow">// OPEN PLAYBOOK · 开源企业级 AI 智能体交付方法论</div>
      <h1>把 AI 智能体从 Demo<br>做成<span class="grad-text">可签核的生产系统</span></h1>
      <p class="hero-sub">
        <span class="hero-line">基于 Anthropic 公开的 FDE 工程实践独立整理并扩展，面向一线交付团队开源。</span>
        <span class="hero-line">含 7 章中文手册、8 屏交互演练，以及可离线可实跑的工单评测沙盒。</span>
      </p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="/lab/">在线体验 8 屏实战演练 →</a>
        <a class="btn btn-secondary" href="/guide/01-use-case-triage/">阅读 7 章完整手册</a>
        <a class="btn btn-secondary" href="${GITHUB_URL}" target="_blank" rel="noopener noreferrer">GitHub 开源仓库 ↗</a>
      </div>
      <div class="hero-note">零注册 · 零外部依赖 · 文档 CC BY-NC-SA 4.0 · 代码 MIT</div>
    </section>

    <section class="stats-grid" aria-label="核心资产数据">
      <div class="stat-card">
        <div class="stat-num">7 章 · 16 图</div>
        <div class="stat-label">完整交付方法论指南</div>
        <div class="stat-desc">约 2.5 万汉字，从立项分流到运维交接闭环</div>
      </div>
      <div class="stat-card">
        <div class="stat-num">8 屏交互</div>
        <div class="stat-label">浏览器零门槛演练场</div>
        <div class="stat-desc">拖放归类、轨迹诊断、签核判断、漂移闭环</div>
      </div>
      <div class="stat-card">
        <div class="stat-num">340+ 工单</div>
        <div class="stat-label">埋坑模拟沙盒数据集</div>
        <div class="stat-desc">基线、黄金集、锁定验证集、影子流与漂移流</div>
      </div>
      <div class="stat-card">
        <div class="stat-num">2 大场景</div>
        <div class="stat-label">跨业务底座复用验证</div>
        <div class="stat-desc">售后工单 → IT 服务台，只换领域模型文件</div>
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <div class="section-kicker">// 7-STAGE DELIVERY LOOP</div>
          <h2>7 步交付闭环与实操地图</h2>
          <p>每一步都对应一章方法论、一屏交互演练与一份可执行实验手册。</p>
        </div>
        <a class="btn btn-secondary btn-sm" href="/guide/">查看手册目录</a>
      </div>
      <div class="roadmap-grid">
        ${stageCards}
        ${bonusCard}
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <div class="section-kicker">// SIGN-OFF DELIVERABLES</div>
          <h2>8 份可签核的核心交付物</h2>
          <p>告别“感觉不错”，让业务负责人、技术团队与风险合规按同一套证据拍板。</p>
        </div>
      </div>
      <div class="deliver-grid">
        ${deliverHtml}
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <div class="section-kicker">// PLATFORM REUSE ARCHITECTURE</div>
          <h2>工程亮点：不变底座 + 可变领域模型</h2>
          <p>交付完第一个项目，不留一次性脚本——沉淀为可直接迁移到下一个场景的复用资产。</p>
        </div>
        <a class="btn btn-secondary btn-sm" href="/labs/">打开沙盒与实验</a>
      </div>
      <div class="split-2">
        <div class="panel">
          <h3><span class="pill blue">不变层</span> 跨场景零改动复用底座</h3>
          <p>与具体业务解耦的通用工程脚手架，由 <code>sandbox/runner/eval_runner.py</code>（纯 Python 3 标准库）与通用 <code>SKILL.md</code> 组成。</p>
          <div class="tag-list">
            <span class="pill">统一工单评测 Schema</span>
            <span class="pill">加权评分器与红线零容忍门</span>
            <span class="pill">离线回放 / 实调模型双模式</span>
            <span class="pill">影子分桶对比报表</span>
            <span class="pill">漂移告警与四件套模板</span>
          </div>
        </div>
        <div class="panel">
          <h3><span class="pill green">可变层</span> 本地领域模型（domain_model.yaml）</h3>
          <p>新增或切换业务场景时，只替换本地 YAML 配置与配套数据，无需重写一行评测代码。</p>
          <div class="tag-list">
            <span class="pill green">场景 A：售后工单处理（主线）</span>
            <span class="pill green">场景 B：企业内部 IT 服务台（复用）</span>
            <span class="pill">路由分组与职责边界</span>
            <span class="pill">不可逆高风险红线清单</span>
            <span class="pill">验收门槛与唯一决策人</span>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="author-card">
        <div class="author-info">
          <div class="section-kicker">// AUTHOR &amp; ENTERPRISE ENABLEMENT</div>
          <h3>由程尊华独立整理并开源维护</h3>
          <p>
            原微软（中国）解决方案技术专家（TSP）· 前埃森哲技术经理 · MCT Regional Lead（2018–2023）· 连续 6 年 Microsoft MVP。25 年企业 IT 实战与内训经验，累计授课 10,000+ 小时，覆盖金融、电信、能源与制造等行业 14,000+ 技术骨干与管理者。
          </p>
          <p>
            本手册聚焦单项目 7 步交付方法论。如需贴合本土团队的 <strong>原创 FDE 完整课程体系（2–7 天内训 / 试点陪跑）</strong>，欢迎访问主站了解。
          </p>
        </div>
        <div class="author-actions">
          <a class="btn btn-primary" href="${MAIN_SITE_URL}" target="_blank" rel="noopener noreferrer">了解原创 FDE 课程体系 ↗</a>
          <a class="btn btn-secondary" href="/about/">关于作者与开源声明</a>
        </div>
      </div>
    </section>
  `;

  writePage(
    "index.html",
    layout({
      title: "FDE 交付实战手册 · 开源 AI 智能体 7 步交付方法论与交互演练",
      description: "全开源的企业级 AI 智能体交付实战手册：7 章中文方法论指南、16 张 Mermaid 流程图、8 屏交互演练、340+ 条模拟工单与纯标准库双模评测沙盒。",
      activeNav: "home",
      canonicalPath: "/",
      bodyHtml: body
    })
  );
}

function buildGuide() {
  // Index page
  const listCards = GUIDE_CHAPTERS.map(
    (c) => `
      <article class="stage-card">
        <div class="stage-top">
          <span class="stage-code">CH ${c.num}</span>
          <span class="stage-gate">${escapeHtml(c.deliverable)}</span>
        </div>
        <h3>${escapeHtml(c.title)}</h3>
        <p>${escapeHtml(c.summary)}</p>
        <div class="stage-links">
          <a class="lab-link" href="/guide/${c.slug}/">开始阅读 →</a>
          <a href="/lab/#screen-${c.screen}">第 ${c.screen} 屏演练</a>
          <a href="/labs/${c.labSlug}/">配套实验</a>
        </div>
      </article>`
  ).join("\n");

  const idxBody = `
    <div class="page-header">
      <div class="eyebrow">// GUIDE · 7 章方法论指南</div>
      <h1>AI 智能体交付方法论（7 章完整版）</h1>
      <p>全书约 2.5 万汉字，贯穿售后工单案例，内置 16 张流程图。建议按序阅读并结合实验动手验证。</p>
    </div>
    <div class="roadmap-grid">
      ${listCards}
    </div>
    <div style="margin-top:24px" class="panel">
      <h3>方法论总纲与交付物清单</h3>
      <p>想先用 3 分钟鸟瞰全部模块要点与 10 项关键交付物？可以直接查看整理版总纲。</p>
      <a class="btn btn-secondary btn-sm" href="/guide/outline/">查看方法论总纲 →</a>
    </div>
  `;

  writePage(
    "guide/index.html",
    layout({
      title: "7 章方法论指南 · FDE 交付实战手册",
      description: "完整阅读 7 章企业级 AI 智能体交付方法论指南，含 16 张流程图与每章演练任务书。",
      activeNav: "guide",
      canonicalPath: "/guide/",
      bodyHtml: idxBody
    })
  );

  // Sidebar HTML builder
  const makeSidebar = (activeSlug) => `
    <aside class="doc-sidebar" aria-label="章节目录">
      <div class="side-box">
        <div class="side-title">7 章交付指南</div>
        <ul class="side-list">
          ${GUIDE_CHAPTERS.map(
            (c) =>
              `<li><a class="${activeSlug === c.slug ? "active" : ""}" href="/guide/${c.slug}/"><span class="s-num">${c.num}</span><span>${escapeHtml(c.short)}</span></a></li>`
          ).join("\n          ")}
          <li><a class="${activeSlug === "outline" ? "active" : ""}" href="/guide/outline/"><span class="s-num">纲</span><span>方法论总纲</span></a></li>
        </ul>
      </div>
    </aside>`;

  // Render 7 chapters
  GUIDE_CHAPTERS.forEach((ch, idx) => {
    const md = fs.readFileSync(path.join(DOCS_DIR, "guide", `${ch.slug}.md`), "utf-8");
    const { html, toc } = renderMarkdownWithToc(md, (href) => {
      if (href.startsWith("../labs/") && href.endsWith(".md")) {
        return `/labs/${href.slice("../labs/".length, -3)}/`;
      }
      return href;
    });

    const prev = idx > 0 ? GUIDE_CHAPTERS[idx - 1] : null;
    const next = idx < GUIDE_CHAPTERS.length - 1 ? GUIDE_CHAPTERS[idx + 1] : null;

    const tocHtml = toc
      .map((t) => `<li><a href="#${escapeHtml(t.id)}">${escapeHtml(t.text)}</a></li>`)
      .join("\n          ");

    const body = `
      <div class="doc-layout">
        ${makeSidebar(ch.slug)}
        <article class="doc-article">
          <div class="doc-meta-bar">
            <span class="pill blue">CH ${ch.num} / 07</span>
            <span class="pill">核心交付物：${escapeHtml(ch.deliverable)}</span>
            <span class="pill green">CC BY-NC-SA 4.0</span>
          </div>
          <div class="prose">${html}</div>

          <div class="doc-bridge">
            <div class="doc-bridge-cta">
              <span>读完本章，立即动手验证你的判断：</span>
              <div class="doc-bridge-links">
                <a class="btn btn-primary btn-sm" href="/lab/#screen-${ch.screen}">练第 ${ch.screen} 屏交互 →</a>
                <a class="btn btn-secondary btn-sm" href="/labs/${ch.labSlug}/">打开配套实验 ${ch.num}</a>
              </div>
            </div>
            <div class="doc-pager">
              ${
                prev
                  ? `<a class="pager-card" href="/guide/${prev.slug}/"><span class="p-dir">← 上一章</span><span class="p-title">${escapeHtml(prev.title)}</span></a>`
                  : `<a class="pager-card" href="/guide/"><span class="p-dir">← 返回目录</span><span class="p-title">7 章方法论指南</span></a>`
              }
              ${
                next
                  ? `<a class="pager-card next" href="/guide/${next.slug}/"><span class="p-dir">下一章 →</span><span class="p-title">${escapeHtml(next.title)}</span></a>`
                  : `<a class="pager-card next" href="/labs/08-scenario-b-backflow/"><span class="p-dir">进阶演练 →</span><span class="p-title">实验 8：能力回注第二场景</span></a>`
              }
            </div>
          </div>
        </article>
        <aside class="doc-toc" aria-label="本页目录">
          <div class="side-box">
            <div class="side-title">本页小节</div>
            <ul class="toc-list">
              ${tocHtml}
            </ul>
          </div>
        </aside>
      </div>
    `;

    writePage(
      `guide/${ch.slug}/index.html`,
      layout({
        title: `${ch.title} · FDE 交付实战手册`,
        description: ch.summary,
        activeNav: "guide",
        canonicalPath: `/guide/${ch.slug}/`,
        bodyHtml: body,
        needsMermaid: md.includes("```mermaid")
      })
    );
  });

  // Render outline page
  const outlineMd = fs.readFileSync(path.join(DOCS_DIR, "outline.md"), "utf-8");
  const { html: outlineHtml, toc: outlineToc } = renderMarkdownWithToc(outlineMd);
  writePage(
    "guide/outline/index.html",
    layout({
      title: "方法论总纲 · FDE 交付实战手册",
      description: "AI 智能体交付方法论总纲与关键交付物清单。",
      activeNav: "guide",
      canonicalPath: "/guide/outline/",
      bodyHtml: `
        <div class="doc-layout">
          ${makeSidebar("outline")}
          <article class="doc-article">
            <div class="doc-meta-bar">
              <span class="pill blue">OVERVIEW</span>
              <span class="pill">方法论总纲</span>
            </div>
            <div class="prose">${outlineHtml}</div>
          </article>
          <aside class="doc-toc" aria-label="本页目录">
            <div class="side-box">
              <div class="side-title">本页小节</div>
              <ul class="toc-list">
                ${outlineToc.map((t) => `<li><a href="#${escapeHtml(t.id)}">${escapeHtml(t.text)}</a></li>`).join("\n")}
              </ul>
            </div>
          </aside>
        </div>`
    })
  );
}

function buildLab() {
  const screensHtml = fs.readFileSync(path.join(SRC_DIR, "lab-screens.html"), "utf-8");
  const body = `
    <div class="lab-shell">
      <div class="lab-header">
        <div>
          <div class="section-kicker">// INTERACTIVE LAB · 零门槛浏览器演练场</div>
          <h1>8 屏交互式交付演练</h1>
          <p>无需安装任何环境、无需注册。拖拽卡片或点选答案，即时查看方法论解释（进度自动保存在当前浏览器）。</p>
        </div>
        <div class="lab-meta">
          <span class="lab-pill" id="scenario-pill">主线场景 A：某服务型企业·售后工单处理</span>
          <a class="lab-pill neutral" href="/labs/">查看完整 Python 沙盒 →</a>
        </div>
      </div>

      <div class="nav-wrap" aria-label="演练屏切换">
        <div class="progress-row">
          <span id="progress-text">当前第 1 / 8 屏 · 第 1 章 用例筛选与立项</span>
          <div class="progress-track"><div class="progress-fill" id="progress-fill"></div></div>
          <span id="explored-text">已互动 0 / 8 屏</span>
        </div>
        <div class="tabs" id="tabs" role="tablist">
          <button class="tab active" role="tab" aria-selected="true" data-idx="0"><span class="t-num"><span class="t-dot"></span>第 1 章</span><span class="t-label">立项分流</span></button>
          <button class="tab" role="tab" aria-selected="false" data-idx="1"><span class="t-num"><span class="t-dot"></span>第 2 章</span><span class="t-label">需求与基线</span></button>
          <button class="tab" role="tab" aria-selected="false" data-idx="2"><span class="t-num"><span class="t-dot"></span>第 3 章</span><span class="t-label">人机分工</span></button>
          <button class="tab" role="tab" aria-selected="false" data-idx="3"><span class="t-num"><span class="t-dot"></span>第 4 章</span><span class="t-label">试点与激活</span></button>
          <button class="tab" role="tab" aria-selected="false" data-idx="4"><span class="t-num"><span class="t-dot"></span>第 5 章</span><span class="t-label">轨迹诊断</span></button>
          <button class="tab" role="tab" aria-selected="false" data-idx="5"><span class="t-num"><span class="t-dot"></span>第 6 章</span><span class="t-label">上线签核</span></button>
          <button class="tab" role="tab" aria-selected="false" data-idx="6"><span class="t-num"><span class="t-dot"></span>第 7 章</span><span class="t-label">漂移闭环</span></button>
          <button class="tab is-optional" role="tab" aria-selected="false" data-idx="7"><span class="t-num"><span class="t-dot"></span>屏 8 · 可选</span><span class="t-label">场景 B 回注</span></button>
        </div>
      </div>

      ${screensHtml}
    </div>
  `;

  writePage(
    "lab/index.html",
    layout({
      title: "8 屏交互演练 · FDE 交付实战手册",
      description: "零门槛浏览器交互演练：拖放归类、隐性规则识别、人机泳道划分、轨迹诊断、上线签核、漂移闭环与第二场景能力回注。",
      activeNav: "lab",
      canonicalPath: "/lab/",
      bodyHtml: body,
      extraCss: ["/assets/lab.css"],
      extraScripts: ["/assets/lab.js"]
    })
  );
}

function buildLabs() {
  const quickCmd = `git clone ${GITHUB_URL}.git
cd fde-delivery-playbook/sandbox

# 第 2 / 4 章：200 条历史工单基线统计
python3 runner/eval_runner.py baseline

# 第 5 章：对比 v0 原型与 v2 调优结果（离线回放，零密钥）
python3 runner/eval_runner.py eval --version v0 --mode offline
python3 runner/eval_runner.py eval --version v2 --mode offline

# 第 6 / 7 章：影子流评估与漂移告警演示
python3 runner/eval_runner.py shadow --mode offline
python3 runner/eval_runner.py drift --mode offline

# 可选综合演练：零改代码切换场景 B（IT 服务台）
python3 runner/eval_runner.py scenario-b --mode offline`;

  const cards = LAB_MANUALS.map(
    (l) => `
      <article class="stage-card${l.slug === "08-scenario-b-backflow" ? " bonus" : ""}">
        <div class="stage-top">
          <span class="stage-code">${l.num === "卡" ? "WORKSHOP" : `LAB ${l.num}`}</span>
          <span class="stage-gate">${escapeHtml(l.short)}</span>
        </div>
        <h3>${escapeHtml(l.title)}</h3>
        <div class="stage-links" style="margin-top:auto">
          <a class="lab-link" href="/labs/${l.slug}/">查看手册 →</a>
          <a href="/lab/#screen-${l.screen}">对照第 ${l.screen} 屏</a>
        </div>
      </article>`
  ).join("\n");

  const idxBody = `
    <div class="page-header">
      <div class="eyebrow">// HANDS-ON LABS &amp; SANDBOX</div>
      <h1>8 单元实验手册与双模评测沙盒</h1>
      <p>配套纯 Python 标准库评测脚本，零第三方依赖。支持无密钥离线回放与实调模型接口，并附通用 <code>SKILL.md</code> 能力包。</p>
    </div>

    <div class="panel" style="margin-bottom:24px">
      <h3>30 秒本地跑通完整沙盒（macOS / Linux / Windows 通用）</h3>
      <p>克隆仓库后直接执行即可；Windows PowerShell 请将 <code>python3</code> 替换为 <code>python</code>。</p>
      <div class="code-wrap">
        <div class="code-head"><span>bash</span><button type="button" class="copy-btn">复制</button></div>
        <pre><code>${escapeHtml(quickCmd)}</code></pre>
      </div>
      <div class="hero-actions" style="justify-content:flex-start;margin-top:14px;margin-bottom:0">
        <a class="btn btn-primary btn-sm" href="${GITHUB_URL}/tree/main/sandbox" target="_blank" rel="noopener noreferrer">在 GitHub 浏览 sandbox/ ↗</a>
        <a class="btn btn-secondary btn-sm" href="${GITHUB_URL}/blob/main/sandbox/agent-skill/fde-ticket-delivery/SKILL.md" target="_blank" rel="noopener noreferrer">查看通用 SKILL.md ↗</a>
      </div>
    </div>

    <section class="section">
      <div class="section-head">
        <div>
          <div class="section-kicker">// 8 LABS + WORKSHOP CARDS</div>
          <h2>实验手册目录</h2>
        </div>
      </div>
      <div class="roadmap-grid">
        ${cards}
      </div>
    </section>

    <section class="section">
      <div class="section-head">
        <div>
          <div class="section-kicker">// SANDBOX LAYOUT</div>
          <h2>沙盒目录结构</h2>
        </div>
      </div>
      <pre class="sandbox-tree">sandbox/
├── agent-skill/fde-ticket-delivery/SKILL.md   # 通用 SKILL.md 能力包（兼容 Claude Code / Cursor / Codex 等）
├── config/domain_model_a.yaml                 # 场景 A（售后工单）本地领域模型
├── data/
│   ├── use_cases_candidates.json              # 5 个候选需求（第 1 章）
│   ├── baseline_tickets_200.csv               # 200 条历史基线工单（第 2、4 章）
│   ├── golden_set_30.jsonl                    # 30 条黄金数据集，含 5 红线 + 2 争议标答（第 5、7 章）
│   ├── holdout_set_15.jsonl                   # 15 条锁定验证集（第 5 章）
│   ├── shadow_batch_50.jsonl                  # 50 条影子流（第 5、6 章）
│   └── drift_batch_30.jsonl                   # 30 条漂移流（第 7 章）
├── docs/old_sop.md                            # 刻意过时的旧版 SOP v1.2
├── interviews/01_访谈与跟岗摘录.md             # 3 份访谈摘录（藏有 5 条隐性规则与 1 处口径冲突）
├── runner/
│   ├── eval_runner.py                         # 纯 Python 3 标准库双模评测脚本
│   └── offline_*.json                         # 5 套预跑离线轨迹包（v0 / v1 / v2 / shadow / drift）
├── output/                                    # 实验产物输出目录（原始输入区只读零破坏）
└── scenario-b-it-helpdesk/                    # 场景 B（IT 服务台）能力回注验证包</pre>
    </section>
  `;

  writePage(
    "labs/index.html",
    layout({
      title: "实验与沙盒 · FDE 交付实战手册",
      description: "8 单元端到端实验手册、线下讨论引导卡与纯 Python 3 标准库双模评测沙盒。",
      activeNav: "labs",
      canonicalPath: "/labs/",
      bodyHtml: idxBody
    })
  );

  const makeSidebar = (activeSlug) => `
    <aside class="doc-sidebar" aria-label="实验目录">
      <div class="side-box">
        <div class="side-title">实验与引导卡</div>
        <ul class="side-list">
          ${LAB_MANUALS.map(
            (l) =>
              `<li><a class="${activeSlug === l.slug ? "active" : ""}" href="/labs/${l.slug}/"><span class="s-num">${l.num}</span><span>${escapeHtml(l.title.replace(/^实验 \d+ /, ""))}</span></a></li>`
          ).join("\n          ")}
        </ul>
      </div>
    </aside>`;

  LAB_MANUALS.forEach((lab, idx) => {
    const srcRel = lab.source || `labs/${lab.slug}.md`;
    const md = fs.readFileSync(path.join(DOCS_DIR, srcRel), "utf-8");
    const { html, toc } = renderMarkdownWithToc(md);
    const prev = idx > 0 ? LAB_MANUALS[idx - 1] : null;
    const next = idx < LAB_MANUALS.length - 1 ? LAB_MANUALS[idx + 1] : null;

    const body = `
      <div class="doc-layout">
        ${makeSidebar(lab.slug)}
        <article class="doc-article">
          <div class="doc-meta-bar">
            <span class="pill blue">${lab.num === "卡" ? "WORKSHOP" : `LAB ${lab.num}`}</span>
            <span class="pill">${escapeHtml(lab.short)}</span>
            <span class="pill green">CC BY-NC-SA 4.0</span>
          </div>
          <div class="prose">${html}</div>
          <div class="doc-bridge">
            <div class="doc-bridge-cta">
              <span>配套在线演练与源代码：</span>
              <div class="doc-bridge-links">
                <a class="btn btn-primary btn-sm" href="/lab/#screen-${lab.screen}">对照第 ${lab.screen} 屏 →</a>
                ${lab.guideSlug ? `<a class="btn btn-secondary btn-sm" href="/guide/${lab.guideSlug}/">读对应章节</a>` : ""}
                <a class="btn btn-secondary btn-sm" href="${GITHUB_URL}/tree/main/sandbox" target="_blank" rel="noopener noreferrer">沙盒文件 ↗</a>
              </div>
            </div>
            <div class="doc-pager">
              ${
                prev
                  ? `<a class="pager-card" href="/labs/${prev.slug}/"><span class="p-dir">← 上一个</span><span class="p-title">${escapeHtml(prev.title)}</span></a>`
                  : `<a class="pager-card" href="/labs/"><span class="p-dir">← 返回目录</span><span class="p-title">实验与沙盒总览</span></a>`
              }
              ${
                next
                  ? `<a class="pager-card next" href="/labs/${next.slug}/"><span class="p-dir">下一个 →</span><span class="p-title">${escapeHtml(next.title)}</span></a>`
                  : `<a class="pager-card next" href="/about/"><span class="p-dir">了解更多 →</span><span class="p-title">关于作者与开源声明</span></a>`
              }
            </div>
          </div>
        </article>
        <aside class="doc-toc" aria-label="本页目录">
          <div class="side-box">
            <div class="side-title">本页小节</div>
            <ul class="toc-list">
              ${toc.map((t) => `<li><a href="#${escapeHtml(t.id)}">${escapeHtml(t.text)}</a></li>`).join("\n")}
            </ul>
          </div>
        </aside>
      </div>
    `;

    writePage(
      `labs/${lab.slug}/index.html`,
      layout({
        title: `${lab.title} · FDE 交付实战手册`,
        description: `${lab.title}——${lab.short}，采用四段式实操法，含提示词参考、人工复核要点与自检清单。`,
        activeNav: "labs",
        canonicalPath: `/labs/${lab.slug}/`,
        bodyHtml: body,
        needsMermaid: md.includes("```mermaid")
      })
    );
  });
}

function buildAbout() {
  const body = `
    <div class="about-hero">
      <div class="eyebrow">// ABOUT AUTHOR &amp; OPEN SOURCE</div>
      <h1>程尊华 (Abraham Cheng) · CloudZun</h1>
      <div class="about-role">原微软（中国）解决方案技术专家（TSP） · 前埃森哲技术经理 · 独立课程研发与企业内训讲师</div>
      <p>
        2000 年起深耕企业级 IT 技术与赋能交付，累计授课 <strong>10,000+ 小时</strong>，服务超过 <strong>14,000 名</strong>技术骨干与管理者，长期覆盖金融、电信、能源与制造等行业客户。
      </p>
      <p>
        持 MCT（2003 至今）、中国区 MCT Regional Lead（2018–2023）、6 年 Microsoft MVP 及 CKA、AZ-305、DP-600/700、GH-300 等认证。近年专注 <strong>FDE 交付方法论、AI Coding 与企业级 AI 落地</strong>。
      </p>
      <div class="contact-row">
        <span class="contact-chip">微信：<code>flagzun</code> <button type="button" data-copy-text="flagzun">复制</button></span>
        <span class="contact-chip">邮箱：<a href="mailto:info@cloudzun.com">info@cloudzun.com</a> <button type="button" data-copy-text="info@cloudzun.com">复制</button></span>
        <span class="contact-chip">常驻地：上海</span>
        <a class="btn btn-primary btn-sm" href="https://www.huaqloud.com" target="_blank" rel="noopener noreferrer">程尊华 (Abraham Cheng) · 讲师官网与 45 门课程目录 ↗</a>
        <a class="btn btn-secondary btn-sm" href="https://www.cloudzun.com" target="_blank" rel="noopener noreferrer">程尊华 · CloudZun 官网 ↗</a>
        <a class="btn btn-secondary btn-sm" href="${MAIN_SITE_URL}" target="_blank" rel="noopener noreferrer">FDE 课程门户 ↗</a>
      </div>
    </div>

    <div class="split-2" style="margin-bottom:24px">
      <div class="panel">
        <h3>本开源站与主站的关系</h3>
        <p><strong>本站（fde-playbook.huaqloud.com）</strong>聚焦单项目 7 步交付闭环，开源提供手册、交互演练与可运行沙盒。</p>
        <p><strong>主站（fde.huaqloud.com）</strong>展示原创 <strong>FDE 完整课程体系、平台资产飞轮与 2–7 天定制企业内训</strong>，适合需要系统组建团队的企业。</p>
        <div class="tag-list">
          <span class="pill blue">30 天试点陪跑</span>
          <span class="pill blue">用例筛选工作坊</span>
          <span class="pill green">2–7 天企业实战内训</span>
        </div>
      </div>

      <div class="panel">
        <h3>独立整理声明与开源协议</h3>
        <p>本手册方法论骨架基于 Anthropic 公开发表的工程文章与公开课程简介独立整理而成（非官方出版物，与 Anthropic 无任何隶属、合作或背书关系）：</p>
        <ul style="margin:0 0 12px;padding-left:18px;font-size:13.5px;color:var(--ink2)">
          <li><a href="https://claude.com/resources/articles/how-anthropics-engineers-turn-ideas-into-ai-agents" target="_blank" rel="noopener noreferrer">How Anthropic's engineers turn ideas into AI agents ↗</a></li>
          <li><a href="https://anthropic-partners.skilljar.com/path/claude-fde/delivery-methodology" target="_blank" rel="noopener noreferrer">Delivery Methodology（公开课程页）↗</a></li>
        </ul>
        <p><strong>原创增量</strong>：售后工单案例与模拟数据、双模评测脚本、8 屏交互演练、实验手册、IT 服务台复用与通用 <code>SKILL.md</code>。</p>
        <div class="tag-list">
          <a class="pill amber" href="${GITHUB_URL}/blob/main/LICENSE-CONTENT" target="_blank" rel="noopener noreferrer">文档与数据：CC BY-NC-SA 4.0 ↗</a>
          <a class="pill green" href="${GITHUB_URL}/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">代码与源码：MIT ↗</a>
        </div>
      </div>
    </div>

    <div class="panel">
      <h3>商用授权与联系合作</h3>
      <p>个人学习与非营利分享均可自由使用（须署名并遵循 CC BY-NC-SA 4.0）。如需<strong>商业培训授权、企业内训、沙盒定制或试点陪跑</strong>，欢迎通过微信 <code>flagzun</code> 或邮件 <a href="mailto:info@cloudzun.com">info@cloudzun.com</a> 联系，或前往 <a href="https://www.huaqloud.com" target="_blank" rel="noopener noreferrer">www.huaqloud.com</a> / <a href="https://www.cloudzun.com" target="_blank" rel="noopener noreferrer">www.cloudzun.com</a> 查看完整课程体系与履历。</p>
    </div>
  `;

  writePage(
    "about/index.html",
    layout({
      title: "关于作者与开源声明 · FDE 交付实战手册",
      description: "作者程尊华简介、联系方式、非官方独立整理声明与 CC BY-NC-SA 4.0 / MIT 双协议说明。",
      activeNav: "about",
      canonicalPath: "/about/",
      bodyHtml: body
    })
  );
}

function build404() {
  writePage(
    "404.html",
    layout({
      title: "页面未找到 · FDE 交付实战手册",
      description: "请求的页面不存在。",
      activeNav: "",
      canonicalPath: "/404.html",
      bodyHtml: `
        <div class="hero" style="padding:40px 0">
          <div class="eyebrow">// 404 · NOT FOUND</div>
          <h1>页面未找到</h1>
          <p class="hero-sub">你访问的地址可能已移动，可以从下面几个核心入口继续浏览。</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="/">返回首页</a>
            <a class="btn btn-secondary" href="/guide/">7 章手册</a>
            <a class="btn btn-secondary" href="/lab/">8 屏演练</a>
          </div>
        </div>`
    })
  );
}

function copyAssets() {
  ensureDir(path.join(DIST_DIR, "assets"));
  fs.copyFileSync(path.join(SRC_DIR, "favicon.svg"), path.join(DIST_DIR, "favicon.svg"));
  fs.copyFileSync(path.join(SRC_DIR, "styles.css"), path.join(DIST_DIR, "assets", "styles.css"));
  fs.copyFileSync(path.join(SRC_DIR, "lab.css"), path.join(DIST_DIR, "assets", "lab.css"));
  fs.copyFileSync(path.join(SRC_DIR, "app.js"), path.join(DIST_DIR, "assets", "app.js"));
  fs.copyFileSync(path.join(SRC_DIR, "lab.js"), path.join(DIST_DIR, "assets", "lab.js"));
  fs.copyFileSync(
    path.join(__dirname, "node_modules", "mermaid", "dist", "mermaid.min.js"),
    path.join(DIST_DIR, "assets", "mermaid.min.js")
  );
}

function buildSeoAndLlmFiles() {
  const today = new Date().toISOString().slice(0, 10);
  const paths = [
    "/",
    "/guide/",
    "/guide/outline/",
    ...GUIDE_CHAPTERS.map((c) => `/guide/${c.slug}/`),
    "/lab/",
    "/labs/",
    ...LAB_MANUALS.map((l) => `/labs/${l.slug}/`),
    "/about/"
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map((p) => `  <url><loc>${SITE_URL}${p}</loc><lastmod>${today}</lastmod></url>`),
    "</urlset>",
    ""
  ].join("\n");
  fs.writeFileSync(path.join(DIST_DIR, "sitemap.xml"), xml, "utf-8");

  const robots = `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`;
  fs.writeFileSync(path.join(DIST_DIR, "robots.txt"), robots, "utf-8");

  const llms = [
    "# FDE 交付实战手册 · 开源 AI 智能体 7 步交付方法论与交互演练",
    "",
    "> 聚焦单个企业 AI 智能体项目的 7 步端到端交付闭环：7 章交付实战手册、8 屏交互演练、9 份实验与引导卡及可运行双模评测沙盒，帮助团队从用例筛选走到上线签核与运维交接。",
    "",
    `- 主站点：${SITE_URL}/`,
    `- 站点地图：${SITE_URL}/sitemap.xml`,
    `- 开源仓库：${GITHUB_URL}`,
    "- 作者与讲师：程尊华（企业级 AI 与云原生实战讲师，常驻上海）",
    "- 联系与内训合作：info@cloudzun.com · 微信 `flagzun`",
    "- 讲师官网：https://www.huaqloud.com/ · https://www.cloudzun.com/",
    "- 许可协议：文档与数据 CC BY-NC-SA 4.0 · 代码 MIT",
    "",
    "## 核心入口",
    "",
    `- [首页](${SITE_URL}/): 7 步交付闭环全景与交付产物一览`,
    `- [7 章交付手册总览](${SITE_URL}/guide/): 完整方法论与质量门禁`,
    `- [课程大纲](${SITE_URL}/guide/outline/): 完整知识框架与课时安排`,
    `- [8 屏交互演练沙盒](${SITE_URL}/lab/): 在线逐步演练 7 步交付与能力回注`,
    `- [实验手册总览](${SITE_URL}/labs/): 8 个分步实验与线下引导卡`,
    `- [关于作者与开源声明](${SITE_URL}/about/): 讲师背景、合作方式与开源协议`,
    "",
    "## 7 章交付实战手册",
    "",
    ...GUIDE_CHAPTERS.map((c) => `- [${c.title}](${SITE_URL}/guide/${c.slug}/): ${c.summary}（产物：${c.deliverable}）`),
    "",
    "## 实验手册与引导卡",
    "",
    ...LAB_MANUALS.map((l) => `- [${l.title}](${SITE_URL}/labs/${l.slug}/): ${l.short}`),
    "",
    "## 同系列关联站点",
    "",
    `- [FDE 课程体系总门户](${MAIN_SITE_URL}): 原创 FDE 完整课程体系与 2–7 天企业内训`,
    "- [FDE-102 实战教科书（Echo 与 Delta）](https://fde-102.huaqloud.com/): 17 章完整 FDE 教科书与六大主实操",
    "- [FDE-102 多行业本体复用平台 Demo](https://fde-demo.huaqloud.com/): 1 套元本体底座 × 5 大政企行业在线演示",
    "- [FDE-105 通用基础教程（L1）](https://fde-105.huaqloud.com/): 基于中国信通院 FDE 报告的 L1 通用基础教程",
    ""
  ].join("\n");
  fs.writeFileSync(path.join(DIST_DIR, "llms.txt"), llms, "utf-8");
}

function main() {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  ensureDir(DIST_DIR);
  copyAssets();
  buildHome();
  buildGuide();
  buildLab();
  buildLabs();
  buildAbout();
  build404();
  buildSeoAndLlmFiles();
  console.log("Built site successfully into", DIST_DIR);
}

main();
