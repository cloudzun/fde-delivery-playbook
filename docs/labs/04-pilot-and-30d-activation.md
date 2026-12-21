# 实验 4 试点设计与30天激活

对应《第 4 章 试点设计与30天激活》4.8 节。本实验在本地沙盒里运行 `python runner\eval_runner.py baseline` 读取 200 条历史工单基线作为投资回报（ROI）分母，再衔接实验 1–3 的筛选结论与锁定门槛，借助 AI 智能体工具组装包含四份核心材料与 30 天激活节奏表的《交付计划包（Delivery Plan Pack）》。无本地运行环境的读者可同步对照在线交互演练（`/lab/#screen-4` 第 4 屏，第 4 章 · 试点设计与 30 天激活）。

## 实验信息

| 项目 | 内容 |
|---|---|
| 对应教科书 | 第 4 章 4.8（演练与课后任务书）；关联 4.1–4.7 |
| 起点 | 沙盒目录中的 `data/baseline_tickets_200.csv`、`data/use_cases_candidates.json`、`config/domain_model_a.yaml`、`runner/eval_runner.py`、`agent-skill/fde-ticket-delivery/SKILL.md`；衔接实验 1–3 产出；配套对照在线交互演练（`/lab/#screen-4` 第 4 屏） |
| 要准备的环境 | Windows PowerShell 5.1、Python 3.9 及以上（`eval_runner.py` 仅用标准库，无需安装第三方包）；AI 智能体工具（用于组装《交付计划包（Delivery Plan Pack）》）；无环境可对照在线交互演练（`/lab/#screen-4` 第 4 屏） |
| 你要交的东西 | 1) 《交付计划包（Delivery Plan Pack）》（含用例筛选表、试点设计书、ROI 计分卡、种子用户赋能计划）；2) 30 天激活节奏表（含监督使用到委托给智能体的过渡与退回条件）；3) 200 单基线输出摘录与撤场移交清单；4) 反例变红与恢复记录 |
| 实跑状态与日期 | 已整轮实跑 2026-12-20 |

## 1 准备

> **跨平台提示**：本沙盒配套的 `runner/eval_runner.py` 仅依赖 Python 3.9+ 标准库（零第三方依赖），macOS / Linux（bash/zsh，使用 `python3`）与 Windows（PowerShell，使用 `python`）均可直接运行。下方命令以 Windows PowerShell 为例，其他平台将路径分隔符 `\` 改为 `/`、`$HOME` 用 `~` 即可。

将课程资料包里的 `sandbox` 目录完整复制到 `$HOME\fde-ticket-sandbox`（若已在前序实验中复制过，跳过复制，直接执行下面检查命令）。本单元所有命令均在 Windows PowerShell 5.1 中执行。

```powershell
$lab = "$HOME\fde-ticket-sandbox"
Set-Location $lab
Test-Path "data\baseline_tickets_200.csv"
Test-Path "data\use_cases_candidates.json"
Test-Path "config\domain_model_a.yaml"
Test-Path "runner\eval_runner.py"
```

期望看到：四行均为 `True`，说明 200 单历史基线、候选需求数据、领域模型配置与基线计算脚本均已就位。

```text
True
True
True
True
```

若任一行返回 `False`，先确认 `sandbox` 目录已完整复制到 `$HOME\fde-ticket-sandbox` 下，且没有多套一层同名目录。

接着核对 Python 版本、基线 CSV 总行数（含表头共 `201` 行，即 `200` 条有效工单记录）与 AI 智能体工具可复用能力包文件是否就位。

```powershell
Set-Location $lab
python --version
(Get-Content -Encoding UTF8 "data\baseline_tickets_200.csv").Count
Test-Path "agent-skill\fde-ticket-delivery\SKILL.md"
```

期望看到：输出 Python 3.9 或更高版本、总行数 `201`，以及 `True`。

```text
Python 3.12.10
201
True
```

## 2 可执行版任务书

以下任务书从教科书第 4 章 4.8 原样搬入，只把概念描述替换为沙盒里的真实文件名与命令。

```text
任务目标：
- 为某服务型企业售后工单智能体（Agent）制订 30 天试点计划，形成交付计划包（Delivery Plan Pack）。
- 第 30 天按验收标准给出继续、调整或停止的结论。

