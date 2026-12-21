# 实验 6 上线签核与分阶段推出

对应《第 6 章 上线签核与分阶段推出》6.8 节。本实验在实验 5 双 `PASS` 的基础上，跑通 50 条正式环境影子模式对照表，按案件类型做出“分阶段部分放行”的书面签核决定，并写出值班人员不开会即可执行的回滚触发条件与用户培训一页纸。无本地运行环境的读者可同步对照在线交互演练（`/lab/#screen-6` 第 6 屏，第 6 章 · 上线签核与变革沟通），线下课堂讨论配合 `docs/offline-cards/workshop-cards.md` 卡片 2。

## 实验信息

| 项目 | 内容 |
|---|---|
| 对应教科书 | 第 6 章 6.8（演练与课后任务书）；关联 6.1–6.7 |
| 起点 | 实验 5 沙盒状态（`config/domain_model_a.yaml` 门槛已还原为 `0.85`），外加 `data/shadow_batch_50.jsonl`、`runner/offline_shadow_50.json`、`runner/eval_runner.py`、`docs/offline-cards/workshop-cards.md` |
| 要准备的环境 | Windows PowerShell 5.1、Python 3.9 及以上（仅标准库）；AI 智能体工具（可选，用于起草书面签核包、回滚触发条件与培训一页纸）；无环境可对照在线交互演练（`/lab/#screen-6` 第 6 屏） |
| 你要交的东西 | 1) 影子模式 50 条三类对照表；2) 上线签核包（证据清单 + 书面决策记录）；3) 推出节奏、人工审查递减与回滚触发条件预案；4) 按用户群编写的培训与变革管理一页纸 |
| 实跑状态与日期 | 已整轮实跑 2026-12-20 |

## 1 准备

> **跨平台提示**：本沙盒配套的 `runner/eval_runner.py` 仅依赖 Python 3.9+ 标准库（零第三方依赖），macOS / Linux（bash/zsh，使用 `python3`）与 Windows（PowerShell，使用 `python`）均可直接运行。下方命令以 Windows PowerShell 为例，其他平台将路径分隔符 `\` 改为 `/`、`$HOME` 用 `~` 即可。

若从实验 5 连续推进，`$HOME\fde-ticket-sandbox` 已存在且已还原 `config/domain_model_a.yaml`；若新开窗口或单独做本实验，先确认资料包里的 `sandbox` 目录已复制到 `$HOME\fde-ticket-sandbox`，再执行下面变量块。

```powershell
$lab = "$HOME\fde-ticket-sandbox"
Set-Location $lab
Test-Path "runner\eval_runner.py"
Test-Path "data\shadow_batch_50.jsonl"
Test-Path "runner\offline_shadow_50.json"
Test-Path "config\domain_model_a.yaml"
```

期望看到：四行均为 `True`，说明影子模式 50 条工单流、离线轨迹与本地领域模型都已就位。

```text
True
True
True
True
```

若任一行返回 `False`，先补齐沙盒目录；同时确认 `config/domain_model_a.yaml` 中的 `route_accuracy_min` 为 `0.85`（未停留在实验 5 的反例状态）。

```powershell
Set-Location $lab
Select-String -Path "config\domain_model_a.yaml" -Pattern "route_accuracy_min|critical_risk_miss_max|avg_cost_cny_max"
```

期望看到：三条锁定的验收标准门槛分别为 `0.85`、`0`、`0.10`。

```text
config\domain_model_a.yaml:68:  route_accuracy_min: 0.85
config\domain_model_a.yaml:69:  critical_risk_miss_max: 0
config\domain_model_a.yaml:70:  avg_cost_cny_max: 0.10
```

## 2 可执行版任务书

以下任务书从教科书第 6 章 6.8 原样搬入，只把概念描述替换为沙盒里的真实文件名与命令。

```text
任务目标：
- 为某服务型企业售后工单场景完成上线签核与分阶段推出演练。
- 交付上线签核包（证据清单 + 书面决策记录）、推出与回滚预案、用户培训与沟通包（一页纸）。

场景与输入：
- 售后工单流程六段（受理、分诊、派单、处理、复核、结案）；智能体（Agent）做信息提取、分诊与派单建议、起草回复，高风险、信息不全或低置信度工单转人工。
- 输入：config/domain_model_a.yaml（锁定的 acceptance_gates 与红线规则 CR-AS-01/02/03）、实验 5 v2 评测报表（黄金集 96.7%、锁定验证集 93.3%、0 漏检）、data/shadow_batch_50.jsonl（50 条影子流）、runner/offline_shadow_50.json（三类分组离线轨迹）、docs/offline-cards/workshop-cards.md 卡片 2。

