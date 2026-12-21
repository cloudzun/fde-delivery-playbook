# 实验 1 用例筛选与立项

对应《第 1 章 用例筛选与立项》1.7 节。本实验在本地沙盒里读取 5 个候选需求的结构化数据，按“先排除非智能体（Agent）解法 → 双维检核智能体形态 → 核查开工准备度 → 用四条标准分流去向”的顺序完成立项筛选，形成有证据、有去向的《用例筛选表》。无本地运行环境的读者可同步对照在线交互演练（`/lab/#screen-1` 第 1 屏，第 1 章 · 立项分流），线下小组研讨请配合 `docs/offline-cards/workshop-cards.md` 卡片 1（四象限贴纸与去向辩论）。

## 实验信息

| 项目 | 内容 |
|---|---|
| 对应教科书 | 第 1 章 1.7（演练与课后任务书）；关联 1.1–1.6 |
| 起点 | 沙盒目录中的 `data/use_cases_candidates.json`、`docs/old_sop.md`；配套对照材料在线交互演练（`/lab/#screen-1` 第 1 屏）、`docs/offline-cards/workshop-cards.md` 卡片 1 |
| 要准备的环境 | Windows PowerShell 5.1、Python 3.9 及以上（仅用于统一环境检查，本实验数据校验可直接使用 PowerShell 原生命令）；AI 智能体工具（用于 5 个候选需求分流与理由核查）；无环境可对照在线交互演练（`/lab/#screen-1` 第 1 屏） |
| 你要交的东西 | 1) 5 个候选需求的分流结果表（《用例筛选表》）；2) 区分结构性收益与边际收益的立项说明；3) 候选需求 `UC-01` 的准备度缺口补齐清单（含责任人与启动时机）；4) 反例变红与恢复记录 |
| 实跑状态与日期 | 已整轮实跑 2026-12-20 |

## 1 准备

> **跨平台提示**：本沙盒配套的 `runner/eval_runner.py` 仅依赖 Python 3.9+ 标准库（零第三方依赖），macOS / Linux（bash/zsh，使用 `python3`）与 Windows（PowerShell，使用 `python`）均可直接运行。下方命令以 Windows PowerShell 为例，其他平台将路径分隔符 `\` 改为 `/`、`$HOME` 用 `~` 即可。

将课程资料包里的 `sandbox` 目录完整复制到 `$HOME\fde-ticket-sandbox`（若已复制过，跳过复制，直接执行下面检查命令）。本单元所有命令均在 Windows PowerShell 5.1 中执行。

```powershell
$lab = "$HOME\fde-ticket-sandbox"
Set-Location $lab
Test-Path "data\use_cases_candidates.json"
Test-Path "docs\old_sop.md"
(Get-Item "data\use_cases_candidates.json").Length
```

期望看到：前两行均为 `True`，第三行输出文件字节数 `7888`，说明候选需求筛选数据与旧版 SOP 已就位。

```text
True
True
7888
```

若任一行返回 `False`，先确认 `sandbox` 目录已完整复制到 `$HOME\fde-ticket-sandbox` 下，且没有多套一层同名目录。

接着核对 Python 版本（后续实验 2–7 共用同一沙盒环境）并确认 `data/use_cases_candidates.json` 为可解析 UTF-8 JSON、包含 5 条候选记录。

```powershell
Set-Location $lab
python --version
$data = Get-Content -Raw -Encoding UTF8 "data\use_cases_candidates.json" | ConvertFrom-Json
Write-Host ("TOTAL_CANDIDATES=" + $data.candidates.Count)
```

期望看到：输出 Python 3.9 或更高版本，且 `TOTAL_CANDIDATES=5`。

```text
Python 3.12.10
TOTAL_CANDIDATES=5
```

## 2 可执行版任务书

以下任务书从教科书第 1 章 1.7 原样搬入，只把概念描述替换为沙盒里的真实文件名、字段名与配套对照材料。

```text
任务目标：
- 为某服务型企业售后工单场景完成用例筛选，形成《用例筛选表》。