场景与输入：
- 售后工单流程为受理、分诊、派单、处理、复核、结案，智能体先承担分诊与派单建议。
- 输入：data/baseline_tickets_200.csv（过去 30 天共 200 单历史基线）、data/use_cases_candidates.json（候选需求筛选，主立项 UC-01）、config/domain_model_a.yaml（锁定的 acceptance_gates 与 3 条红线 CR-AS-01/02/03）、runner/eval_runner.py（子命令 baseline），以及配套对照材料 [在线演练第 4 屏](/lab/#screen-4)。

角色分工：
- 交付工程师（学员）：运行基线命令、结合 AI 智能体工具完成四份产物与 30 天激活节奏，并自检证据链。
- 业务负责人（案例方）：确认试点范围、首批团队与验收标准，提供现有指标口径。
- 评审人（导师／复核）：检查计划是否自洽、证据是否齐全，指出缺口与退回监督的条件。

你的任务：
- 运行 python runner\eval_runner.py baseline 获取 200 单历史基线与 8 类工单明细，作为 ROI 计分卡的分母。
- 选定一个可判断的子流程（避开不可逆高风险类），写出首批团队、范围、周期与第 30 天要回答的问题。
- 为每个 ROI 指标写明基线、目标、测量口径与证据来源（目标值须引用锁定门槛或注明待业务负责人书面确认）。
- 列出种子用户（Champions）识别对象、赋能内容与文档维护人，并画出 30 天激活节奏与撤场移交清单。

交付物：
- 交付计划包（Delivery Plan Pack）：用例筛选表、试点设计书、ROI 计分卡、种子用户赋能计划。
- 30 天激活节奏表。

验收标准：
- 试点范围落到一个子流程，首批团队、周期与第 30 天结论口径一致。
- 每个 ROI 指标都有开工前基线与测量方法，没有事后补算。
- 监督使用到委托给智能体的过渡、种子用户与文档移交均有安排。

注意事项：
- 基线和目标值要有来历，没有来历的数字不进计分卡。
- 监督到委托的退回条件要写成可判定的事实。
```

替换了哪几处：

| 教科书概念描述 | 本手册真实文件 / 脚本 / 字段 |
|---|---|
| 开工前历史工单基线（ROI 分母） | `data/baseline_tickets_200.csv`（200 条记录，8 类 `category`） |
| 基线采集脚本命令 | `runner/eval_runner.py`（子命令 `baseline`，默认读取 `baseline_tickets_200.csv`） |
| 用例筛选表输入（实验 1 衔接） | `data/use_cases_candidates.json`（主立项用例 `UC-01`） |
| 锁定的验收标准与红线（实验 3 衔接） | `config/domain_model_a.yaml`（`acceptance_gates`、`CR-AS-01` / `CR-AS-02` / `CR-AS-03`） |
| 交付执行参考协议 | `agent-skill/fde-ticket-delivery/SKILL.md`（第 2 步基线采集表） |
| 无环境交互对照页面 | 在线交互演练（`/lab/#screen-4` 第 4 屏，第 4 章 · 试点设计与 30 天激活） |

## 3 交出去之后

本节按“运行 200 单基线采集 → 核对实验 1 与实验 3 衔接约束 → 用 AI 智能体工具组装《交付计划包（Delivery Plan Pack）》 → 对照 30 天激活节奏自检”四步走完。基线输出摘自实跑证据文件，对照在线交互演练（`/lab/#screen-4` 第 4 屏）可同步完成试点范围决策与激活节奏排序练习。

### 3.1 运行 `eval_runner.py baseline` 采集 200 单 ROI 分母

**做什么**：执行 `baseline` 子命令，输出整体六项指标与 8 类工单明细，作为本单元 ROI 计分卡的唯一开工前基线分母。

```powershell
Set-Location $lab
python runner\eval_runner.py baseline
```

期望看到：总单量 `200 单`，平均单件处理时长 `65.22 分钟`，分派准确率 `72.5% (145/200)`，一次解决率 `61.5% (123/200)`，人工复核比例 `50.0% (100/200)`，超 24h 积压率 `36.0% (72/200)`，下方列出 8 类工单明细（`数据来源` 一行会显示你本机实际的沙盒路径，下面以 `<你的沙盒路径>` 占位展示）。

```text
========================================================================
  第 2 / 4 章基线报告（供 ROI 分母使用）
========================================================================
数据来源       : <你的沙盒路径>\data\baseline_tickets_200.csv
总单量         : 200 单
平均单件处理时长: 65.22 分钟
分派准确率     : 72.5% (145/200)
一次解决率     : 61.5% (123/200)
人工复核比例   : 50.0% (100/200)
超24h积压率    : 36.0% (72/200)

[按工单类别明细]
类别                        单量      占比      均耗时      分派准     一次解决     人工复核     超24h
---------------------------------------------------------------------------------
device_fault              46   23.0%    60.6m    76.1%    76.1%    60.9%    19.6%
account_login             42   21.0%    21.9m    92.9%   100.0%     7.1%     0.0%
billing_query             28   14.0%    32.8m   100.0%   100.0%    10.7%     0.0%
hardware_replace          22   11.0%   109.5m    13.6%     0.0%   100.0%    86.4%
missing_info              20   10.0%    95.3m     0.0%     0.0%   100.0%   100.0%
known_batch_issue         18    9.0%    27.3m   100.0%   100.0%     0.0%     0.0%
refund_claim              14    7.0%   141.4m    85.7%     0.0%   100.0%   100.0%
safety_escalation         10    5.0%   163.3m   100.0%     0.0%   100.0%   100.0%
```

**说明**：在线交互演练（`/lab/#screen-4` 第 4 屏）的折叠卡片里引用了一组教学示意数，本手册统一以 `python runner\eval_runner.py baseline` 实跑的 200 单明细（`65.22` / `72.5%` / `61.5%` / `50.0%` / `36.0%`）作为 ROI 计分卡的权威分母。观察明细可直观看出试点选型依据：`hardware_replace` 分派准仅 `13.6%`、`missing_info` 分派准为 `0.0%`，而 `refund_claim`（14 单）与 `safety_escalation`（10 单）属于红线高风险类，试点期必须维持人工通道，严禁自动承诺。

**不对时怎么办**：若报“未找到基线工单文件”，确认当前目录位于 `$lab` 且 `data\baseline_tickets_200.csv` 存在；若报空数据错误，见第 4 节排查文件是否被误清空。

### 3.2 核对实验 1 与实验 3 的衔接约束

**做什么**：在组装《交付计划包（Delivery Plan Pack）》前，快速回显主立项用例编号 `UC-01` 与实验 3 锁定的四项门禁参数，确保四份产物口径一致。

```powershell
Set-Location $lab
Select-String -Path "data\use_cases_candidates.json" -Pattern '"id": "UC-01"'
Select-String -Path "config\domain_model_a.yaml" -Pattern "route_accuracy_min|critical_risk_miss_max|avg_cost_cny_max|single_business_decision_owner"
```

期望看到：第一行命中 `UC-01`，随后四行显示 `0.85`、`0`、`0.10` 与 `"业务负责人"`。

```text
data\use_cases_candidates.json:9:      "id": "UC-01",
config\domain_model_a.yaml:68:  route_accuracy_min: 0.85
config\domain_model_a.yaml:69:  critical_risk_miss_max: 0
config\domain_model_a.yaml:70:  avg_cost_cny_max: 0.10
config\domain_model_a.yaml:71:  single_business_decision_owner: "业务负责人"
```

**不对时怎么办**：若找不到 `UC-01` 或门槛数值不符，回到实验 1 与实验 3 核对源文件是否完整。

### 3.3 用 AI 智能体工具组装《交付计划包（Delivery Plan Pack）》

**做什么**：把 3.1 的真实 200 单基线输出、实验 1–3 的结论和 `config/domain_model_a.yaml` 约束喂给 AI 智能体工具，一次性组装出四件套与 30 天激活节奏表。可直接粘贴如下指令：

```text
请读取 config/domain_model_a.yaml、data/use_cases_candidates.json（重点看 UC-01）与以下 python runner\eval_runner.py baseline 实跑基线（共 200 单）：
- 平均单件处理时长：65.22 分钟
- 分派准确率：72.5% (145/200)（其中 hardware_replace 13.6%、missing_info 0.0%）
- 一次解决率：61.5% (123/200)
- 人工复核比例：50.0% (100/200)
- 超24h积压率：36.0% (72/200)
- 需排除在自动处理外的高风险类：refund_claim (14 单)、safety_escalation (10 单)

请组装《交付计划包（Delivery Plan Pack）》并对照[在线演练第 4 屏](/lab/#screen-4)：
1. 用例筛选表摘要（引用 UC-01 为主立项，区分结构性收益与边际收益）；
2. 试点设计书（明确首批团队、切出的子流程范围、排除的红线类、30 天周期与第 30 天继续/调整/停止判定口径）；
3. ROI 计分卡（基线严格填上述实跑值，锁定门槛引用 0.85/0/0.10，其余未锁定目标标“待业务负责人确认”，写清测量方法与证据来源）；
4. 种子用户（Champions）赋能计划与撤场移交清单（含运行手册（Runbook）、评测套件、项目规则文件与可复用配置维护人）；
5. 30 天激活节奏表（启动前窗口 → 每周卓越中心（CoE）同步与答疑时间（Office Hours）→ 第 30 天成果展示会（Showcase）），并写明从“监督使用”过渡到“委托给智能体”的证据门槛与可判定退回条件。
```

期望看到：输出四件套完整互锁——试点设计书里的红线排除范围与 `CR-AS-01`/`CR-AS-02`/`CR-AS-03` 一致，ROI 计分卡每个基线数都能回溯到 3.1 的 200 单报表，不出现凭空编造的目标百分比，且安全审查排期与系统读取权限申请均放在启动前窗口。

### 3.4 30 天激活节奏参考

下面流程按教科书第 4 章 4.4 配色与方向绘制，用于在评审会上核对节奏先后顺序（对照在线交互演练（`/lab/#screen-4` 第 4 屏）的排序交互）：

```mermaid
flowchart TD
    A["启动前窗口（基线落档 / 权限申请 / 安全审查）"] --> B["每周同步：卓越中心（CoE）"]
    B --> C["答疑时间（Office Hours）"]
    B --> D["第 30 天成果展示会（Showcase）"]
    C --> D
    D --> E["撤场移交（种子用户 / 运行手册 / 评测套件）"]
    classDef person fill:#FFD6E0,stroke:#D9738F,color:#3A2A30
    classDef step fill:#CDE7FB,stroke:#5A9BD5,color:#1F2D3A
    classDef data fill:#CFEEDD,stroke:#4FA67A,color:#1E3328
    classDef gate fill:#FFF1B8,stroke:#D4A72C,color:#3A3218
    class A data
    class B step
    class C person
    class D gate
    class E step
```

## 4 让反例变红

没有基线数据，ROI 计算就没有分母；脚本必须对“0 条记录”或“文件缺失”严格判红，绝不能空跑通过。本节**全程在 `$env:TEMP` 临时副本中造反例，绝不改动原沙盒 `data/baseline_tickets_200.csv`**。

### 4.1 反例一：清空基线 CSV（仅保留表头，0 条数据）触发退出码 `1`

读取表头前先检查是否命中；**如果没找到表头行，立刻停下并提示手动检查**，严禁静默写出空文件造成误判。

```powershell
Set-Location $lab
$tmpExp4 = Join-Path $env:TEMP "fde-exp4-neg"
if (Test-Path $tmpExp4) { Remove-Item -Recurse -Force $tmpExp4 }
New-Item -ItemType Directory -Path $tmpExp4 | Out-Null
$header = (Get-Content -Encoding UTF8 "data\baseline_tickets_200.csv" -TotalCount 1)
if (-not $header -or -not $header.Contains("ticket_id")) { Write-Host "没找到基线表头行，请停下并手动检查 data\baseline_tickets_200.csv"; exit 1 }
$emptyCsv = Join-Path $tmpExp4 "baseline_empty.csv"
[IO.File]::WriteAllText($emptyCsv, $header + "`n", (New-Object Text.UTF8Encoding $false))
python runner\eval_runner.py baseline --file $emptyCsv
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：脚本识别到 0 条记录，向标准错误输出 `[FAIL] 基线数据为空（0 条记录），无法计算基线指标，判 FAIL` 并返回 `EXIT_CODE=1`（下方路径中的本机临时目录以 `<临时目录>` 占位展示）。若打印“没找到基线表头行，请停下并手动检查”，说明源文件异常，停下核对后再继续。

```text
[FAIL] 基线数据为空（0 条记录），无法计算基线指标，判 FAIL：<临时目录>\fde-exp4-neg\baseline_empty.csv
EXIT_CODE=1
```

### 4.2 反例二：指定不存在的基线文件触发退出码 `1`

```powershell
Set-Location $lab
python runner\eval_runner.py baseline --file "data\not_exist_baseline.csv"
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：输出 `[FAIL] 未找到基线工单文件` 并返回 `EXIT_CODE=1`。

```text
[FAIL] 未找到基线工单文件：<你的沙盒路径>\data\not_exist_baseline.csv（请检查路径或通过 --file 指定）
EXIT_CODE=1
```

**恢复方法**：清理 `$env:TEMP\fde-exp4-neg` 临时目录，并重跑一次默认 `baseline` 命令确认原沙盒 200 单数据完好无损。

```powershell
Set-Location $lab
$tmpExp4 = Join-Path $env:TEMP "fde-exp4-neg"
if (Test-Path $tmpExp4) { Remove-Item -Recurse -Force $tmpExp4 }
python runner\eval_runner.py baseline
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：恢复输出 `总单量 : 200 单` 与 8 类工单明细，末行 `EXIT_CODE=0`。

```text
总单量         : 200 单
EXIT_CODE=0
```

## 5 记录模板

将下面空白模板复制保存为你的《交付计划包（Delivery Plan Pack）》草稿与实验记录，填入本次实跑证据（不含讲师参考答案）：

```text
# 实验 4 试点设计与30天激活 · 交付计划包草稿（学员记录）

- 学员 / 日期：
- 对照材料：data/baseline_tickets_200.csv / [在线演练第 4 屏](/lab/#screen-4)

## 一、用例筛选表摘要（衔接实验 1）
- 主立项用例 ID 与名称：
- 为何属于结构性收益（而非仅边际收益）：

## 二、试点设计书
- 首批团队：
- 切出的子流程范围：
- 排除的高风险红线类：
- 试点周期与第 30 天要回答的问题（继续 / 调整 / 停止判据）：

## 三、ROI 计分卡（基线源自 eval_runner.py baseline 200 单实跑）
| 指标 | 开工前基线（来源） | 目标值（注明已锁定或起点目标） | 测量方法 / 口径 | 证据来源 |
|---|---|---|---|---|
| 总单量 | | | | |
| 平均单件处理时长 | | | | |
| 分派准确率 | | | | |
| 一次解决率 | | | | |
| 人工复核比例 | | | | |
| 超24h积压率 | | | | |

## 四、30 天激活节奏与过渡设计
- 启动前窗口（准备度检查 / 权限申请 / 安全审查排期）：
- 每周卓越中心（CoE）同步与答疑时间（Office Hours）：
- 第 30 天成果展示会（Showcase）：
- 监督使用 → 委托给智能体的证据门槛：
- 退回监督的可判定事实条件：

## 五、种子用户（Champions）赋能与撤场移交清单
- 种子用户识别对象（业务负责人 / 业务专家 / 技术负责人 / 一线使用者）：
- 移交维护清单：运行手册（Runbook） / 评测套件 / 项目规则文件 / 可复用配置与插件
- 各件维护人与更新频率：

## 六、反例变红与恢复记录
- 反例一（空基线 CSV）关键行与退出码：
- 反例二（缺失基线文件）关键行与退出码：
- 恢复后默认 baseline 总单量与退出码：
```

## 6 收尾与清理

本实验不启动常驻后台服务，也没有打开本地端口。只需确认临时反例目录 `$env:TEMP\fde-exp4-neg` 已清除，且原沙盒 `data/baseline_tickets_200.csv` 仍保留 `201` 行（后续实验 5–6 还要继续复用 `$HOME\fde-ticket-sandbox`）。

```powershell
Set-Location $lab
Test-Path (Join-Path $env:TEMP "fde-exp4-neg")
(Get-Content -Encoding UTF8 "data\baseline_tickets_200.csv").Count
```

期望看到：第一行输出 `False`，第二行输出 `201`。

```text
False
201
```

保留 `$HOME\fde-ticket-sandbox` 目录，直接进入实验 5。

## 进阶

需要把 200 单基线导出为结构化 JSON 供评审会归档或自动化表格读取时，可使用 `baseline` 子命令自带的 `--out` 参数导出到 `$env:TEMP`（不弄脏沙盒目录）。

```powershell
Set-Location $lab
python runner\eval_runner.py baseline --out (Join-Path $env:TEMP "baseline_report.json")
```

本步未实跑（可选导出动作；执行后会在临时目录生成含总体指标与 8 类明细的 `baseline_report.json`，无需使用 `>` 重定向）。
