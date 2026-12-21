# FDE 交付实战手册 · AI 智能体从立项到运维的 7 步闭环

> 一套**全开源、零门槛、可运行**的企业级 AI 智能体（Agent）单项目交付实战手册——包含 **7 章中文方法论指南**、**8 屏浏览器交互演练**、**340+ 条埋坑模拟工单与纯标准库双模评测沙盒**、**8 单元端到端实验手册**以及**可复用的通用 `SKILL.md` 能力包**。

- **在线阅读与交互演练**：[https://fde-playbook.huaqloud.com](https://fde-playbook.huaqloud.com)
- **作者原创课程主站（企业内训）**：[https://fde.huaqloud.com](https://fde.huaqloud.com)
- **开源协议**：文档与数据 [`CC BY-NC-SA 4.0`](./LICENSE-CONTENT) ｜ 代码与站点源码 [`MIT`](./LICENSE)

---

## 为什么做这个项目？

很多企业做了不少 AI Agent 的 Demo，却很难真正跨过**业务验收、红线合规、上线签核与长期运维**这几道关。

本手册以 Anthropic 公开发表的 FDE（Forward Deployed Engineer，前沿部署工程师）工程实践为蓝本，用**中立、去产品绑定**的语言重构为一套可直接落地的 7 章工程指南，并原创构建了一整套贯穿全书的「售后工单处理 → IT 服务台复用」双场景沙盒，帮助你和团队把 AI 智能体从演示原型做成**可衡量、可签核、可交接、可复用**的生产系统。

---

## 核心资产一览

| 模块 | 目录 / 入口 | 内容与亮点 |
|---|---|---|
| **7 章方法论指南** | [`docs/guide/`](./docs/guide/) | 约 2.5 万汉字 + **16 张语义六色 Mermaid 流程图**，覆盖：用例筛选与立项 → 需求探索与基线 → 目标流程与方案 → 试点与 30 天激活 → 交付执行与质量门 → 上线签核与分阶段推出 → 运维交接与持续改进 |
| **8 屏在线交互演练** | [在线体验 `/lab/`](https://fde-playbook.huaqloud.com/lab/) | 浏览器零门槛拖放归类、隐性规则识别、人机泳道划分、轨迹诊断、上线签核判断、漂移闭环与第二场景复用 |
| **8 单元端到端实验手册** | [`docs/labs/`](./docs/labs/) | 覆盖第 1–7 章实操与第 8 单元「能力回注第二场景（IT 服务台）」，适配任意支持 `SKILL.md` 的 AI 智能体/编程工具 |
| **双模零依赖评测沙盒** | [`sandbox/`](./sandbox/) | 200 条历史基线 + 30 条黄金集（含红线与争议标答）+ 15 条锁定验证集 + 50 条影子流 + 30 条漂移流 + 15 条 IT 服务台工单；纯 Python 3 标准库脚本 [`eval_runner.py`](./sandbox/runner/eval_runner.py) 支持离线回放与实调模型双模式 |
| **通用可复用能力包** | [`sandbox/agent-skill/`](./sandbox/agent-skill/fde-ticket-delivery/SKILL.md) | 遵循通用 `SKILL.md` 规范，兼容 Claude Code、Cursor、Codex 等主流 AI 智能体/编程工具 |
| **线下小组讨论引导卡** | [`docs/offline-cards/`](./docs/offline-cards/workshop-cards.md) | 精选第 1 章（四象限去向辩论）与第 6 章（五方角色模拟签核会）可直接打印/投影的两张研讨卡 |

---

## 30 秒快速开始（零依赖本地体验）

确保本机安装 Python 3.9+（**无需 `pip install` 任何第三方包**，macOS / Linux / Windows 通用）：

```bash
git clone https://github.com/cloudzun/fde-delivery-playbook.git
cd fde-delivery-playbook/sandbox

# 1. 第 2 / 4 章：计算 200 条历史工单基线（ROI 分母）
python3 runner/eval_runner.py baseline

# 2. 第 5 章：对比第零天原型 (v0) 与二轮调优后 (v2) 的离线轨迹评分
python3 runner/eval_runner.py eval --version v0 --mode offline
python3 runner/eval_runner.py eval --version v2 --mode offline

# 3. 第 6 章：影子模式三类工单分桶评估（签核依据）
python3 runner/eval_runner.py shadow --mode offline

# 4. 第 7 章：漂移监控与双重告警演示
python3 runner/eval_runner.py drift --mode offline

# 5. 可选综合演练：零改代码切换到场景 B（IT 服务台）验证能力回注
python3 runner/eval_runner.py scenario-b --mode offline
```

> Windows PowerShell 请将 `python3` 替换为 `python`。如需接真实大模型 API 跑实机模式，设置环境变量 `OPENAI_API_KEY` 后追加 `--mode live --api-base <URL> --model <MODEL> --limit 5` 即可。

---

## 仓库结构

```text
fde-delivery-playbook/
├── docs/
│   ├── outline.md                    # 方法论总纲与交付物清单
│   ├── guide/                        # 7 章实战手册正文（Markdown + Mermaid）
│   ├── labs/                         # 8 单元端到端实验手册
│   └── offline-cards/                # 线下小组讨论引导卡
├── sandbox/                          # 完整版双模沙盒工作区
│   ├── agent-skill/                  # 通用 SKILL.md 能力包
│   ├── config/                       # 场景 A 本地领域模型 (domain_model_a.yaml)
│   ├── data/                         # 340+ 条模拟工单与候选需求数据
│   ├── docs/ & interviews/           # 过时旧 SOP 与一线访谈摘录
│   ├── runner/                       # eval_runner.py + 5 套预跑离线轨迹
│   └── scenario-b-it-helpdesk/       # 场景 B（IT 服务台）复用验证包
├── site/                             # 静态网站源码（单源构建 ../docs/）
├── wrangler.toml                     # Cloudflare Workers Static Assets 部署配置
├── LICENSE                           # MIT（代码部分）
└── LICENSE-CONTENT                   # CC BY-NC-SA 4.0（文档与数据部分）
```

---

## 本地预览与构建网站

```bash
cd site
npm install
npm run build
# 构建产物输出到 site/dist/，可直接部署到 Cloudflare Workers Static Assets
```

---

## 独立整理声明

- 本项目的方法论骨架基于 Anthropic 公开发表的以下材料独立整理而成：
  - 文章：[How Anthropic's engineers turn ideas into AI agents](https://claude.com/resources/articles/how-anthropics-engineers-turn-ideas-into-ai-agents)
  - 公开课程页：[Delivery Methodology](https://anthropic-partners.skilljar.com/path/claude-fde/delivery-methodology)
- **原创增量**：售后工单贯穿案例与埋坑数据集、纯标准库双模评测器 `eval_runner.py`、8 屏浏览器交互演练、8 单元实验手册、IT 服务台能力回注设计、通用 `SKILL.md` 能力包及配套网站。
- **非官方声明**：本项目为独立整理的开源学习与工程实践资料，**与 Anthropic 无任何隶属、合作或官方背书关系**。

---

## 关于作者与企业内训

- **作者**：程尊华（Cheng Zunhua）｜原微软（中国）解决方案技术专家（TSP）· 前埃森哲技术经理 · 微软 MCT Regional Lead（2018–2023）· 连续 6 年 Microsoft MVP · 25 年企业 IT 实战与内训经验
- **完整课程与企业内训**：[https://fde.huaqloud.com](https://fde.huaqloud.com)
- **联系与商用授权**：微信 `flagzun` ｜ 邮箱 `fde@huaqloud.com` ｜ 常驻地：上海

---

## 开源许可

- **文档、教材、实验手册、引导卡与模拟数据集**：采用 [CC BY-NC-SA 4.0](./LICENSE-CONTENT)（署名-非商业性使用-相同方式共享，禁止未经授权的商用课程打包与转售）。
- **代码与网站源码**（`sandbox/runner/eval_runner.py`、`site/` 构建脚本与前端源码）：采用 [MIT License](./LICENSE)。