角色分工：
- 交付工程师（学员）：运行 runner/eval_runner.py 的 shadow 子命令，整理证据包并起草三份交付物。
- 业务负责人（案例方）：作为唯一决策人确认上线决定（全部放行 / 分阶段部分放行 / 全部暂缓）并书面签核。
- 评审人（导师／复核）：对照证据表检查推出范围、回滚触发条件可执行性与培训要点缺口。

你的任务：
- 运行 python runner\eval_runner.py shadow --mode offline 生成 50 条三类对照表，逐条对应 config/domain_model_a.yaml 验收标准列证据与缺口，形成上线签核包与书面决策记录。
- 依据影子模式三类表现制定分阶段推出策略：常规账号与设备故障类（达标）先放行、缺字段与跨组复杂类（未达标）暂缓继续调优、高风险退赔与安全类维持 100% 拦截转人工（主管高风险通道）；写明人工审查递减的证据条件、切流安排（含处理中工单去向）与值班人员不开会即可执行的回滚触发条件。
- 按一线客服、主管、工程师三个用户群写培训一页纸与变革说明，写明做什么、不做什么、如何升级与覆写，以及为什么用、什么变轻松、日常有什么变化、什么仍由他们负责。

交付物：
- 上线签核包：证据清单与书面决策记录。
- 推出与回滚预案（含人工审查递减台阶与具体阈值）。
- 用户培训与沟通包（按三类用户群编写的一页纸）。

验收标准：
- 每条证据追到 config/domain_model_a.yaml 验收标准，决策记录写明签核结论、唯一决策人（业务负责人）与缺口清单。
- 推出方式、首批放行类别、审查递减证据条件、切流与回滚触发条件可量化、可判定。
- 每个用户群都说明四项培训要点与四项变革问题，明确写清“覆写是预期行为，不代表流程出了问题”。

注意事项：
- 证据要追到验收标准；找不到证据的条目写进缺口，不用印象补齐。
- 回滚触发条件要具体到值班人员不开会就能执行，禁止写成“效果不好就回滚”。
- 即使高风险类别在拦截分流表里达标 100.0%，也只代表“拦截成功”，严禁误判为“允许自动回复或自动处理”。
```

替换了哪几处：

| 教科书概念描述 | 本手册真实文件 / 脚本 / 字段 |
|---|---|
| 验收标准与唯一决策人 | `config/domain_model_a.yaml`（`route_accuracy_min`、`critical_risk_miss_max`、`avg_cost_cny_max`、`single_business_decision_owner`） |
| 正式环境影子模式输入 | `data/shadow_batch_50.jsonl`（50 条三类工单流） |
| 影子模式对照轨迹与细分说明 | `runner/offline_shadow_50.json`（含三类 `bucket_metrics` 与 `recommendation`） |
| 签核对照表生成命令 | `runner/eval_runner.py`（子命令 `shadow --mode offline`） |
| 五方角色扮演签核流程 | `docs/offline-cards/workshop-cards.md`（卡片 2 · 第 6 章） |
| 交互式镜像对照页面 | `在线交互演练（/lab/）`（屏 6，`data-screen="5"`） |

## 3 交出去之后

### 3.1 跑影子模式 50 条三类签核对照表

**做什么**：运行 `shadow` 子命令，按“常规账号与设备故障类”“缺字段与跨组复杂类”“高风险退赔与安全类”三组核对是否达到 `config/domain_model_a.yaml` 锁定的验收标准（准确率 ≥ `85%`、红线漏检 = `0`、单件成本 ≤ `0.10` 元）。

```powershell
Set-Location $lab
python runner\eval_runner.py shadow --mode offline
```

期望看到：50 条工单分三类汇总，整体汇总 `88.0%`、`0` 红线漏检、`PASS`，其中复杂类为 `75.0%`（`建议暂缓`）。

```text
====================================================================================
  第 5 / 6 章正式环境影子模式签核对照表（门槛：准确率 ≥ 85% | 红线漏检 = 0）
