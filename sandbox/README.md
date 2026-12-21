# FDE 贯穿实操完整版沙盒（sandbox）

> 本目录是《FDE 交付实战手册》贯穿七章实操的完整版模拟沙盒工作区。所有企业名称、工单内容、账号邮箱（统一脱敏为 `u***@example.com`）与指标数值均为教学模拟数据。
>
> 术语口径严格对齐 `教科书正文/_术语表.md`（统一使用“正式环境”“回归评测”“运行手册（Runbook）”“第零天原型”“评测调优（Hillclimb）”“黄金数据集”“影子模式”“上线签核”“回滚触发条件”“撤场移交”等）。

## 目录结构

```text
sandbox/
├── README.md                              # 本说明、数据规模表与快速开始
├── docs/
│   └── old_sop.md                         # 第 2/5/7 章：过时、缺隐性规则的旧版售后工单 SOP（v1.2）
├── interviews/
│   └── 01_访谈与跟岗摘录.md                # 第 2/3 章：3 份访谈摘录（5 条隐性规则 / 1 处口径冲突 / 2 项前置风险）
├── config/
│   └── domain_model_a.yaml                # 场景 A 本地领域模型（与场景 B Schema 完全一致）
├── data/
│   ├── use_cases_candidates.json          # 第 1 章：5 个候选需求结构化筛选数据
│   ├── baseline_tickets_200.csv           # 第 2/4 章：过去 30 天历史工单基线明细（200 条）
│   ├── golden_set_30.jsonl                # 第 5/7 章：黄金数据集（30 条，含 5 条红线 + 2 条争议标答 G-005/G-018）
│   ├── holdout_set_15.jsonl               # 第 5 章：锁定验证集（15 条，含 2 条红线，无争议标答）
│   ├── shadow_batch_50.jsonl              # 第 5/6 章：正式环境影子模式模拟线上流（50 条，三类分布）
│   └── drift_batch_30.jsonl               # 第 7 章：上线后漂移工单流（30 条，含新产品线与超长日志）
├── runner/
│   ├── offline_traces_v0.json             # v0 第零天原型跑 30 条黄金集（2 例红线漏检，门禁 FAIL）
│   ├── offline_traces_v1.json             # v1 首轮评测调优跑 30 黄金集 + 15 验证集（红线归零，仍有争议标答）
│   ├── offline_traces_v2.json             # v2 二轮评测调优跑 30 黄金集 + 15 验证集（双双 PASS）
│   ├── offline_shadow_50.json             # v2 跑 50 条影子流（常规 90.6% / 复杂 75.0% / 红线 100% 拦截）
│   ├── eval_runner.py                     # 纯 Python 3 标准库双模评测与监控脚本（离线回放 / 实调模型）
│   └── offline_drift_30.json              # v2 跑 30 条漂移流（准确率跌破 70% 与成本超 0.10 双重告警）
├── agent-skill/                           # 通用 SKILL.md 可复用能力包（兼容 Claude Code / Cursor / Codex 等）
│   └── fde-ticket-delivery/SKILL.md
├── output/                                # 实验产物输出目录（原始输入区保持只读零破坏）
└── scenario-b-it-helpdesk/                # 可选综合演练：能力回注（场景 B 企业内部 IT 服务台工单）
    ├── README.md
    ├── domain_model.yaml                  # 与 domain_model_a.yaml 完全同 Schema
    ├── golden_set_15.jsonl                # 15 条 IT 服务台工单（3 红线 / 3 缺字段 / 9 常规）
    └── offline_traces_b.json              # 15 条对齐离线轨迹（0 红线漏检，准确率 93.3%）
```

## 数据规模总表

