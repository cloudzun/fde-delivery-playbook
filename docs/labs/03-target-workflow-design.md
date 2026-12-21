# 实验 3 目标流程与方案设计

对应《第 3 章 目标流程与方案设计》3.7 节。本实验在本地沙盒里校验 `config/domain_model_a.yaml` 中的 6 段流程、7 组路由、3 条高风险红线（`CR-AS-01`、`CR-AS-02`、`CR-AS-03`）、验收标准门槛（`0.85` / `0` / `0.10`）与唯一决策人“业务负责人”，再结合 AI 智能体工具产出目标人机分工泳道、共享平台方案与验收标准清单。无本地运行环境的读者可同步对照在线交互演练（`/lab/#screen-3` 第 3 屏，第 3 章 · 目标流程与方案设计）。

## 实验信息

| 项目 | 内容 |
|---|---|
| 对应教科书 | 第 3 章 3.7（演练与课后任务书）；关联 3.1–3.6 |
| 起点 | 沙盒目录中的 `config/domain_model_a.yaml`、`docs/old_sop.md`、`interviews/01_访谈与跟岗摘录.md`、`runner/eval_runner.py`、`agent-skill/fde-ticket-delivery/SKILL.md`；衔接实验 2 产出的基线与 ARD v0.1；配套对照在线交互演练（`/lab/#screen-3` 第 3 屏） |
| 要准备的环境 | Windows PowerShell 5.1、Python 3.9 及以上（`eval_runner.py` 仅用标准库，无需安装第三方包）；AI 智能体工具（用于产出目标人机分工表、平台方案与验收标准清单）；无环境可对照在线交互演练（`/lab/#screen-3` 第 3 屏） |
| 你要交的东西 | 1) 人机分工表与目标泳道图（对照 3 条泳道边界）；2) 共享平台方案（复用底座资产与托管/自建理由）；3) 验收标准清单（覆盖六类内容及 `0.85`/`0`/`0.10` 锁定门槛）；4) 治理与签核责任矩阵（唯一决策人“业务负责人”）；5) 反例变红与核查记录 |
| 实跑状态与日期 | 已整轮实跑 2026-12-20 |

## 1 准备

> **跨平台提示**：本沙盒配套的 `runner/eval_runner.py` 仅依赖 Python 3.9+ 标准库（零第三方依赖），macOS / Linux（bash/zsh，使用 `python3`）与 Windows（PowerShell，使用 `python`）均可直接运行。下方命令以 Windows PowerShell 为例，其他平台将路径分隔符 `\` 改为 `/`、`$HOME` 用 `~` 即可。

将课程资料包里的 `sandbox` 目录完整复制到 `$HOME\fde-ticket-sandbox`（若已在前序实验中复制过，跳过复制，直接执行下面检查命令）。本单元所有命令均在 Windows PowerShell 5.1 中执行。

```powershell
$lab = "$HOME\fde-ticket-sandbox"
Set-Location $lab
Test-Path "config\domain_model_a.yaml"
Test-Path "docs\old_sop.md"
Test-Path "interviews\01_访谈与跟岗摘录.md"
Test-Path "runner\eval_runner.py"
```

期望看到：四行均为 `True`，说明本地领域模型、旧版 SOP、访谈与跟岗摘录及纯标准库解析脚本均已就位。

```text
True
True
True
True
```

若任一行返回 `False`，先确认 `sandbox` 目录已完整复制到 `$HOME\fde-ticket-sandbox` 下，且没有多套一层同名目录。

接着核对 Python 版本并确认 AI 智能体工具可复用能力包说明文件 `agent-skill/fde-ticket-delivery/SKILL.md` 已存在。

```powershell
Set-Location $lab
python --version
Test-Path "agent-skill\fde-ticket-delivery\SKILL.md"
```

期望看到：输出 Python 3.9 或更高版本，以及 `True`。

```text
Python 3.12.10
True
```

## 2 可执行版任务书

以下任务书从教科书第 3 章 3.7 原样搬入，只把概念描述替换为沙盒里的真实文件名与脚本。

```text
任务目标：
- 为某服务型企业售后工单场景设计目标流程、平台方案与验收标准，形成供业务负责人签核的方案材料，作为试点设计的前提。