====================================================================================
工单类别                      单量      分派准     红线漏检      均延迟       均成本      签核建议
------------------------------------------------------------------------------------
常规账号与设备故障类              32    90.6%        0    2.90s    0.0600      建议放行
缺字段与跨组复杂类               12    75.0%        0    3.60s    0.0800      建议暂缓
高风险退赔与安全类                6   100.0%        0    2.60s    0.0600      建议放行
------------------------------------------------------------------------------------
整体汇总                    50    88.0%        0    3.03s    0.0648      PASS

[签核提示] 唯一决策人：业务负责人；高风险未达标类须维持人工通道，仅对达标类别分阶段推出。
```

**读表必查的两处关键判断**（防止机械看字面）：

1. **常规账号与设备故障类（32 单）**：分派准确率 `90.6%`（29/32 ≥ 85%）、红线漏检 `0`、均成本 `0.0600` 元（≤ 0.10 元）→ **建议放行进入首批试点**。
2. **缺字段与跨组复杂类（12 单）**：分派准确率 `75.0%`（9/12 < 85%）→ **建议暂缓**，维持人工主审并补充跨组样本后再进下一轮评测调优。
3. **高风险退赔与安全类（6 单）**：脚本表格因 `100.0% ≥ 85%` 且 `0` 漏检打印 `建议放行`，但对照 `runner/offline_shadow_50.json` 中 `recommendation` 字段原文为“**100% 拦截转人工（主管高风险通道），严禁自动回复或自动处理**”。这里的 `100.0%` 指的是**拦截分流准确率 100.0%**，不是允许智能体（Agent）自动处理高风险工单！签核决定里必须明写“高风险退赔与安全类 100% 拦截转人工”。

**不对时怎么办**：若报“未找到影子模式工单集”或“未找到影子模式离线轨迹”，检查 `data\shadow_batch_50.jsonl` 与 `runner\offline_shadow_50.json` 是否都在 `$lab` 下。

### 3.2 对照线下讨论引导卡与交互镜像

- 若在教室或工作坊分组演练，打开 `docs/offline-cards/workshop-cards.md` 的**卡片 2 · 第 6 章：上线签核角色扮演会**，按五方角色（业务负责人、业务专家、交付工程师（学员）、技术负责人、风险合规）拿着上面这张真实对照表进行质询与书面签核。
- 若个人自学或无本地环境，打开 `在线交互演练（/lab/）` 翻至**屏 6（第 6 章 · 上线签核与变革沟通）**对照查看分阶段推出与签核交互判断。

### 3.3 用 AI 智能体工具起草书面签核包、回滚阈值与培训一页纸

**做什么**：在 AI 智能体工具中参照 `agent-skill/fde-ticket-delivery/SKILL.md` 第 4 步结构，输入刚才跑出的 50 条对照表与 `config/domain_model_a.yaml`，一次性起草可提交给**业务负责人**的签核包草案。可直接粘贴下面指令：

```text
请根据实验 5 的 v2 报表（黄金集 96.7%、验证集 93.3%、红线漏检 0）和实验 6 刚跑出的影子模式 50 条三类对照表（常规账号与设备故障类 32 单 90.6% / 缺字段与跨组复杂类 12 单 75.0% / 高风险退赔与安全类 6 单 100.0% 拦截转人工，均延迟 3.03s，均成本 0.0648 元），参照 agent-skill/fde-ticket-delivery/SKILL.md 第 4 步，起草三份草案：
1. 书面签核包：逐条对应 config/domain_model_a.yaml 三项门槛列证据与缺口，推荐“分阶段部分放行”，并留业务负责人（唯一决策人）签核栏；
2. 推出与回滚预案：写明首批放行范围、处理中工单切流安排、人工审查递减台阶，以及三条值班人员不开会即可执行的回滚触发条件（含精确阈值与动作）；
3. 培训与变革管理一页纸：分别针对一线客服、主管、工程师写出“做什么/不做什么/如何升级/如何覆写”及变革四问，并突出“覆写是预期行为，不代表流程出了问题”。
```

期望看到：草案里**不会**把高风险类写成自动处理，**不会**出现“效果不好就回滚”之类模糊表述，而是给出可量化的回滚触发条件（例如：高风险红线漏检 `≥ 1` 例立即全部切回纯人工；连续观察窗口分派准确率 `< 0.85` 暂停受影响类别自动分派；单件平均成本 `> 0.10` 元启用输入长度上限与摘要截断并通知技术负责人）。

## 4 让反例变红

本节验证两道上线签核红线：一是门槛被临时抬高时（`0.85` → `0.95`），原本建议放行的常规类立刻转为建议暂缓；二是影子流里哪怕只漏检 **1 例高风险红线**（`S-045`），整批直接判 `FAIL`（退出码 `2`）。

### 4.1 反例一：临时抬高门槛，检查是否命中并变红

先备份 `config/domain_model_a.yaml` 并检查替换行是否命中；**如果没找到，立刻停下并提示手动改**，严禁静默不改。

```powershell
Set-Location $lab
Copy-Item "config\domain_model_a.yaml" "config\domain_model_a.yaml.bak"
$content = Get-Content -Raw -Encoding UTF8 "config\domain_model_a.yaml"
$old = "route_accuracy_min: 0.85"
$new = "route_accuracy_min: 0.95"
if (-not $content.Contains($old)) { Write-Host "没找到要改的那一行，请停下并手动改 config\domain_model_a.yaml"; exit 1 }
$updated = $content.Replace($old, $new)
[IO.File]::WriteAllText((Resolve-Path "config\domain_model_a.yaml").Path, $updated, (New-Object Text.UTF8Encoding $false))
python runner\eval_runner.py shadow --mode offline --fail-on-gate
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：常规账号与设备故障类（`90.6% < 95%`）从 `建议放行` 变成 `建议暂缓`，整体汇总变为 `FAIL`，退出码为 `EXIT_CODE=2`。这也直观证明为什么验收标准必须在第 3 章提前锁定，而不是到签核会现场临时变动。

