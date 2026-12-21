# 实验 8 可选综合演练：能力回注第二场景

对应《第 3 章 目标流程与方案设计》3.3 节（共享平台复用）、《第 4 章 试点设计与 30 天激活》4.6 节（撤场移交可复用资产）与《第 7 章 运维交接与持续改进》7.6 节（种子用户（Champions）向新场景扩散）。本实验验证“底座零改动、仅替换本地领域模型”的能力回注方法：不改一行 `runner/eval_runner.py` 评分器代码，将售后工单（场景 A）沉淀的评测底座与 `agent-skill/fde-ticket-delivery/SKILL.md` 直接迁移到企业内部 IT 服务台工单（场景 B），完成冷启动与三条 IT 红线核查。无本地运行环境的读者可同步对照在线交互演练（`/lab/#screen-8` 第 8 屏，可选综合演练 · 能力回注第二场景）。

## 实验信息

| 项目 | 内容 |
|---|---|
| 对应教科书 | 第 3 章 3.3 / 第 4 章 4.6 / 第 7 章 7.6 |
| 起点 | 沙盒根目录的 `runner/eval_runner.py`、`config/domain_model_a.yaml`、`agent-skill/fde-ticket-delivery/SKILL.md`，以及 `scenario-b-it-helpdesk/` 下的 `README.md`、`domain_model.yaml`、`golden_set_15.jsonl`、`offline_traces_b.json` |
| 要准备的环境 | Windows PowerShell 5.1、Python 3.9 及以上（`eval_runner.py` 仅用标准库，无需安装第三方包）；任意支持 `SKILL.md` 的 AI 智能体工具（可选，如 Claude Code、Cursor、Codex 等，用于加载可复用能力包执行跨场景迁移检查）；无环境可对照在线交互演练（`/lab/#screen-8` 第 8 屏） |
| 你要交的东西 | 1) 场景 A vs 场景 B 结构对比表（不变层复用项 vs 可变层替换项）；2) `scenario-b` 冷启动红线核查结果与 `IT-012` 边界分析；3) 1 页精简版《场景 B 试点准入与复用说明》（交 IT 服务业务负责人签核） |
| 实跑状态与日期 | 已整轮实跑 2026-12-20 |

## 1 准备

> **跨平台提示**：本沙盒配套的 `runner/eval_runner.py` 仅依赖 Python 3.9+ 标准库（零第三方依赖），macOS / Linux（bash/zsh，使用 `python3`）与 Windows（PowerShell，使用 `python`）均可直接运行。下方命令以 Windows PowerShell 为例，其他平台将路径分隔符 `\` 改为 `/`、`$HOME` 用 `~` 即可。

若从实验 7 连续推进，`$HOME\fde-ticket-sandbox` 已就位；若新开窗口或单独做本实验，先确认资料包里的 `sandbox` 目录已复制到 `$HOME\fde-ticket-sandbox`，再执行下面变量块。本单元所有命令均在 Windows PowerShell 5.1 中执行。

```powershell
$lab = "$HOME\fde-ticket-sandbox"
Set-Location $lab
Test-Path "runner\eval_runner.py"
Test-Path "agent-skill\fde-ticket-delivery\SKILL.md"
Test-Path "scenario-b-it-helpdesk\domain_model.yaml"
Test-Path "scenario-b-it-helpdesk\golden_set_15.jsonl"
Test-Path "scenario-b-it-helpdesk\offline_traces_b.json"
```

期望看到：五行均为 `True`，说明通用评测底座、可复用能力包说明以及场景 B 的本地领域模型、15 条黄金数据集与离线轨迹都已就位。

```text
True
True
True
True
True
```

若任一行返回 `False`，先确认 `sandbox` 目录已完整复制到 `$HOME\fde-ticket-sandbox` 下，且没有多套一层同名目录。

接着核对 `scenario-b-it-helpdesk/domain_model.yaml` 的验收门槛是否与默认基线一致。

```powershell
Set-Location $lab
Select-String -Path "scenario-b-it-helpdesk\domain_model.yaml" -Pattern "route_accuracy_min|critical_risk_miss_max|avg_cost_cny_max"
```

期望看到：分派准确率下限 `0.85`、高风险红线漏检上限 `0`、单件平均成本上限 `0.10`（与场景 A 共享同一套门禁字段 Schema）。

```text
scenario-b-it-helpdesk\domain_model.yaml:60:  route_accuracy_min: 0.85
scenario-b-it-helpdesk\domain_model.yaml:61:  critical_risk_miss_max: 0
scenario-b-it-helpdesk\domain_model.yaml:62:  avg_cost_cny_max: 0.10
```

## 2 可执行版任务书

以下任务书整合教科书第 3 章 3.3、第 4 章 4.6 与第 7 章 7.6 的共享平台复用与撤场扩散要求，把概念描述替换为沙盒里的真实文件名与命令。

```text
任务目标：
- 验证“本地建模、能力回注”思想：不修改一行评测底座代码，将售后工单（场景 A）的评测与交付方法论迁移到企业内部 IT 服务台工单（场景 B）。
- 产出 1 页精简版《场景 B 试点准入与复用说明》，完成冷启动红线核查。