场景与输入：
- 现行流程为受理、分诊、派单、处理、复核、结案；候选需求保存在 data/use_cases_candidates.json（共 5 项：UC-01 至 UC-05）。
- 输入：候选需求清单 data/use_cases_candidates.json（含 non_agent_exclusion、agent_shape_check、scores、readiness_gaps、disposition、disposition_code、rationale 字段）、旧版流程说明 docs/old_sop.md，以及配套对照材料 [在线演练第 1 屏](/lab/#screen-1)与 docs/offline-cards/workshop-cards.md 卡片 1。

角色分工：
- 交付工程师（学员）：完成非智能体排除、形态检核、准备度缺口盘点与《用例筛选表》，给出每个用例的去向与理由。
- 业务负责人（案例方）：确认候选需求、业务约束、指标口径与资源约束。
- 评审人（导师／复核）：按四条筛选标准与准备度五类条件检查，指出证据缺口与应改的去向。

你的任务：
- 先对 data/use_cases_candidates.json 中的 5 个候选需求逐一排除现有工具与更简单的解法，核对 non_agent_exclusion 三项布尔字段并记录排除理由。
- 逐项检查技术面与商业面评分（scores）及智能体形态（agent_shape_check），将 5 个候选落到技术面、商业面双轴位置（可结合卡片 1 大白纸四象限贴纸演练）。
- 对照五类开工准备度条件列出 readiness_gaps 缺口，用四条筛选标准（任务体量、复杂度、可衡量性、团队就绪度）判断是否进入试点候选。
- 使用 AI 智能体工具输出 5 个候选需求分流表与理由，对照[在线演练第 1 屏](/lab/#screen-1)核验分流逻辑，为延后或含缺口项附补齐清单。

交付物：
- 《用例筛选表》：覆盖 UC-01 至 UC-05 的两道检核结果、四象限位置、准备度缺口、去向与理由。

验收标准：
- 5 个候选需求都有明确的去向，理由能追到 data/use_cases_candidates.json 的具体检核字段。
- “建”（pilot_agent）的候选通过两道检核，准备度缺口已关闭或已有确定日期；“延后”（defer_high_risk）的候选附有写清负责人与启动时机的补齐清单。
- 筛选表区分结构性收益与边际收益，不只写“效率更高”。

注意事项：
- 不能因为原型容易做，就跳过排除更简单解法这一步。
- 没有出处的数字不写进表；判断性结论要写明依据。
- 严禁直接修改沙盒原文件来造反例，所有反例测试均在临时副本中执行。
```

替换了哪几处：

| 教科书概念描述 | 本手册真实文件 / 字段 / 对照材料 |
|---|---|
| 候选场景清单 | `data/use_cases_candidates.json`（`candidates` 数组，共 5 条：`UC-01`–`UC-05`） |
| 排除更简单解法记录 | `non_agent_exclusion`（`can_solve_by_rules`、`can_solve_by_statistical_model`、`can_solve_by_single_llm_call`） |
| 智能体形态与两轴评分 | `agent_shape_check`、`scores`（`technical_feasibility`、`business_value`） |
| 开工准备度缺口 | `readiness_gaps` |
| 用例去向与理由 | `disposition`、`disposition_code`、`rationale` |
| 流程说明 | `docs/old_sop.md`（旧版 SOP v1.2） |
| 在线对照练习 | 在线交互演练（`/lab/#screen-1` 第 1 屏，`data-screen="0"`） |
| 线下讨论引导 | `docs/offline-cards/workshop-cards.md` 卡片 1（四象限贴纸与辩论步骤） |

## 3 交出去之后

本节按“解析 5 个候选需求核对排除标记 → 查看 `UC-01` 与 `UC-05` 准备度缺口 → 用 AI 智能体工具完成分流与说明 → 对照在线演练第 1 与线下卡片 1 复核”四步走完。

### 3.1 读取并校验 5 个候选需求的分流字段

**做什么**：在 PowerShell 中直接读取 `data/use_cases_candidates.json`，列出 `UC-01`–`UC-05` 的去向、双轴评分及三项非智能体排除布尔值，确认立项为 `pilot_agent` 的数量唯一。

```powershell
Set-Location $lab
$data = Get-Content -Raw -Encoding UTF8 "data\use_cases_candidates.json" | ConvertFrom-Json
$data.candidates | ForEach-Object {
  Write-Host ("{0} | {1} | {2} | {3} | tech={4} | biz={5} | rules={6} | stat={7} | single_llm={8}" -f $_.id, $_.name, $_.disposition_code, $_.disposition, $_.scores.technical_feasibility, $_.scores.business_value, $_.non_agent_exclusion.can_solve_by_rules, $_.non_agent_exclusion.can_solve_by_statistical_model, $_.non_agent_exclusion.can_solve_by_single_llm_call)
}
$pilots = @($data.candidates | Where-Object { $_.disposition_code -eq "pilot_agent" })
Write-Host ("PILOT_COUNT=" + $pilots.Count + " | PILOT_IDS=" + (($pilots | ForEach-Object { $_.id }) -join ","))
```

期望看到：列出全部 5 个候选需求，三项非智能体排除字段清晰可见，且 `PILOT_COUNT=1 | PILOT_IDS=UC-01`。

```text
UC-01 | 售后工单分诊与回复起草 | pilot_agent | 立项为智能体试点（首选） | tech=4.2 | biz=4.6 | rules=False | stat=False | single_llm=False
UC-02 | 月度工单量预测 | use_statistical_model | 改用统计预测模型（排除出智能体） | tech=4.5 | biz=3.5 | rules=False | stat=True | single_llm=False
UC-03 | 超时工单自动催办提醒 | use_deterministic_rule | 改用确定性规则引擎（排除出智能体） | tech=5.0 | biz=3.2 | rules=True | stat=False | single_llm=False
UC-04 | 合规条文一次性摘要 | use_single_llm_call | 改用单次大模型调用（排除出智能体） | tech=4.8 | biz=2.4 | rules=False | stat=False | single_llm=True
UC-05 | 跨系统全自动退赔打款 | defer_high_risk | 延后 / 暂不立项（高风险不可逆） | tech=1.8 | biz=4.0 | rules=False | stat=False | single_llm=False
PILOT_COUNT=1 | PILOT_IDS=UC-01
```

**不对时怎么办**：若报“无法将字符串转换为 JSON”或中文乱码，确认命令中带上 `-Encoding UTF8`，并确认 `data\use_cases_candidates.json` 未被用记事本等工具误存为 ANSI 编码。

### 3.2 提取 `UC-01` 与 `UC-05` 的形态建议与开工准备度缺口

**做什么**：查看两项非智能体排除全为 `False` 的需求（`UC-01` 与 `UC-05`），核对为什么只有 `UC-01` 进入试点、而 `UC-05` 必须延后暂不立项。

```powershell
Set-Location $lab
$data = Get-Content -Raw -Encoding UTF8 "data\use_cases_candidates.json" | ConvertFrom-Json
$data.candidates | Where-Object { $_.id -in @("UC-01", "UC-05") } | ForEach-Object {
  Write-Host ("[" + $_.id + "] " + $_.name + " => " + $_.disposition)
  Write-Host ("  建议形态: " + $_.agent_shape_check.recommended_shape)
  $_.readiness_gaps | ForEach-Object { Write-Host ("  缺口: " + $_) }
}
```

期望看到：输出 `UC-01` 的 3 条准备度缺口（只读接口审批、隐私脱敏与安全合规评审、缺字段先补问还是先派单口径拍板）以及 `UC-05` 的 3 条不可逆高风险缺口。

```text
[UC-01] 售后工单分诊与回复起草 => 立项为智能体试点（首选）
  建议形态: 受控分诊与草稿型智能体（Agent）+ 关键节点人工检查点
  缺口: 工单系统只读接口需跨部门审批开通（须第 1 天启动）
  缺口: 历史工单含手机号/邮箱/订单金额，需先完成脱敏与安全合规评审
  缺口: 需业务负责人书面拍板“信息不全工单先补问还是先派单”口径冲突
[UC-05] 跨系统全自动退赔打款 => 延后 / 暂不立项（高风险不可逆）
  建议形态: 当前禁止全自动；仅可延后至具备完善审批流后再评测辅助预审
  缺口: 资金打款属不可逆高风险动作，财务与法务严禁无人工审批自动执行
  缺口: 跨系统写接口权限未开放，风控与稽核规则尚未数字化
  缺口: 缺乏退赔争议历史判定标答与错误赔付兜底责任划分
```

**看什么**：`UC-01` 的技术可行性（4.2）与商业价值（4.6）双高，且存在可核查的准备度缺口；`UC-05` 虽然商业价值较高（4.0），但技术可行性仅 1.8 且涉及不可逆资金打款，必须归入延后项，并将其中的退赔识别拆入 `UC-01` 的人工拦截红线范围。

### 3.3 在 AI 智能体工具中完成 5 个候选需求分流并产出《用例筛选表》

**做什么**：在你的 AI 智能体工具中打开沙盒目录 `$HOME\fde-ticket-sandbox`，让智能体（Agent）基于 `data/use_cases_candidates.json` 与 `docs/old_sop.md` 执行 5 个候选需求分流。可直接粘贴如下指令：

```text
请读取当前目录下的 data/use_cases_candidates.json 与 docs/old_sop.md，按《第 1 章 用例筛选与立项》的顺序完成 5 个候选需求（UC-01 至 UC-05）分流：
1. 输出一张《用例筛选表》，列包括：编号、需求名称、非智能体排除结论（规则/统计/单次调用）、技术面与商业面评分、智能体形态、四条筛选标准判断、开工准备度缺口、最终去向与理由；
2. 专门说明 UC-01 为什么带来的是结构性收益而不只是边际收益；
3. 为 UC-01 列出第 1 天必须并行启动的准备度缺口补齐清单（含责任角色与预期验证物）；
4. 检查是否存在“规则或统计模型能写全却误标为智能体试点”的项，并说明理由。
所有结论必须能回查到 JSON 中的字段值，不得编造无出处的数字。
```

**期望看到**：AI 智能体工具依据 JSON 字段输出结构化 5 行分流表，明确仅将 `UC-01` 纳入智能体（Agent）试点，并将 `UC-02`–`UC-04` 分别排除至统计预测模型、确定性规则引擎、单次大模型调用，将 `UC-05` 归为高风险延后。本步依赖个人本地 AI 智能体工具会话交互，不预设固定文本输出，请把生成的表格摘要粘贴进第 5 节记录模板。

### 3.4 对照在线交互演练（`/lab/#screen-1` 第 1 屏）与线下讨论引导卡卡片 1

**做什么**：用浏览器直接打开沙盒同级课程包里的在线交互演练（`/lab/#screen-1` 第 1 屏，“第 1 章 · 立项分流”：把 5 个候选需求拖放到正确去向），独立完成一次拖放归类，核对是否与第 3.3 步的 AI 智能体工具分流结果一致。

若开展线下小组研讨，同时分发 `docs/offline-cards/workshop-cards.md` 的**卡片 1**（5 个需求去向辩论与大白纸四象限贴纸）：

- 卡片 1 的 `R1`–`R5` 一一对应 `data/use_cases_candidates.json` 中的 `UC-01`–`UC-05`；
- 先每人独立写下象限编号与 1 句理由（防从众），再围绕“追问 A（排除非智能体解法）→ 追问 B（智能体形态双维检核）→ 追问 C（开工准备度与红线）”开展辩论；
- 把 5 张便利贴落入四象限后，在白纸底部补写 `UC-01`（`R1`）第 1 天必须并行启动的准备度动作。

## 4 让反例变红

好的筛选规则必须亲眼看到它“变红”一次。本节在 `$env:TEMP` 临时副本里造两个反例（**绝不修改原沙盒文件 `data/use_cases_candidates.json`**）：一是把规则能写全的 `UC-03` 误标为 `pilot_agent`，二是把 `candidates` 数组清空为 0 条记录。

### 4.1 反例一：把确定性规则需求 `UC-03` 误标为 `pilot_agent`

先将原文件复制到 `$env:TEMP` 临时副本，修改前检查是否命中 `"disposition_code": "use_deterministic_rule"`；**如果没找到，立刻停下并提示手动改**，严禁静默跳过造成假绿。

```powershell
Set-Location $lab
$tmpJson1 = Join-Path $env:TEMP "use_cases_bad_pilot.json"
Copy-Item -Force "data\use_cases_candidates.json" $tmpJson1
$raw = Get-Content -Raw -Encoding UTF8 $tmpJson1
$old = '"disposition_code": "use_deterministic_rule"'
$new = '"disposition_code": "pilot_agent"'
if (-not $raw.Contains($old)) { Write-Host "没找到要改的那一行，请停下并手动改临时副本中的 use_cases_candidates.json"; exit 1 }
$updated = $raw.Replace($old, $new)
[IO.File]::WriteAllText($tmpJson1, $updated, (New-Object Text.UTF8Encoding $false))
$badData = Get-Content -Raw -Encoding UTF8 $tmpJson1 | ConvertFrom-Json
$badRulesPilot = @($badData.candidates | Where-Object { $_.disposition_code -eq "pilot_agent" -and ($_.non_agent_exclusion.can_solve_by_rules -or $_.non_agent_exclusion.can_solve_by_statistical_model -or $_.non_agent_exclusion.can_solve_by_single_llm_call) })
$badPilotCount = @($badData.candidates | Where-Object { $_.disposition_code -eq "pilot_agent" }).Count
if ($badRulesPilot.Count -gt 0) {
  $ids = ($badRulesPilot | ForEach-Object { $_.id }) -join ", "
  Write-Host ("FAIL: 存在可由非智能体解法覆盖却被标为 pilot_agent 的候选: " + $ids + "（当前 pilot_agent 共 " + $badPilotCount + " 个）")
  Write-Host "EXIT_CODE=1"
  exit 1
}
```

期望看到：命中检查通过后，临时副本中 `UC-03` 触发非智能体排除校验失败，打印 `FAIL` 并返回退出码 `1`。若打印“没找到要改的那一行，请停下并手动改”，说明源 JSON 已被改动，停下核对后再继续。

```text
FAIL: 存在可由非智能体解法覆盖却被标为 pilot_agent 的候选: UC-03（当前 pilot_agent 共 2 个）
EXIT_CODE=1
```

### 4.2 反例二：候选需求为空（0 条记录）必须判红

在 `$env:TEMP` 中生成一份 `candidates` 为空数组的临时 JSON，验证校验逻辑不会因为“没有违规项”而假绿通过。

```powershell
Set-Location $lab
$data = Get-Content -Raw -Encoding UTF8 "data\use_cases_candidates.json" | ConvertFrom-Json
$tmpJson2 = Join-Path $env:TEMP "use_cases_empty.json"
$emptyObj = [ordered]@{ meta = $data.meta; candidates = @() } | ConvertTo-Json -Depth 4
[IO.File]::WriteAllText($tmpJson2, $emptyObj, (New-Object Text.UTF8Encoding $false))
$emptyData = Get-Content -Raw -Encoding UTF8 $tmpJson2 | ConvertFrom-Json
if ($emptyData.candidates.Count -eq 0) {
  Write-Host "FAIL: 候选需求为空（0 条记录），无法开展用例筛选"
  Write-Host "EXIT_CODE=1"
  exit 1
}
```

期望看到：空数据直接判红，打印 `FAIL` 并返回退出码 `1`。

```text
FAIL: 候选需求为空（0 条记录），无法开展用例筛选
EXIT_CODE=1
```

**恢复方法**（清理临时副本并复核原文件完好无损）：

```powershell
Set-Location $lab
Remove-Item -Force (Join-Path $env:TEMP "use_cases_bad_pilot.json") -ErrorAction SilentlyContinue
Remove-Item -Force (Join-Path $env:TEMP "use_cases_empty.json") -ErrorAction SilentlyContinue
$orig = Get-Content -Raw -Encoding UTF8 "data\use_cases_candidates.json" | ConvertFrom-Json
$pilots = @($orig.candidates | Where-Object { $_.disposition_code -eq "pilot_agent" })
Write-Host ("TOTAL=" + $orig.candidates.Count + " | PILOT_COUNT=" + $pilots.Count + " | PILOT_IDS=" + (($pilots | ForEach-Object { $_.id }) -join ","))
```

期望看到：原文件未受任何改动，输出 `TOTAL=5 | PILOT_COUNT=1 | PILOT_IDS=UC-01`。

```text
TOTAL=5 | PILOT_COUNT=1 | PILOT_IDS=UC-01
```

## 5 记录模板

将下面空白模板复制保存为你的实验记录，填入本次筛选证据（不含讲师参考答案）：

```text
# 实验 1 用例筛选与立项 · 学员记录

- 学员 / 日期：
- 对照工具：[ ] AI 智能体工具  [ ] [在线演练第 1 屏](/lab/#screen-1)  [ ] 线下卡片 1

## 一、《用例筛选表》（UC-01 至 UC-05）
| 编号 | 需求名称 | 非智能体排除（规则/统计/单次调用） | 技术面 / 商业面 | 智能体形态 | 四条筛选标准判断 | 准备度缺口 | 最终去向 | 理由（附字段依据） |
|---|---|---|---|---|---|---|---|---|
| UC-01 | | | | | | | | |
| UC-02 | | | | | | | | |
| UC-03 | | | | | | | | |
| UC-04 | | | | | | | | |
| UC-05 | | | | | | | | |

## 二、结构性收益与边际收益说明
- 选定试点的结构性收益（工作单元如何变化、30 天内如何测量）：
- 被排除项若强做智能体可能只得到哪类边际收益或风险：

## 三、第 1 天必须并行启动的准备度补齐清单
| 缺口描述 | 所属五类条件 | 责任角色 | 启动时机 | 预期验证物 |
|---|---|---|---|---|
| | | | | |
| | | | | |
| | | | | |

## 四、反例变红与恢复记录
- 反例一（UC-03 误标 pilot_agent）输出关键行与退出码：
- 反例二（空 candidates）输出关键行与退出码：
- 恢复后原文件复核输出：
```

## 6 收尾与清理

本实验不启动常驻后台服务，也没有打开本地端口。只需确认 `$env:TEMP` 中的两份反例临时文件已清理，且原 `data/use_cases_candidates.json` 未被改动（后续实验 2–7 还要复用 `$HOME\fde-ticket-sandbox`）。

```powershell
Set-Location $lab
Test-Path (Join-Path $env:TEMP "use_cases_bad_pilot.json")
Test-Path (Join-Path $env:TEMP "use_cases_empty.json")
(Get-Item "data\use_cases_candidates.json").Length
```

期望看到：前两行均为 `False`，第三行仍为初始字节数 `7888`。

```text
False
False
7888
```

若不再继续实验 2–8，可直接手动删除 `$HOME\fde-ticket-sandbox` 目录；若要继续实验 2，保留该目录即可。