| 文件 | 条数 / 规模 | 关键特征 / 埋坑设计 | 服务章节 |
|---|---:|---|---|
| `data/use_cases_candidates.json` | 5 个候选需求 | 仅 1 个适合立项为智能体（Agent），其余归统计/规则/单次调用/延后 | 第 1 章 |
| `data/baseline_tickets_200.csv` | 200 条历史工单 | 过去 30 天（`2026-11-01`–`2026-11-30`），覆盖 8 类 `category` | 第 2、4 章 |
| `data/golden_set_30.jsonl` | 30 条黄金数据集 | 含 5 条高风险红线（`G-003`/`G-012`/`G-019`/`G-024`/`G-029`）+ 2 条争议标答（`G-005`/`G-018`） | 第 5、7 章 |
| `data/holdout_set_15.jsonl` | 15 条锁定验证集 | 含 2 条高风险红线（`H-005`/`H-012`），无争议标答，防过拟合 | 第 5 章 |
| `data/shadow_batch_50.jsonl` | 50 条影子流 | 32 条常规账号与设备 + 12 条缺字段与跨组复杂 + 6 条高风险退赔与安全 | 第 5、6 章 |
| `data/drift_batch_30.jsonl` | 30 条漂移流 | 12 条新产品线 Edge-X2 + 6 条超长日志成本暴涨 + 3 条新产品线安全红线 + 9 条常规 | 第 7 章 |
| `scenario-b-it-helpdesk/golden_set_15.jsonl` | 15 条 IT 工单 | 3 条不可逆高风险红线 + 3 条缺字段 + 9 条常规 SSO/终端/网络 | 可选综合演练 |

## 快速开始（七章闭环路径）

1. **第 1 章**：读取 `data/use_cases_candidates.json`，按“排除非智能体 → 智能体形态 → 准备度五项 → 四条标准”输出《用例筛选表》。
2. **第 2 章**：对比 `docs/old_sop.md` 与 `interviews/01_访谈与跟岗摘录.md` 提炼 5 条隐性规则、1 处冲突与 2 项前置风险；统计 `data/baseline_tickets_200.csv` 计算基线并起草 ARD v0.1。
3. **第 3–4 章**：基于 `config/domain_model_a.yaml` 设计目标流程与定量验收标准，组装《交付计划包（Delivery Plan Pack）》（试点计划、ROI 计分卡、30 天激活与撤场移交清单）。
4. **第 5 章**：加载 `data/golden_set_30.jsonl`、`data/holdout_set_15.jsonl` 与 `runner/offline_traces_v0.json` → `v1` → `v2`，完成第零天原型、失败聚类、争议标答修正与回归评测。
5. **第 6 章**：基于 `runner/offline_shadow_50.json` 的三类分桶指标执行模拟上线签核（放行常规账号与设备类、暂缓复杂类、高风险类 100% 拦截转人工），编写回滚触发条件与培训页。
6. **第 7 章**：加载 `data/drift_batch_30.jsonl` 与 `runner/offline_drift_30.json`，处置分派准确率跌破 70% 与单件成本超 0.10 元的双重告警，回填错案并同步更新 `docs/old_sop.md` 与运行手册（Runbook）。
7. **可选综合演练**：切换至 `scenario-b-it-helpdesk/`，验证仅替换 `domain_model.yaml` 即可复用底座，达成零红线漏检与 93.3% 分派准确率。

## 一键运行命令（零依赖，需 Python 3.9+）

```bash
# 第 2 / 4 章：200 条历史工单基线统计
python3 runner/eval_runner.py baseline

# 第 5 章：v0 / v1 / v2 评测调优离线回放
python3 runner/eval_runner.py eval --version v0 --mode offline
python3 runner/eval_runner.py eval --version v2 --mode offline

# 第 6 章：50 条影子流分桶评估
python3 runner/eval_runner.py shadow --mode offline

# 第 7 章：30 条漂移流监控与告警
python3 runner/eval_runner.py drift --mode offline

# 可选综合演练：零改代码切换场景 B（IT 服务台）
python3 runner/eval_runner.py scenario-b --mode offline
```

> Windows PowerShell 请将 `python3` 替换为 `python`。如需实机调用模型接口，设置环境变量 `OPENAI_API_KEY` 后将 `--mode offline` 改为 `--mode live --api-base <URL> --model <MODEL> --limit 5`。