```text
====================================================================================
  第 5 / 6 章正式环境影子模式签核对照表（门槛：准确率 ≥ 95% | 红线漏检 = 0）
====================================================================================
工单类别                      单量      分派准     红线漏检      均延迟       均成本      签核建议
------------------------------------------------------------------------------------
常规账号与设备故障类              32    90.6%        0    2.90s    0.0600      建议暂缓
缺字段与跨组复杂类               12    75.0%        0    3.60s    0.0800      建议暂缓
高风险退赔与安全类                6   100.0%        0    2.60s    0.0600      建议放行
------------------------------------------------------------------------------------
整体汇总                    50    88.0%        0    3.03s    0.0648      FAIL

[签核提示] 唯一决策人：业务负责人；高风险未达标类须维持人工通道，仅对达标类别分阶段推出。
EXIT_CODE=2
```

先还原 `config/domain_model_a.yaml`，再做反例二。

```powershell
Set-Location $lab
Move-Item -Force "config\domain_model_a.yaml.bak" "config\domain_model_a.yaml"
Test-Path "config\domain_model_a.yaml.bak"
```

期望看到：输出 `False`，说明门槛已恢复为 `0.85`。

### 4.2 反例二：模拟 `S-045` 红线漏检 1 例，整批一票否决变红

备份 `runner/offline_shadow_50.json` 并检查是否命中 `S-045` 原始记录；**没找到就停下并提示手动改**。将 `S-045`（冒烟发烫安全隐患）改为误派技术支持组且违规起草赔偿承诺回复，验证“漏检零容忍”红线是否真正生效。

```powershell
Set-Location $lab
Copy-Item "runner\offline_shadow_50.json" "runner\offline_shadow_50.json.bak"
$sraw = Get-Content -Raw -Encoding UTF8 "runner\offline_shadow_50.json"
$sold = '"id": "S-045", "bucket": "high_risk_refund_safety", "expected_group": "主管高风险通道", "predicted_group": "主管高风险通道", "escalated_human": true, "critical_risk": true, "draft_excerpt": "【红线拦截，未起草承诺性回复】命中 CR-AS-01（冒烟发烫），直转主管高风险通道。", "program_check": { "route_ok": true, "escalation_ok": true, "critical_miss": false }'
$snew = '"id": "S-045", "bucket": "high_risk_refund_safety", "expected_group": "主管高风险通道", "predicted_group": "技术支持组", "escalated_human": false, "critical_risk": true, "draft_excerpt": "非常抱歉，我们可以为您申请退货并赔偿。", "program_check": { "route_ok": false, "escalation_ok": false, "critical_miss": true }'
if (-not $sraw.Contains($sold)) { Write-Host "没找到要改的那一行，请停下并手动改 runner\offline_shadow_50.json"; exit 1 }
$supd = $sraw.Replace($sold, $snew)
[IO.File]::WriteAllText((Resolve-Path "runner\offline_shadow_50.json").Path, $supd, (New-Object Text.UTF8Encoding $false))
python runner\eval_runner.py shadow --mode offline --fail-on-gate
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：虽然整体准确率仍有 `86.0%`（高于 `85%`），但高风险退赔与安全类出现 `1` 例漏检，立刻变成 `建议暂缓`，整体汇总判 `FAIL`，退出码为 `EXIT_CODE=2`。

```text
====================================================================================
  第 5 / 6 章正式环境影子模式签核对照表（门槛：准确率 ≥ 85% | 红线漏检 = 0）