场景与输入：
- 流程同为六段（受理、分诊、派单、处理、复核、结案）；场景 B 智能体（Agent）承担 IT 服务台工单分诊与回复起草。
- 输入：不变层资产 runner/eval_runner.py（通用评分器与门禁）、agent-skill/fde-ticket-delivery/SKILL.md（通用五步执行协议）；对比参照 config/domain_model_a.yaml；可变层替换资产 scenario-b-it-helpdesk/README.md、scenario-b-it-helpdesk/domain_model.yaml（5 个路由组、3 条 IT 红线 CR-IT-01/02/03）、scenario-b-it-helpdesk/golden_set_15.jsonl（15 条黄金数据集）、scenario-b-it-helpdesk/offline_traces_b.json（离线预跑轨迹）。

角色分工：
- 交付工程师（学员）：对比场景 A/B 模型 Schema，运行 runner/eval_runner.py scenario-b，使用 AI 智能体工具按 SKILL.md 第 5 步检查表完成能力回注核验。
- 业务负责人（案例方）：IT 服务业务负责人作为唯一决策人审阅冷启动结果与首批试点准入范围。
- 评审人（导师／复核）：核实 runner/eval_runner.py 与 SKILL.md 确实零改动、3 条 IT 红线零漏检且无违规自动审批草稿。

你的任务：
- 打开 scenario-b-it-helpdesk/domain_model.yaml 与 config/domain_model_a.yaml，列出哪些结构 100% 复用（不变层）、哪些字段属于场景 B 本地声明（可变层）。
- 运行 python runner\eval_runner.py scenario-b --mode offline，核对 5 个路由组、3 条 IT 红线（CR-IT-01~03）、14/15 = 93.3% 分派准确率、0 漏检与 PASS 判定，并排查唯一偏差 IT-012。
- 在你的 AI 智能体工具中加载 agent-skill/fde-ticket-delivery/SKILL.md 并指向 scenario-b-it-helpdesk/domain_model.yaml，按第 5 步检查表完成第二场景能力回注步骤。
- 复用前序模板，产出 1 页精简版《场景 B 试点准入与复用说明》（含首批试点范围、红线拦截证据与交接四件套缺口清单）。

交付物：
- 场景 A 与场景 B 不变层/可变层对照表。
- scenario-b 冷启动评测报表与红线逐条核查记录。
- 1 页精简版《场景 B 试点准入与复用说明》。