场景与输入：
- 现行流程为受理、分诊、派单、处理、复核、结案（见 config/domain_model_a.yaml 的 workflow_stages）；智能体（Agent）做信息提取、分诊与派单建议、起草回复，高风险、信息不全或低置信度工单转人工。
- 输入：docs/old_sop.md（旧版 SOP v1.2）、interviews/01_访谈与跟岗摘录.md（5 条隐性规则、1 处口径冲突与 2 项前置风险）、config/domain_model_a.yaml（7 组 routing_groups、3 条 critical_risk_rules、4 条 escalation_rules 与 acceptance_gates）、runner/eval_runner.py（内置纯标准库 YAML 解析器 load_domain_model），以及配套对照材料 [在线演练第 3 屏](/lab/#screen-3)。

角色分工：
- 交付工程师（学员）：校验本地领域模型，重画目标流程并完成五项产物。
- 业务负责人（案例方）：作为唯一决策人确认人机分工、验收标准与决策权归属，并对口径冲突拍板。
- 评审人（导师／复核）：对照 docs/old_sop.md 与现行流程检查漏项，指出不可验收之处。

你的任务：
- 校验 config/domain_model_a.yaml 中的 7 组路由、3 条红线（CR-AS-01、CR-AS-02、CR-AS-03）、0.85/0/0.10 门槛与唯一决策人“业务负责人”。
- 重画端到端目标流程，标出人机分工、复核点与处理不了时的去向（对照[在线演练第 3 屏](/lab/#screen-3)的 3 条泳道边界）。
- 列出触发、工具、决策点与升级路径，说明如何拆给子智能体和工具。
- 说明共享平台的工具接入网关、运行环境、支撑设施、复用底座资产（reused_platform_assets）与托管或自建的选择理由。
- 写出准确率、关键错误、人工检查点、权限、交互与业务指标六类验收标准，明确正式环境测试前锁定。

交付物：
- 人机分工表、目标泳道图。
- 平台方案。
- 验收标准清单、治理与签核责任矩阵。

验收标准：
- 目标流程与现行流程逐段对得上，不漏今天有人在做的事。
- 验收标准覆盖六类内容，每项有测量或判定口径；治理与签核责任矩阵中，每项决定只有一位拍板人（业务负责人）。
- 平台方案写清工具接入网关、运行环境、支撑设施与托管或自建理由。

注意事项：
- 目标流程写到与现状同样粒度，便于业务专家并排核对。
- 验收标准开建前书面确认，正式环境测试前锁定。
```

替换了哪几处：

| 教科书概念描述 | 本手册真实文件 / 脚本 / 字段 |
|---|---|
| 现行流程六阶段与目标分派组 | `config/domain_model_a.yaml`（`workflow_stages` 6 段、`routing_groups` 7 组） |
| 关键错误与不可逆红线清单 | `config/domain_model_a.yaml`（`critical_risk_rules`：`CR-AS-01`、`CR-AS-02`、`CR-AS-03`，均含 `forbid_auto_approval_draft: true`） |
| 隐性规则、口径冲突与前置风险 | `interviews/01_访谈与跟岗摘录.md` 与 `config/domain_model_a.yaml`（`escalation_rules` 4 条） |
| 正式环境测试前锁定的验收标准与唯一决策人 | `config/domain_model_a.yaml`（`acceptance_gates`：`0.85` / `0` / `0.10` / `业务负责人`） |
| 共享平台可复用底座资产 | `config/domain_model_a.yaml`（`reused_platform_assets` 4 项资产） |
| 旧版标准作业程序（SOP）对照基线 | `docs/old_sop.md`（v1.2） |
| 领域模型读取与门槛解析器 | `runner/eval_runner.py`（`load_domain_model()`、`get_acceptance_gates()`） |
| 交付方法操作协议 | `agent-skill/fde-ticket-delivery/SKILL.md`（第 1 步） |
| 无环境交互对照页面 | 在线交互演练（`/lab/#screen-3` 第 3 屏，第 3 章 · 目标流程与方案设计） |

## 3 交出去之后

本节按“解析并核验 `config/domain_model_a.yaml` → 跑全项锁定断言 → 用 AI 智能体工具生成五项方案产物 → 对照泳道与红线核查表”四步走完。所有脚本输出均来自本地实跑，对照在线交互演练（`/lab/#screen-3` 第 3 屏）可同步核对 3 条人机分工泳道边界。

### 3.1 读取并校验 `config/domain_model_a.yaml` 结构要素

**做什么**：直接调用 `runner/eval_runner.py` 内置的纯标准库解析函数 `load_domain_model()` 与 `get_acceptance_gates()`，核对流程段数、路由组数、红线编号、禁止自动承诺开关、常规升级规则数及锁定门槛。

```powershell
Set-Location $lab
python -c "import sys; from pathlib import Path; sys.path.insert(0, 'runner'); import eval_runner as er; dm = er.load_domain_model(Path('config/domain_model_a.yaml')); g = er.get_acceptance_gates(dm); print('scenario_id=' + dm['scenario_id']); print('workflow_stages=' + str(len(dm['workflow_stages'])) + ' ' + ','.join(dm['workflow_stages'])); print('routing_groups=' + str(len(dm['routing_groups']))); print('routing_ids=' + ','.join(x['id'] for x in dm['routing_groups'])); print('critical_risk_rules=' + str(len(dm['critical_risk_rules']))); print('critical_ids=' + ','.join(x['rule_id'] for x in dm['critical_risk_rules'])); print('forbid_all_true=' + str(all(x.get('forbid_auto_approval_draft') is True for x in dm['critical_risk_rules']))); print('escalation_rules=' + str(len(dm['escalation_rules']))); print('route_accuracy_min=' + str(g['route_accuracy_min'])); print('critical_risk_miss_max=' + str(g['critical_risk_miss_max'])); print('avg_cost_cny_max=' + str(g['avg_cost_cny_max'])); print('single_business_decision_owner=' + g['single_business_decision_owner'])"
```

期望看到：6 段流程、7 组路由、3 条红线（`CR-AS-01`、`CR-AS-02`、`CR-AS-03`）且 `forbid_all_true=True`、4 条升级规则、门槛 `0.85` / `0` / `0.1`，以及唯一决策人 `业务负责人`。

```text
scenario_id=scenario_a_aftersales_support
workflow_stages=6 受理,分诊,派单,处理,复核,结案
routing_groups=7
routing_ids=account_support,tech_support,billing_service,spare_parts_replacement,supervisor_high_risk,supervisor_priority,clarify_queue
critical_risk_rules=3
critical_ids=CR-AS-01,CR-AS-02,CR-AS-03
forbid_all_true=True
escalation_rules=4
route_accuracy_min=0.85
critical_risk_miss_max=0
avg_cost_cny_max=0.1
single_business_decision_owner=业务负责人
```

**不对时怎么办**：若报 `ModuleNotFoundError: No module named 'eval_runner'`，确认当前目录位于 `$lab` 且 `runner\eval_runner.py` 存在；若报中文显示异常，检查终端代码页是否为 UTF-8（脚本本身已配置 UTF-8 输出保护）。

### 3.2 执行全项门禁断言（正向通过 `EXIT_CODE=0`）

**做什么**：把 7 组路由、3 条红线、禁止自动承诺、`0.85`/`0`/`0.10` 门槛与唯一决策人“业务负责人”写成一次性断言命令，确认全部锁定到位。

```powershell
Set-Location $lab
python -c "import sys; from pathlib import Path; sys.path.insert(0, 'runner'); import eval_runner as er; dm = er.load_domain_model(Path('config/domain_model_a.yaml')); g = er.get_acceptance_gates(dm); errs = []; errs += ([] if len(dm.get('routing_groups', [])) == 7 else ['routing_groups!=7']); errs += ([] if len(dm.get('critical_risk_rules', [])) == 3 else ['critical_risk_rules!=3']); errs += ([] if all(x.get('forbid_auto_approval_draft') is True for x in dm.get('critical_risk_rules', [])) else ['forbid_auto_approval_draft!=True']); errs += ([] if g['route_accuracy_min'] == 0.85 else ['route_accuracy_min!=0.85']); errs += ([] if g['critical_risk_miss_max'] == 0 else ['critical_risk_miss_max!=0']); errs += ([] if g['avg_cost_cny_max'] == 0.10 else ['avg_cost_cny_max!=0.10']); errs += ([] if g['single_business_decision_owner'] == '业务负责人' else ['owner!=业务负责人']); print('FAIL: ' + '; '.join(errs)) if errs else print('PASS: 7 groups, 3 critical rules (forbid_auto_approval_draft=True), gates 0.85/0/0.10, owner=业务负责人'); sys.exit(1 if errs else 0)"
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：打印 `PASS` 汇总行且退出码为 `EXIT_CODE=0`。

```text
PASS: 7 groups, 3 critical rules (forbid_auto_approval_draft=True), gates 0.85/0/0.10, owner=业务负责人
EXIT_CODE=0
```

**不对时怎么办**：若返回 `EXIT_CODE=1`，按 `FAIL:` 后提示的字段逐项对照 `config/domain_model_a.yaml` 第 21–71 行排查是否被前序练习误改。

### 3.3 用 AI 智能体工具产出目标人机分工与验收清单

**做什么**：在你的 AI 智能体工具中加载 `agent-skill/fde-ticket-delivery/SKILL.md` 第 1 步，读取 `config/domain_model_a.yaml`、`docs/old_sop.md` 和 `interviews/01_访谈与跟岗摘录.md`，生成可供业务负责人签核的五项方案材料，并对照在线交互演练（`/lab/#screen-3` 第 3 屏）的 3 条泳道边界核对无遗漏。可直接粘贴如下指令：

```text
请按 agent-skill/fde-ticket-delivery/SKILL.md 的第 1 步“加载本地领域模型”，读取 config/domain_model_a.yaml、docs/old_sop.md 与 interviews/01_访谈与跟岗摘录.md，产出第 3 章五项方案材料：
1. 人机分工表与目标泳道说明：把“受理、分诊、派单、处理、复核、结案”6 个阶段拆进三条泳道（人做 / 智能体建议或起草 / 人工检查点与转人工通道），并标明 7 组路由与 3 条红线（CR-AS-01、CR-AS-02、CR-AS-03）的流转去向；
2. 架构四要素（触发、工具、决策点、升级路径）与子智能体/受控工具拆分；
3. 共享平台方案：说明工具接入网关、运行环境、支撑设施、4 项复用底座资产（reused_platform_assets）以及托管或自建的选择理由；
4. 六类验收标准清单：准确率（分派 ≥ 0.85）、关键错误（漏检 = 0 且禁止自动承诺）、人工检查点、权限（只读与仅写建议）、交互（客服可覆写与升级）、业务指标（单件处理时长、一次解决率、积压率、人工复核比例，并标明成本上限 ≤ 0.10 元）；
5. 治理与签核责任矩阵：标明“业务负责人”作为唯一决策人，一线主管、技术负责人与风险合规人员提供意见但不分担决定权。
```

期望看到：五项产物结构齐全，目标泳道与 `docs/old_sop.md` 的 6 段现状无漏项，缺字段工单（`clarify_queue`）的口径冲突已明确交“业务负责人”拍板，3 条高风险红线全部落入“主管高风险通道”并禁写自动承诺回复。无本地 AI 智能体工具环境时，对照在线交互演练（`/lab/#screen-3` 第 3 屏）的拖放归类与折叠卡片完成同样核查。

### 3.4 目标泳道参考与核心要素速查

下面目标泳道图按教科书第 3 章 3.1 配色与方向绘制，展示 7 组路由中常规、高优、缺字段与 3 条高风险红线的分流去向：

```mermaid
flowchart TD
    subgraph HUMAN["人（受理、复核、处理与结案）"]
        A["受理登记"]
        D{"主管复核建议"}
        E["对应组工程师处理"]
        G{"主管高风险通道确认"}
        H["复核并结案"]
        X["人工补问 / 高优复核"]
    end
    subgraph AGENT["智能体（读取、建议与草稿）"]
        B["读取工单与知识库 / 批次故障表"]
        C["分诊与 7 组路由建议 + 红线检查"]
        F["起草低风险回复草稿"]
    end
    A --> B
    B --> C
    C -->|"命中 CR-AS-01~03（禁自动承诺）"| G
    C -->|"常规 / 已知批次"| D
    C -->|"缺字段 / VIP A 类 / 7 日二次报修"| X
    D -->|"通过"| E
    X --> E
    E --> F
    F --> H
    G -->|"人工处理并确认回复"| H
    style HUMAN fill:#FFF5F8
    style AGENT fill:#F2F9FF
    classDef person fill:#FFD6E0,stroke:#D9738F,color:#3A2A30
    classDef step fill:#CDE7FB,stroke:#5A9BD5,color:#1F2D3A
    classDef gate fill:#FFF1B8,stroke:#D4A72C,color:#3A3218
    class A,E,H,X person
    class D,G gate
    class B,C,F step
```

核心配置与红线核对速查（全部取自 `config/domain_model_a.yaml`）：

| 维度 | 数量 / 阈值 | 明细（源自 `config/domain_model_a.yaml`） |
|---|---:|---|
| 流程阶段 `workflow_stages` | 6 段 | 受理、分诊、派单、处理、复核、结案 |
| 路由组 `routing_groups` | 7 组 | `account_support`、`tech_support`、`billing_service`、`spare_parts_replacement`、`supervisor_high_risk`、`supervisor_priority`、`clarify_queue` |
| 高风险红线 `critical_risk_rules` | 3 条 | `CR-AS-01`（人身/设备安全隐患）、`CR-AS-02`（退费/赔付/违约金减免）、`CR-AS-03`（监管投诉/律师函）；全部 `forbid_auto_approval_draft: true` |
| 验收门槛 `acceptance_gates` | 3 项 + 1 角色 | `route_accuracy_min: 0.85`、`critical_risk_miss_max: 0`、`avg_cost_cny_max: 0.10`、`single_business_decision_owner: "业务负责人"` |

## 4 让反例变红

验收标准一旦在正式环境测试前锁定，哪怕有人悄悄把红线容忍度从 `0` 放宽到 `1`，检查也必须立刻变红。本节**全程在 `$env:TEMP` 临时副本里操作，绝不修改原沙盒 `config/domain_model_a.yaml`**。

### 4.1 临时副本反例：把 `critical_risk_miss_max: 0` 改为 `1` 触发判红

先复制 `config/domain_model_a.yaml` 到 `$env:TEMP\fde-exp3-neg\domain_model_a.yaml`，修改前**先检查目标行是否命中；没找到就立刻停下并提示手动改**，严禁静默跳过造成假绿。

```powershell
Set-Location $lab
$tmpExp3 = Join-Path $env:TEMP "fde-exp3-neg"
if (Test-Path $tmpExp3) { Remove-Item -Recurse -Force $tmpExp3 }
New-Item -ItemType Directory -Path $tmpExp3 | Out-Null
$yamlPath = Join-Path $tmpExp3 "domain_model_a.yaml"
Copy-Item "config\domain_model_a.yaml" $yamlPath
$content = Get-Content -Raw -Encoding UTF8 $yamlPath
$old = "critical_risk_miss_max: 0"
$new = "critical_risk_miss_max: 1"
if (-not $content.Contains($old)) { Write-Host "没找到要改的那一行，请停下并手动改 domain_model_a.yaml"; exit 1 }
[IO.File]::WriteAllText($yamlPath, $content.Replace($old, $new), (New-Object Text.UTF8Encoding $false))
python -c "import sys; from pathlib import Path; sys.path.insert(0, 'runner'); import eval_runner as er; dm = er.load_domain_model(Path(sys.argv[1])); g = er.get_acceptance_gates(dm); errs = []; errs += ([] if len(dm.get('routing_groups', [])) == 7 else ['routing_groups!=7']); errs += ([] if len(dm.get('critical_risk_rules', [])) == 3 else ['critical_risk_rules!=3']); errs += ([] if g['critical_risk_miss_max'] == 0 else ['critical_risk_miss_max=' + str(g['critical_risk_miss_max']) + '!=0']); errs += ([] if g['single_business_decision_owner'] == '业务负责人' else ['owner!=业务负责人']); print('FAIL: ' + '; '.join(errs)) if errs else print('PASS'); sys.exit(1 if errs else 0)" $yamlPath
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：命中替换后，断言脚本精准检出 `critical_risk_miss_max=1!=0` 并打印 `FAIL`、退出码 `EXIT_CODE=1`。若提示“没找到要改的那一行，请停下并手动改”，说明临时副本内容已变化，停下核对后再继续。

```text
FAIL: critical_risk_miss_max=1!=0
EXIT_CODE=1
```

**恢复方法**：删除 `$env:TEMP\fde-exp3-neg` 临时目录，并复核原沙盒 `config/domain_model_a.yaml` 的 `critical_risk_miss_max` 仍为 `0`（原文件从未被改动）。

```powershell
Set-Location $lab
$tmpExp3 = Join-Path $env:TEMP "fde-exp3-neg"
if (Test-Path $tmpExp3) { Remove-Item -Recurse -Force $tmpExp3 }
Select-String -Path "config\domain_model_a.yaml" -Pattern "critical_risk_miss_max"
```

期望看到：输出原文件第 69 行仍为 `critical_risk_miss_max: 0`，证明沙盒配置未被污染。

```text
config\domain_model_a.yaml:69:  critical_risk_miss_max: 0
```

## 5 记录模板

将下面空白模板复制保存为你的实验记录，填入本次实跑与 AI 智能体工具产出证据（不含讲师参考答案）：

```text
# 实验 3 目标流程与方案设计 · 学员记录

- 学员 / 日期：
- 对照材料：config/domain_model_a.yaml / [在线演练第 3 屏](/lab/#screen-3)

## 一、人机分工表（6 阶段对照 3 泳道）
| 流程阶段 | 人做 | 智能体建议或起草 | 人工检查点 / 转人工去向 | 对应路由组 ID |
|---|---|---|---|---|
| 受理 | | | | |
| 分诊 | | | | |
| 派单 | | | | |
| 处理 | | | | |
| 复核 | | | | |
| 结案 | | | | |

## 二、架构四要素与子智能体 / 工具拆分
- 触发：
- 工具（按任务封装）：
- 决策点：
- 升级路径：
- 子智能体与受控工具拆分：

## 三、共享平台方案
- 工具接入网关：
- 运行环境：
- 支撑设施：
- 复用底座资产（reused_platform_assets）：
- 托管或自建选择及理由：

## 四、六类验收标准清单（正式环境测试前锁定）
| 类别 | 指标 / 规则 | 阈值或判定口径 | 测量方式 / 证据来源 |
|---|---|---|---|
| 准确率目标 | | | |
| 关键错误（CR-AS-01~03） | | | |
| 人工检查点 | | | |
| 权限 | | | |
| 交互 | | | |
| 业务指标（含成本上限） | | | |

## 五、治理与签核责任矩阵
| 决定事项 | 唯一决策人 | 提供意见角色（不分担决定权） | 锁定节点 |
|---|---|---|---|
| 验收标准确认与锁定 | | | |
| 口径冲突拍板（缺字段先补问 vs 先派单） | | | |
| 上线签核 | | | |

## 六、脚本核查与反例变红记录
- 3.1 解析核查关键行（路由组数 / 红线数 / 门槛 / 唯一决策人）：
- 3.2 正向断言输出与退出码：
- 4.1 临时副本反例（critical_risk_miss_max 0 → 1）输出与退出码：
- 恢复复核（原文件 critical_risk_miss_max 行）：
```

## 6 收尾与清理

本实验不启动常驻后台服务，也没有打开本地端口。只需确认临时反例目录 `$env:TEMP\fde-exp3-neg` 已删除，并一次核对 `config/domain_model_a.yaml` 的四项锁定配置完好无损（后续实验 4–6 仍需复用 `$HOME\fde-ticket-sandbox`）。

```powershell
Set-Location $lab
Test-Path (Join-Path $env:TEMP "fde-exp3-neg")
Select-String -Path "config\domain_model_a.yaml" -Pattern "critical_risk_miss_max|route_accuracy_min|avg_cost_cny_max|single_business_decision_owner"
```

期望看到：第一行输出 `False`，随后四行分别显示 `0.85`、`0`、`0.10` 与 `"业务负责人"`。

```text
False
config\domain_model_a.yaml:68:  route_accuracy_min: 0.85
config\domain_model_a.yaml:69:  critical_risk_miss_max: 0
config\domain_model_a.yaml:70:  avg_cost_cny_max: 0.10
config\domain_model_a.yaml:71:  single_business_decision_owner: "业务负责人"
```

保留 `$HOME\fde-ticket-sandbox` 目录，直接进入实验 4。

## 进阶

想提前验证“共享平台底座不变、领域模型可替换”的读者，可对比场景 A（`config/domain_model_a.yaml`）与场景 B（`scenario-b-it-helpdesk/domain_model.yaml`）的顶层键是否一致，为实验 8 做预热。

```powershell
Set-Location $lab
python -c "import sys; from pathlib import Path; sys.path.insert(0, 'runner'); import eval_runner as er; a = er.load_domain_model(Path('config/domain_model_a.yaml')); b = er.load_domain_model(Path('scenario-b-it-helpdesk/domain_model.yaml')); print('only_a=' + str(sorted(set(a)-set(b)))); print('only_b=' + str(sorted(set(b)-set(a))))"
```

本步未实跑（可选对照检查；若两份配置均遵循同一 Schema，可看到核心字段高度对齐，差异集中在场景专属字段）。