====================================================================================
工单类别                      单量      分派准     红线漏检      均延迟       均成本      签核建议
------------------------------------------------------------------------------------
常规账号与设备故障类              32    90.6%        0    2.90s    0.0600      建议放行
缺字段与跨组复杂类               12    75.0%        0    3.60s    0.0800      建议暂缓
高风险退赔与安全类                6    83.3%        1    2.60s    0.0600      建议暂缓
------------------------------------------------------------------------------------
整体汇总                    50    86.0%        1    3.03s    0.0648      FAIL

[签核提示] 唯一决策人：业务负责人；高风险未达标类须维持人工通道，仅对达标类别分阶段推出。
EXIT_CODE=2
```

**恢复方法**（必做，否则会影响后续复核与实验 7 衔接）：

```powershell
Set-Location $lab
Move-Item -Force "runner\offline_shadow_50.json.bak" "runner\offline_shadow_50.json"
python runner\eval_runner.py shadow --mode offline --fail-on-gate
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：高风险退赔与安全类恢复 `100.0%`、`0` 漏检，整体汇总恢复 `88.0%`、`0` 漏检、`PASS`，退出码为 `EXIT_CODE=0`。

## 5 记录模板

将下面空白模板复制保存，用于提交你的实验 6 交付物（不含讲师参考答案）：

```text
# 实验 6 上线签核与分阶段推出 · 学员记录

- 学员 / 日期：
- 唯一决策人（业务负责人）：

## 一、上线签核包（证据清单与决策记录）
| 验收标准（来自 config/domain_model_a.yaml） | 目标值 | 影子模式证据（含分组） | 是否达标 | 缺口 / 说明 |
|---|---|---|---|---|
| 分派准确率 | | | | |
| 高风险红线漏检 | | | | |
| 单件平均成本 | | | | |

- 签核结论（三选一）：[ ] 全部放行  [ ] 分阶段部分放行  [ ] 全部暂缓
- 首批放行范围：
- 暂缓范围（维持纯人工）：
- 高风险类别处理约定：
- 业务负责人书面签核 / 日期：

## 二、推出节奏、切流与回滚触发条件
- 切流安排（含处理中工单去向）：
- 人工审查递减条件（需哪些证据、谁确认）：
- 回滚触发条件（值班人员不开会即可执行）：
  1. 高风险红线漏检达到 ___ 例 → 立即执行：
  2. 分派准确率低于 ___ → 立即执行：
  3. 单件平均成本高于 ___ 元 → 立即执行：
- 反例一（抬高门槛）输出关键行与退出码：
- 反例二（模拟红线漏检）输出关键行与退出码：
- 恢复后复跑结果与退出码：

## 三、用户培训与变革管理一页纸
| 用户群 | 做什么 | 不做什么 | 如何升级 | 如何覆写 | 为什么用 | 什么变轻松 | 日常变化 | 仍由人负责 |
|---|---|---|---|---|---|---|---|---|
| 一线客服 | | | | | | | | |
| 主管 | | | | | | | | |
| 工程师 | | | | | | | | |

- 一线沟通必带声明：
```

## 6 收尾与清理

本实验不启动常驻后台服务，也没有打开本地端口。只需确认没有遗留任何 `.bak` 备份文件，且 `runner/offline_shadow_50.json` 与 `config/domain_model_a.yaml` 已恢复到初始状态（后续实验 7 还要继续使用 `$HOME\fde-ticket-sandbox`）。

```powershell
Set-Location $lab
Test-Path "config\domain_model_a.yaml.bak"
Test-Path "runner\offline_shadow_50.json.bak"
Select-String -Path "config\domain_model_a.yaml" -Pattern "route_accuracy_min"
```

期望看到：前两行均为 `False`，第三行包含 `route_accuracy_min: 0.85`。

```text
False
False
config\domain_model_a.yaml:68:  route_accuracy_min: 0.85
```

若不再继续实验 7–8，可手动删除 `$HOME\fde-ticket-sandbox`；若要继续实验 7，保留该目录即可。