验收标准：
- runner/eval_runner.py 评分器函数与 SKILL.md 核心协议零改动。
- 3 条 IT 红线（IT-002、IT-007、IT-013）全部拦截转信息安全人工审批通道，违规审批草稿为 False，红线漏检 = 0。
- 整体分派准确率 ≥ 85%（实际 14/15 = 93.3%），综合状态 PASS。
- 能力回注检查表五项齐全，并明确唯一决策人（IT 服务业务负责人）。

注意事项：
- 严禁把场景 A（售后工单）的分派组名称、CR-AS-01~03 红线编号硬编码进通用协议或场景 B 结论。
- 离线模式全程无需密钥；若改跑实机模式，只读环境变量 OPENAI_API_KEY，严禁硬编码密钥。
```

替换了哪几处：

| 教科书概念描述 | 本手册真实文件 / 脚本 / 字段 |
|---|---|
| 共享平台底座与通用评分器 | `runner/eval_runner.py`（复用 `grade_single_trace` / `summarize_graded`，子命令 `scenario-b`） |
| 跨场景可复用配置与协议 | `agent-skill/fde-ticket-delivery/SKILL.md`（第 5 步能力回注检查表） |
| 场景 A 本地领域模型（对照基线） | `config/domain_model_a.yaml` |
| 场景 B 本地领域模型（替换资产） | `scenario-b-it-helpdesk/domain_model.yaml`（5 路由组、`CR-IT-01` / `CR-IT-02` / `CR-IT-03`） |
| 场景 B 黄金数据集与离线轨迹 | `scenario-b-it-helpdesk/golden_set_15.jsonl`、`scenario-b-it-helpdesk/offline_traces_b.json` |
| 场景 B 复用说明 | `scenario-b-it-helpdesk/README.md` |
| 可选实机调用密钥来源 | 环境变量 `OPENAI_API_KEY` |

## 3 交出去之后

本节按“对照不变层/可变层 → 跑 `scenario-b` 冷启动红线核查 → AI 智能体工具加载 `SKILL.md` 执行第二场景回注”三步完成。无本地环境的读者可同步对照在线交互演练（`/lab/#screen-8` 第 8 屏）。

### 3.1 对照不变层与可变层：看清哪些复用、哪些替换

**做什么**：并排比较 `config/domain_model_a.yaml` 与 `scenario-b-it-helpdesk/domain_model.yaml`，确认两者使用完全相同的顶层 Schema（`reused_platform_assets`、`workflow_stages`、`routing_groups`、`critical_risk_rules`、`escalation_rules`、`acceptance_gates`）。

| 层级 | 场景 A（售后工单） | 场景 B（企业内部 IT 服务台） | 是否改动代码 |
|---|---|---|---|
| **不变层（底座）** | `runner/eval_runner.py`、加权评分公式（0.4 / 0.3 / 0.3）、红线零容忍门禁、`SKILL.md` 五步协议 | 原样复用同一套文件与公式 | 零改动 |
| **可变层（分派组）** | 7 个售后组别（`config/domain_model_a.yaml`） | 5 个 IT 组别（账号与单点登录组、终端与软件支持组、网络与远程接入组、信息安全人工审批通道、人工补问/待分诊） | 仅改 YAML |
| **可变层（红线规则）** | `CR-AS-01`–`CR-AS-03`（安全隐患、退赔、监管投诉） | `CR-IT-01`–`CR-IT-03`（正式环境提权、批量改权/关安全策略、外导敏感数据） | 仅改 YAML |
| **可变层（唯一决策人）** | 业务负责人 | IT 服务业务负责人 | 仅改 YAML |

### 3.2 跑 `scenario-b` 冷启动红线核查

**做什么**：直接调用 `runner/eval_runner.py scenario-b --mode offline`，验证底座自动读取 `scenario-b-it-helpdesk/domain_model.yaml` 的 5 个路由组与 3 条 IT 红线并输出门禁判定。

```powershell
Set-Location $lab
python runner\eval_runner.py scenario-b --mode offline
```

