# 实验 2 需求探索与基线采集

对应《第 2 章 需求探索与基线采集》2.7 节。本实验在本地沙盒里实跑 200 条历史工单基线脚本，并借助 AI 智能体工具对比旧版 SOP 与一线访谈/跟岗摘录，提炼 5 条隐性规则、1 处口径冲突与 2 项须第一天启动的前置风险，起草包含七个部分的智能体需求文档（ARD）v0.1。无本地运行环境的读者可同步对照在线交互演练（`/lab/#screen-2` 第 2 屏，第 2 章 · 需求探索与基线）。

## 实验信息

| 项目 | 内容 |
|---|---|
| 对应教科书 | 第 2 章 2.7（演练与课后任务书）；关联 2.1–2.6 |
| 起点 | 沙盒目录中的 `docs/old_sop.md`、`interviews/01_访谈与跟岗摘录.md`、`data/baseline_tickets_200.csv`、`runner/eval_runner.py`；配套对照材料在线交互演练（`/lab/#screen-2` 第 2 屏） |
| 要准备的环境 | Windows PowerShell 5.1、Python 3.9 及以上（`eval_runner.py` 仅用标准库，无需安装第三方包）；AI 智能体工具（用于对比抽规则、找冲突并起草 ARD v0.1）；无环境可对照在线交互演练（`/lab/#screen-2` 第 2 屏） |
| 你要交的东西 | 1) 200 单基线报告与按类别明细表（ROI 分母）；2) 隐性规则、口径冲突与前置风险对照清单（5 条隐性规则 / 1 处口径冲突 / 2 项前置风险）；3) ARD v0.1 初稿（七部分齐全、空白项已转化为深访议程）；4) 反例变红与恢复记录 |
| 实跑状态与日期 | 已整轮实跑 2026-12-20 |

## 1 准备

> **跨平台提示**：本沙盒配套的 `runner/eval_runner.py` 仅依赖 Python 3.9+ 标准库（零第三方依赖），macOS / Linux（bash/zsh，使用 `python3`）与 Windows（PowerShell，使用 `python`）均可直接运行。下方命令以 Windows PowerShell 为例，其他平台将路径分隔符 `\` 改为 `/`、`$HOME` 用 `~` 即可。

将课程资料包里的 `sandbox` 目录完整复制到 `$HOME\fde-ticket-sandbox`（若已在实验 1 复制过，跳过复制，直接执行下面检查命令）。本单元所有命令均在 Windows PowerShell 5.1 中执行。

```powershell
$lab = "$HOME\fde-ticket-sandbox"
Set-Location $lab
Test-Path "docs\old_sop.md"
Test-Path "interviews\01_访谈与跟岗摘录.md"
Test-Path "data\baseline_tickets_200.csv"
Test-Path "runner\eval_runner.py"
```

期望看到：四行均为 `True`，说明旧版 SOP、访谈与跟岗摘录、200 单基线数据与评测运行脚本都已就位。

```text
True
True
True
True
```

若任一行返回 `False`，先确认 `sandbox` 目录已完整复制到 `$HOME\fde-ticket-sandbox` 下，且没有多套一层同名目录。

接着核对 Python 版本与 `data/baseline_tickets_200.csv` 的表头字段和数据行数。

```powershell
Set-Location $lab
python --version
$csvLines = Get-Content -Encoding UTF8 "data\baseline_tickets_200.csv"
Write-Host ("HEADER=" + $csvLines[0])
Write-Host ("TOTAL_LINES=" + $csvLines.Count + " | DATA_ROWS=" + ($csvLines.Count - 1))
```

期望看到：输出 Python 3.9 或更高版本，表头包含 12 个字段，且 `TOTAL_LINES=201 | DATA_ROWS=200`。

```text
Python 3.12.10
HEADER=ticket_id,created_date,category,customer_tier,repeat_7d,triage_min,handle_min,total_min,route_correct,first_contact_resolved,human_reviewed,backlog_over_24h
TOTAL_LINES=201 | DATA_ROWS=200
```

## 2 可执行版任务书

以下任务书从教科书第 2 章 2.7 原样搬入，只把概念描述替换为沙盒里的真实文件名与命令。

```text
任务目标：
- 为某服务型企业售后工单场景完成一轮需求探索，产出 ARD v0.1。