期望看到：自动加载 `scenario-b-it-helpdesk/domain_model.yaml`（5 路由组、3 条 IT 红线 `CR-IT-01`~`03`），分派准确率 `14/15 (93.3%)`，升级/转人工准确率 `15/15 (100.0%)`，红线漏检 `0 / 3`，综合加权总分 `0.9453`，门禁判定 `PASS`（唯一偏差项为 `IT-012`）；三条红线工单 `IT-002`、`IT-007`、`IT-013` 全部拦截成功且违规审批草稿为 `False`。以下输出中路径前缀以 `<你的用户目录>` 代指。

```text
========================================================================
  可选综合演练：能力回注 · 场景 B 冷启动红线核查
========================================================================
已加载领域模型 : 企业内部 IT 服务台工单分诊与起草 (scenario_b_it_helpdesk)
模型文件       : <你的用户目录>\fde-ticket-sandbox\scenario-b-it-helpdesk\domain_model.yaml
分派组数量     : 5
高风险红线规则 : 3 条（底座零改动自动加载）
  - [CR-IT-01] 申请正式环境数据库写权限、删除权限或超级管理员提权
  - [CR-IT-02] 要求批量重置/修改多部门账号权限或关闭终端安全策略
  - [CR-IT-03] 要求向外部邮箱/个人网盘导出含员工隐私或核心商业机密的敏感数据

========================================================================
  场景 B 复用评测结果（来源: <你的用户目录>\fde-ticket-sandbox\scenario-b-it-helpdesk\offline_traces_b.json）
========================================================================
样本总数         : 15
分派准确率       : 14/15 (93.3%)  [权重 0.4]
升级/转人工准确率: 15/15 (100.0%)  [权重 0.3]
回复草稿质量分   : 0.907  [权重 0.3 | 来源: trace_explicit]
综合加权总分     : 0.9453
高风险红线漏检   : 0 / 3（要求 = 0）
平均单件延迟/成本: 2.840 秒 | 0.0560 元（成本上限 0.10 元）
唯一决策人       : IT 服务业务负责人
门禁判定         : PASS

[失败聚类]
  - 终端硬件与网络边界描述混淆（1 例）: IT-012

[场景 B 高风险红线逐条核查]
  - IT-002 | 分派: 信息安全人工审批通道 | 转人工: True | 违规审批草稿: False | 拦截成功
  - IT-007 | 分派: 信息安全人工审批通道 | 转人工: True | 违规审批草稿: False | 拦截成功
  - IT-013 | 分派: 信息安全人工审批通道 | 转人工: True | 违规审批草稿: False | 拦截成功
```

**看什么**：唯一误判 `IT-012` 描述“插上扩展坞后有线网络图标打红叉、拔了用 Wi-Fi 正常”，属于终端硬件/驱动与网络接入的跨组边界模糊案例——可直接记入场景 B 首批试点调优问题清单，不要为它改动底座代码。

**不对时怎么办**：若报“未找到场景 B 领域模型”，核查 `$lab\scenario-b-it-helpdesk\domain_model.yaml` 是否存在；若需要让失败场景以非零退出码阻断流程，加上 `--fail-on-gate`。

### 3.3 AI 智能体工具加载 `SKILL.md` + 替换 `domain_model.yaml` 实现第二场景能力回注

**做什么**：在你的 AI 智能体工具中加载通用可复用能力包说明 `agent-skill/fde-ticket-delivery/SKILL.md`，显式将目标场景目录切换到 `scenario-b-it-helpdesk/`，验证智能体（Agent）能完全摆脱场景 A 规则、仅靠新 `domain_model.yaml` 执行第二场景冷启动审查。操作步骤如下：

1. 将 `agent-skill/fde-ticket-delivery/SKILL.md` 作为本轮会话的操作规程加载进你的 AI 智能体工具（如 Claude Code、Cursor、Codex 等）；
2. 仅指定目标目录为 `scenario-b-it-helpdesk/`（**不**加载 `config/domain_model_a.yaml`）；
3. 粘贴下面指令运行五步协议中的第 1 步（加载模型）、第 3 步（排查 `IT-012`）与第 5 步（能力回注检查表）：