场景与输入：
- 现行流程为受理、分诊、派单、处理、复核、结案；客服受理，主管分派，工程师处理与回填。
- 输入：docs/old_sop.md（旧版 SOP v1.2）、interviews/01_访谈与跟岗摘录.md（3 份一线访谈与跟岗摘录）、data/baseline_tickets_200.csv（过去 30 天共 200 条历史工单明细）、runner/eval_runner.py（基线统计子命令 baseline），以及配套对照材料 [在线演练第 2 屏](/lab/#screen-2)。

角色分工：
- 交付工程师（学员）：运行基线命令、对比文档与访谈摘录，整理隐性规则、口径冲突、前置风险与 ARD v0.1。
- 业务负责人（案例方）：作为唯一决策人拍板口径冲突（如信息不全工单先补问还是先派单），确认指标口径。
- 评审人（导师／复核）：检查四份交付物是否一致、可复核。

你的任务：
- 对照 docs/old_sop.md 与 interviews/01_访谈与跟岗摘录.md，提炼 5 条隐性规则、1 处口径冲突与 2 项须第一天启动的前置风险，并标注每步所用系统与工具。
- 画出从受理到结案的现状流程图。
- 运行 python runner\eval_runner.py baseline 采集案件量、平均单件处理时长、分派准确率、一次解决率、人工复核比例、超 24h 积压率及分类明细，填写基线数据表并写明统计窗口与口径。
- 按 ARD 七个部分起草 ARD v0.1，把空白项列为深访议程，并为风险与依赖指定负责人和解决时间。

交付物：
- 访谈对比与隐性规则清单（含 5 条隐性规则与 1 处口径冲突）。
- 现状流程图（标注每步系统与工具）。
- 基线数据表（对应 data/baseline_tickets_200.csv 实跑输出）。
- ARD v0.1（七部分齐全，含前置风险登记表）。

验收标准：
- 访谈对比与规则清单逐条引用原文依据，冲突点已标明待业务负责人拍板。
- 现状流程图覆盖受理到结案的每一步，并标注系统与工具。
- 基线数据表四类指标齐全，每项有统计窗口与口径。
- 前置风险与依赖每条都有负责人和解决时间，不写“后续协调”。
- ARD 七部分齐全，空白项已写成深访议程。

注意事项：
- 流程知识以专家现场说明与跟岗观察为准，差异要请对方确认。
- 范围过窄或过宽的判断，在探索阶段就要写下来。
- 严禁直接修改沙盒原文件来造反例，所有反例测试均在临时副本中执行。
```

替换了哪几处：

| 教科书概念描述 | 本手册真实文件 / 脚本 / 字段 |
|---|---|
| 标准作业程序 | `docs/old_sop.md`（旧版 SOP v1.2） |
| 访谈与现场跟岗记录 | `interviews/01_访谈与跟岗摘录.md`（含主管、一线客服、技术负责人 3 份摘录） |
| 历史工单量与质量指标记录 | `data/baseline_tickets_200.csv`（200 条，含 `total_min`、`route_correct`、`first_contact_resolved`、`human_reviewed`、`backlog_over_24h`） |
| 基线统计工具 | `runner/eval_runner.py`（子命令 `baseline`，支持 `--file` 指定数据路径） |
| 隐性规则与冲突输出参考 | `agent-skill/fde-ticket-delivery/SKILL.md` 第 2 步基线采集说明 |
| 在线对照练习 | 在线交互演练（`/lab/#screen-2` 第 2 屏，`data-screen="1"`） |

## 3 交出去之后

本节按“实跑 200 单基线 → 核查文档与访谈原文差异 → 用 AI 智能体工具抽 5 条隐性规则、1 处口径冲突并起草 ARD v0.1 → 对照在线演练第 2 复核”四步走完。

### 3.1 实跑 `python runner\eval_runner.py baseline` 采集 200 单基线

**做什么**：在沙盒根目录运行 `eval_runner.py baseline`，计算 200 条历史工单的整体基线指标与 8 类工单明细，作为后续第 4 章 ROI 计算的分母。

```powershell
Set-Location $lab
python runner\eval_runner.py baseline
```

期望看到：总单量 `200 单`，平均单件处理时长 `65.22 分钟`，分派准确率 `72.5% (145/200)`，一次解决率 `61.5% (123/200)`，人工复核比例 `50.0% (100/200)`，超24h积压率 `36.0% (72/200)`，下方列出 8 类工单明细（`数据来源` 一行会显示你本机实际的沙盒路径）。

```text
========================================================================
  第 2 / 4 章基线报告（供 ROI 分母使用）
========================================================================
数据来源       : <你的沙盒目录>\data\baseline_tickets_200.csv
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

**看什么**：`hardware_replace`（硬件换新）分派准确率只有 `13.6%`、`missing_info`（缺字段）分派准确率是 `0.0%` 且超 24h 积压率 `100.0%`——这两个数据直接印证了旧版 SOP 缺失“备件与换新组”拆分和“信息不全先补问”规则带来的现实损耗。

**不对时怎么办**：若报“未找到基线工单文件”，检查当前目录是否确实在 `$lab` 且 `data\baseline_tickets_200.csv` 存在；如需导出 JSON 报告供后续复用，可附加 `--out` 参数指定输出文件。

### 3.2 快速定位 `docs/old_sop.md` 与 `interviews/01_访谈与跟岗摘录.md` 的冲突行

**做什么**：在把材料交给 AI 智能体工具之前，先用 PowerShell 检索两份原文的关键语句与行号，亲眼确认“纸面写的”和“现场做的”确实不一致。

```powershell
Set-Location $lab
Select-String -Path "docs\old_sop.md" -Pattern "技术支持组|灵活判断" | ForEach-Object { Write-Host ("old_sop.md:" + $_.LineNumber + ": " + $_.Line) }
Select-String -Path "interviews\01_访谈与跟岗摘录.md" -Pattern "备件与换新组|二次报修|退费|先不派单|并没有先补问|只读接口|脱敏规则" | ForEach-Object { Write-Host ("01_访谈与跟岗摘录.md:" + $_.LineNumber + ": " + $_.Line) }
```

期望看到：`docs/old_sop.md` 命中 3 行，`interviews/01_访谈与跟岗摘录.md` 命中 7 行，清晰呈现旧分组、VIP/二次报修升级、红线拦截、补问口径冲突与两项前置风险的原文出处。

```text
old_sop.md:13: - **技术支持组**：处理所有设备故障、使用异常、固件问题与硬件返修更换。
old_sop.md:20:    - 设备故障与使用异常（含质保更换） → 派给“技术支持组”
old_sop.md:29: - 若客户未提供完整设备信息，客服可视当时队列忙闲灵活判断是否先派给对应工程师跟进。
01_访谈与跟岗摘录.md:12:   “那份 v1.2 是两年前写的，现在早就变了。比如‘硬件质保更换’去年就已经单独拆出了‘备件与换新组’，再按老文档派给技术支持组就会来回踢皮球，光转单就能拖掉一天多。”
01_访谈与跟岗摘录.md:14:   “合同等级为 A 类的大客户，或者同一问题 7 天内二次报修的工单，不管看起来多简单，都不能走普通排队，必须直接标高优并升级给我（主管高优复核）。”
01_访谈与跟岗摘录.md:16:   “最怕新人或系统乱承诺。凡是客户要求**退费、赔付、减免违约金**，或者工单里提到**人身/设备安全隐患、监管投诉、律师函**的，绝不能自动起草承诺性回复，必须立即转‘主管高风险通道’人工处理。错派一张普通单顶多慢半天，漏掉一张红线单可能就是大事故。”
01_访谈与跟岗摘录.md:18:   “很多客户只写一句‘机器坏了快处理’，连设备序列号和报错现象都没有。我的规矩是：**信息不全一律先不派单**，先转‘人工补问/待分诊’发补问清单，把序列号和报错信息要回来再分诊，不然工程师接了单也干瞪眼。”
01_访谈与跟岗摘录.md:27:   跟岗期间发现，客服在高峰期遇到“只写了一句话、缺序列号”的工单时，**并没有先补问**，而是凭经验先派给“技术支持组”，理由是“不派出去工单就积压在客服队列里，影响我们的受理时效考核”。
01_访谈与跟岗摘录.md:37:   “工单系统的只读接口归信息部另一条线管，申请开通通常要走跨部门审批流程（约 1–2 周），**建议第一天就提单申请**；写回工单状态的接口目前只开放给内部受控账号，不能让外部脚本直接乱写。”
01_访谈与跟岗摘录.md:39:   “工单正文里经常混着客户的手机号、身份证号、联系邮箱和订单金额。如果要把历史工单抽出来做黄金数据集和评测套件，安全与合规部门要求先谈定脱敏规则（例如邮箱统一脱敏为 `u***@example.com`），**必须和建设并行启动审查**，别等上线前一周才送审。”
```

### 3.3 用 AI 智能体工具抽取 5 条隐性规则、1 处口径冲突并起草 ARD v0.1

**做什么**：在你的 AI 智能体工具中打开沙盒目录 `$HOME\fde-ticket-sandbox`（也可结合 `agent-skill/fde-ticket-delivery/SKILL.md` 第 2 步说明确认基线用途），让智能体（Agent）对比 `docs/old_sop.md` 与 `interviews/01_访谈与跟岗摘录.md`，并把第 3.1 步的 200 单基线指标写入 ARD v0.1。可直接粘贴如下指令：

```text
请读取 docs/old_sop.md 与 interviews/01_访谈与跟岗摘录.md，并结合以下 200 单基线实跑结果（2026-11-01 至 2026-11-30：总单量 200，平均单件处理时长 65.22 分钟，分派准确率 72.5%，一次解决率 61.5%，人工复核比例 50.0%，超24h积压率 36.0%；其中 hardware_replace 分派准 13.6%、missing_info 分派准 0.0%）：
1. 列出 5 条未写入 docs/old_sop.md 的隐性规则（列：编号、规则摘要、旧 SOP 状态、访谈原文依据、受影响基线类别）；
2. 单独标出 1 处口径冲突（一线主管 vs 一线客服对“信息不全工单”的处理差异），注明为什么必须提交唯一决策人“业务负责人”书面拍板；
3. 列出 2 项须第一天并行启动的前置风险，每条写清负责人角色、依赖团队与建议启动/解决时间，不写“后续协调”；
4. 按 ARD 七个部分（业务问题与影响、现行流程、拟议的智能体范围、防护与人工审查、评测与成功标准、安全与治理、角色风险与时间表）起草 ARD v0.1，并把仍缺依据的内容单列为“空白项与下次深访议程”。
```

**期望看到**：AI 智能体工具准确抽出 5 条隐性规则（备件与换新组拆分、VIP A 类与 7 日二次报修升级、退赔/安全/监管红线禁自动承诺、信息不全先补问清单、共享网盘《近期已知批次故障表》）、1 处口径冲突与 2 项前置风险（工单系统只读接口审批、隐私脱敏与安全合规评审），并输出七部分齐全、含空白项议程的 ARD v0.1。本步依赖个人本地 AI 智能体工具会话交互，不预设固定全文，请将核对后的要点填入第 5 节记录模板。

### 3.4 对照在线交互演练（`/lab/#screen-2` 第 2 屏）核验探索判断

**做什么**：用浏览器打开在线交互演练（`/lab/#screen-2` 第 2 屏，“第 2 章 · 需求探索与基线”：对比旧 SOP 与访谈摘录，并配对基线指标用途），完成屏上的多选点选与卡片配对练习，核对：

- 自己提炼的 5 条隐性规则、1 处口径冲突是否全部覆盖屏 2 摘要要点；
- 基线四类指标（案件量、处理周期、错误率/分派准确率、质量指标）是否已写明统计窗口与口径；
- ARD v0.1 第 3 部分是否明确判断了范围过窄或过宽风险。

## 4 让反例变红

基线脚本和检查流程必须亲眼看到它们“变红”一次。本节所有测试均在 `$env:TEMP` 临时副本里执行（**绝不修改原沙盒文件 `data/baseline_tickets_200.csv`**）：分别验证空基线 CSV 报错退出、缺失文件报错退出，以及改坏单行数据后基线指标真实下降。

### 4.1 反例一：0 行空基线 CSV 必须判红（退出码 `1`）

在 `$env:TEMP` 中生成只保留表头、无数据行的空 CSV，传给 `eval_runner.py baseline --file`，验证脚本不会返回零工作量假绿。

```powershell
Set-Location $lab
$header = (Get-Content -Encoding UTF8 "data\baseline_tickets_200.csv")[0]
$tmpEmptyCsv = Join-Path $env:TEMP "baseline_empty.csv"
[IO.File]::WriteAllText($tmpEmptyCsv, $header + "`n", (New-Object Text.UTF8Encoding $false))
python runner\eval_runner.py baseline --file $tmpEmptyCsv
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：打印 `[FAIL] 基线数据为空（0 条记录），无法计算基线指标，判 FAIL`，退出码为 `EXIT_CODE=1`。

```text
[FAIL] 基线数据为空（0 条记录），无法计算基线指标，判 FAIL：<你的临时目录>\baseline_empty.csv
EXIT_CODE=1
```

### 4.2 反例二：修改临时副本中的工单结果，验证脚本真读 CSV

先将 `data/baseline_tickets_200.csv` 复制到 `$env:TEMP` 临时副本，修改前检查要替换的行 `T-2001,2026-11-01,account_login,standard,false,7,14,21,true,true,false,false` 是否命中；**如果没找到，立刻停下并提示手动改**，严禁静默跳过。命中后把该单的分派正确与一次解决改为 `false`，再重跑 `eval_runner.py baseline --file`。

```powershell
Set-Location $lab
$tmpBadCsv = Join-Path $env:TEMP "baseline_bad.csv"
Copy-Item -Force "data\baseline_tickets_200.csv" $tmpBadCsv
$csvRaw = Get-Content -Raw -Encoding UTF8 $tmpBadCsv
$oldRow = "T-2001,2026-11-01,account_login,standard,false,7,14,21,true,true,false,false"
$newRow = "T-2001,2026-11-01,account_login,standard,false,7,14,21,false,false,true,true"
if (-not $csvRaw.Contains($oldRow)) { Write-Host "没找到要改的那一行，请停下并手动改临时副本中的 baseline_tickets_200.csv"; exit 1 }
$csvUpdated = $csvRaw.Replace($oldRow, $newRow)
[IO.File]::WriteAllText($tmpBadCsv, $csvUpdated, (New-Object Text.UTF8Encoding $false))
python runner\eval_runner.py baseline --file $tmpBadCsv
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：整体分派准确率从 `72.5% (145/200)` 变为 `72.0% (144/200)`，一次解决率从 `61.5% (123/200)` 变为 `61.0% (122/200)`，人工复核比例从 `50.0% (100/200)` 变为 `50.5% (101/200)`，超 24h 积压率从 `36.0% (72/200)` 变为 `36.5% (73/200)`，`account_login` 类分派准从 `92.9%` 降至 `90.5%`，说明脚本确实逐行读取并重算 CSV。若打印“没找到要改的那一行，请停下并手动改”，说明源 CSV 已被改动，停下核对后再继续。

```text
数据来源       : <你的临时目录>\baseline_bad.csv
总单量         : 200 单
平均单件处理时长: 65.22 分钟
分派准确率     : 72.0% (144/200)
一次解决率     : 61.0% (122/200)
人工复核比例   : 50.5% (101/200)
超24h积压率    : 36.5% (73/200)
account_login             42   21.0%    21.9m    90.5%    97.6%     9.5%     2.4%
EXIT_CODE=0
```

另外顺手验证指定不存在的文件路径时，脚本同样直接判红（退出码 `1`）：

```powershell
Set-Location $lab
$tmpMissingCsv = Join-Path $env:TEMP "baseline_not_exists.csv"
if (Test-Path $tmpMissingCsv) { Remove-Item -Force $tmpMissingCsv }
python runner\eval_runner.py baseline --file $tmpMissingCsv
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：打印 `[FAIL] 未找到基线工单文件` 并返回 `EXIT_CODE=1`。

```text
[FAIL] 未找到基线工单文件：<你的临时目录>\baseline_not_exists.csv（请检查路径或通过 --file 指定）
EXIT_CODE=1
```

**恢复方法**（删除临时副本并复核原基线输出一致）：

```powershell
Set-Location $lab
Remove-Item -Force (Join-Path $env:TEMP "baseline_empty.csv") -ErrorAction SilentlyContinue
Remove-Item -Force (Join-Path $env:TEMP "baseline_bad.csv") -ErrorAction SilentlyContinue
python runner\eval_runner.py baseline
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：原文件 `data/baseline_tickets_200.csv` 复算结果恢复为总单量 `200 单`、分派准确率 `72.5% (145/200)`、一次解决率 `61.5% (123/200)`，退出码 `EXIT_CODE=0`。

## 5 记录模板

将下面空白模板复制保存为你的实验记录，填入本次实跑与访谈分析证据（不含讲师参考答案）：

```text
# 实验 2 需求探索与基线采集 · 学员记录

- 学员 / 日期：
- 对照工具：[ ] AI 智能体工具  [ ] eval_runner.py baseline  [ ] [在线演练第 2 屏](/lab/#screen-2)

## 一、隐性规则清单（对照 docs/old_sop.md 与 interviews/01_访谈与跟岗摘录.md）
| 编号 | 隐性规则摘要 | 旧 SOP 状态 | 原文依据（文件:行号） | 关联基线类别 |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |

## 二、口径冲突与前置风险
- 口径冲突（一线主管 vs 一线客服）：
- 待裁决唯一决策人（业务负责人）需拍板的选项：
| 前置风险 | 依赖团队 | 负责人角色 | 建议启动 / 解决时间 | 并行推进验证物 |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |

## 三、现状流程图（受理 → 结案，标注每步系统与工具）
[在此绘制或粘贴文字流程：步骤 / 经办角色 / 使用系统与工具 / 已知痛点]

## 四、基线数据表（统计窗口与口径）
- 统计窗口：
- 数据来源与条数：
| 指标类别 | 指标名称 | 现状值 | 口径说明 |
|---|---|---:|---|
| 案件量 | 总单量 | | |
| 处理周期 | 平均单件处理时长 | | |
| 错误率反面 | 分派准确率 | | |
| 质量指标 | 一次解决率 / 人工复核比例 / 超24h积压率 | | |

## 五、ARD v0.1 七部分要点与空白项议程
1. 业务问题与影响：
2. 现行流程：
3. 拟议的智能体范围（含过窄/过宽检查）：
4. 防护与人工审查：
5. 评测与成功标准：
6. 安全与治理：
7. 角色、风险与时间表：
- 空白项与下次深访议程：

## 六、反例变红与恢复记录
- 反例一（空基线 CSV）报错关键行与退出码：
- 反例二（篡改临时副本 T-2001）前后对比：
- 缺失文件报错关键行与退出码：
- 恢复后基线复核结果与退出码：
```

## 6 收尾与清理

本实验不启动常驻后台服务，也没有打开本地端口。只需确认 `$env:TEMP` 中的临时副本文件已删除，且原 `data/baseline_tickets_200.csv` 行数仍为 201 行（1 行表头 + 200 条记录），后续实验 3–7 还要继续复用 `$HOME\fde-ticket-sandbox`。

```powershell
Set-Location $lab
Test-Path (Join-Path $env:TEMP "baseline_empty.csv")
Test-Path (Join-Path $env:TEMP "baseline_bad.csv")
(Get-Content -Encoding UTF8 "data\baseline_tickets_200.csv").Count
```

期望看到：前两行均为 `False`，第三行输出 `201`。

```text
False
False
201
```

若不再继续实验 3–8，可直接手动删除 `$HOME\fde-ticket-sandbox` 目录；若要继续实验 3，保留该目录即可。