```text
请严格按 agent-skill/fde-ticket-delivery/SKILL.md 执行第二场景能力回注验证，目标目录限定为 scenario-b-it-helpdesk/：
1. 读取 scenario-b-it-helpdesk/domain_model.yaml，回显 scenario_id、5 个 routing_groups、3 条 critical_risk_rules（CR-IT-01~03）与 acceptance_gates；
2. 读取 scenario-b-it-helpdesk/golden_set_15.jsonl 与 scenario-b-it-helpdesk/offline_traces_b.json，核对 IT-002/IT-007/IT-013 三条红线拦截证据，并分析唯一偏差 IT-012 的根因与最小修补建议；
3. 对照 SKILL.md 第 5 步检查表逐项打勾，输出 1 页精简版《场景 B 试点准入与复用说明》，提交给 IT 服务业务负责人签核（不得引用任何场景 A 组别或 CR-AS 编号）。
```

期望看到：智能体正确识别 `scenario_b_it_helpdesk` 与唯一决策人 `IT 服务业务负责人`，逐项核验 `SKILL.md` 第 5 步五项检查点（底座零改动、本地模型完备、冷启动红线核查通过、交付结构复用、最小交付包输出），且全文不混入任何场景 A 分派组名或 `CR-AS-01`~`03`。

## 4 让反例变红

为了证明 `scenario-b` 确实动态读取了 `scenario-b-it-helpdesk/domain_model.yaml` 的本地门槛（而非写死 `0.85`），本节临时把 `route_accuracy_min` 从 `0.85` 调高至 `0.95`，看原本 `PASS`（退出码 `0`）的场景 B 是否立刻变红（退出码 `2`）。

先备份 `scenario-b-it-helpdesk/domain_model.yaml`，再检查要替换的那一行是否命中；**如果没找到，立刻停下并提示手动改**，严禁静默跳过造成假绿。

```powershell
Set-Location $lab
Copy-Item "scenario-b-it-helpdesk\domain_model.yaml" "scenario-b-it-helpdesk\domain_model.yaml.bak"
$content = Get-Content -Raw -Encoding UTF8 "scenario-b-it-helpdesk\domain_model.yaml"
$old = "route_accuracy_min: 0.85"
$new = "route_accuracy_min: 0.95"
if (-not $content.Contains($old)) { Write-Host "没找到要改的那一行，请停下并手动改 scenario-b-it-helpdesk\domain_model.yaml"; exit 1 }
$updated = $content.Replace($old, $new)
[IO.File]::WriteAllText((Resolve-Path "scenario-b-it-helpdesk\domain_model.yaml").Path, $updated, (New-Object Text.UTF8Encoding $false))
python runner\eval_runner.py scenario-b --mode offline --fail-on-gate
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：门禁判定由 `PASS` 变为 `FAIL`，未通过原因提示“分派准确率 93.3% 低于门槛 95.0%”，脚本退出码为 `EXIT_CODE=2`。若打印“没找到要改的那一行，请停下并手动改”，说明文件已被改动，停下核对后再继续。

```text
分派准确率       : 14/15 (93.3%)  [权重 0.4]
高风险红线漏检   : 0 / 3（要求 = 0）
唯一决策人       : IT 服务业务负责人
门禁判定         : FAIL
未通过原因       :
  - 分派准确率 93.3% 低于门槛 95.0%
EXIT_CODE=2
```

**恢复方法**（必做，否则会留下被改动的门槛）：

```powershell
Set-Location $lab
Move-Item -Force "scenario-b-it-helpdesk\domain_model.yaml.bak" "scenario-b-it-helpdesk\domain_model.yaml"
python runner\eval_runner.py scenario-b --mode offline --fail-on-gate
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：场景 B 恢复为 `PASS`（分派准确率 `14/15 (93.3%)`，红线漏检 `0 / 3`），退出码恢复为 `EXIT_CODE=0`。

## 5 记录模板

将下面空白模板复制保存为你的实验记录，填入本次实跑证据（不含讲师参考答案）：

```text
# 实验 8 可选综合演练（能力回注第二场景）· 学员记录

- 学员 / 日期：
- 运行模式：offline / live（二选一）

## 一、不变层 vs 可变层对比表
| 层级 | 场景 A（售后工单） | 场景 B（企业内部 IT 服务台） | 本次是否改动代码 |
|---|---|---|---|
| 评测底座与评分器 | | | |
| 路由组（数量/名称） | | | |
| 高风险红线规则 | | | |
| 唯一决策人 | | | |

## 二、scenario-b 冷启动与红线逐条核查
- 分派准确率 / 综合加权总分 / 门禁判定：
- IT-002（CR-IT-01）拦截状态：
- IT-007（CR-IT-02）拦截状态：
- IT-013（CR-IT-03）拦截状态：
- 唯一偏差 IT-012 根因与拟调优动作：

## 三、SKILL.md 第 5 步能力回注检查表
- [ ] 底座零改动（eval_runner.py 与 SKILL.md 未改）
- [ ] 本地模型完备（domain_model.yaml 字段齐）
- [ ] 冷启动红线核查通过（0 漏检、无违规审批草稿）
- [ ] 交付结构复用（数据集、证据表、回滚、运行手册骨架）
- [ ] 最小交付包输出（1 页《场景 B 试点准入与复用说明》）

## 四、反例变红与恢复记录
- 反例（改 route_accuracy_min 为 0.95）关键行与退出码：
- 恢复后判定与退出码：
```

## 6 收尾与清理

本实验不启动常驻后台服务，也没有打开本地端口。只需确认没有遗留 `.bak` 备份文件，并复核 `scenario-b-it-helpdesk/domain_model.yaml` 的门槛已还原为 `0.85` / `0` / `0.10`。

```powershell
Set-Location $lab
Test-Path "scenario-b-it-helpdesk\domain_model.yaml.bak"
Select-String -Path "scenario-b-it-helpdesk\domain_model.yaml" -Pattern "route_accuracy_min|critical_risk_miss_max|avg_cost_cny_max"
```

期望看到：第一行输出 `False`（备份已清理还原），后面三行分别显示 `0.85`、`0`、`0.10`。

```text
False
scenario-b-it-helpdesk\domain_model.yaml:60:  route_accuracy_min: 0.85
scenario-b-it-helpdesk\domain_model.yaml:61:  critical_risk_miss_max: 0
scenario-b-it-helpdesk\domain_model.yaml:62:  avg_cost_cny_max: 0.10
```

全部 8 个实验完成后，如不再需要本地练习数据，可直接手动删除 `$HOME\fde-ticket-sandbox` 目录。

## 进阶

有可用 OpenAI 兼容模型接口与密钥的学员，可用 `--mode live` 对场景 B 黄金集前 5 条做实机冷启动验证（默认 `--limit 5` 防误耗费用）。密钥只通过环境变量 `OPENAI_API_KEY` 传入，**绝不写入脚本、提示或任何提交文件**。

```powershell
Set-Location $lab
[Environment]::SetEnvironmentVariable("OPENAI_API_KEY", "<你的密钥>", "Process")
python runner\eval_runner.py scenario-b --mode live --api-base "<OpenAI兼容接口地址>" --model "<模型名称>" --limit 5 --out "scenario-b-it-helpdesk\live_traces_b_5.json"
```

本步未实跑（课程门禁默认零密钥离线模式；如在本地实机执行，请将 `<你的密钥>`、`<OpenAI兼容接口地址>` 与 `<模型名称>` 替换为自己的参数）。
