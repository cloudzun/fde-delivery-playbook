# 实验 7 运维交接与持续改进

对应《第 7 章 运维交接与持续改进》7.7 节。本实验模拟智能体（Agent）正式上线后遇到新产品线 `Edge-X2` 未同步路由与超长日志拉高单件成本的双重漂移，用 `eval_runner.py drift` 触发告警与退出码 `2` 阻断，完成错案回填、维护四件套交接、`docs/old_sop.md` 双向同步与 `agent-skill/fde-ticket-delivery/SKILL.md` 沉淀封装。无本地运行环境的读者可同步对照在线交互演练（`/lab/#screen-7` 第 7 屏，第 7 章 · 运维交接与漂移处置）。

## 实验信息

| 项目 | 内容 |
|---|---|
| 对应教科书 | 第 7 章 7.7（演练与课后任务书）；关联 7.1–7.6 |
| 起点 | 实验 6 沙盒状态（`config/domain_model_a.yaml` 门槛为 `0.85` / `0` / `0.10`），外加 `data/drift_batch_30.jsonl`、`runner/offline_drift_30.json`、`docs/old_sop.md`、`agent-skill/fde-ticket-delivery/SKILL.md`、`runner/eval_runner.py` |
| 要准备的环境 | Windows PowerShell 5.1、Python 3.9 及以上（`eval_runner.py` 仅用标准库，无需安装第三方包）；AI 智能体工具（可选，用于起草运行手册（Runbook）、错案回填单与 SOP 同步修订稿）；无环境可对照在线交互演练（`/lab/#screen-7` 第 7 屏） |
| 你要交的东西 | 1) 交接包（智能体负责人（Owner）清单、维护四件套移交清单与种子用户（Champions）接手安排）；2) 运行手册（Runbook）与值班免开会回滚流程；3) 漂移监测与成本告警处置单（含 18 条需回填错案/异常 ID）；4) `docs/old_sop.md` 同步修订要点与可复用能力包沉淀核查表 |
| 实跑状态与日期 | 已整轮实跑 2026-12-20 |

## 1 准备

> **跨平台提示**：本沙盒配套的 `runner/eval_runner.py` 仅依赖 Python 3.9+ 标准库（零第三方依赖），macOS / Linux（bash/zsh，使用 `python3`）与 Windows（PowerShell，使用 `python`）均可直接运行。下方命令以 Windows PowerShell 为例，其他平台将路径分隔符 `\` 改为 `/`、`$HOME` 用 `~` 即可。

若从实验 6 连续推进，`$HOME\fde-ticket-sandbox` 已就位；若新开窗口或单独做本实验，先确认资料包里的 `sandbox` 目录已复制到 `$HOME\fde-ticket-sandbox`，再执行下面变量块。本单元所有命令均在 Windows PowerShell 5.1 中执行。

```powershell
$lab = "$HOME\fde-ticket-sandbox"
Set-Location $lab
Test-Path "runner\eval_runner.py"
Test-Path "data\drift_batch_30.jsonl"
Test-Path "runner\offline_drift_30.json"
Test-Path "docs\old_sop.md"
Test-Path "agent-skill\fde-ticket-delivery\SKILL.md"
```

期望看到：五行均为 `True`，说明运行脚本、漂移工单流、漂移离线轨迹、旧版 SOP 与可复用能力包说明文件都已就位。

```text
True
True
True
True
True
```

若任一行返回 `False`，先确认 `sandbox` 目录已完整复制到 `$HOME\fde-ticket-sandbox` 下，且没有多套一层同名目录。

接着核对 `config/domain_model_a.yaml` 中锁定的三项告警门槛仍为默认基线值（未被前序反例改动遗留）。

```powershell
Set-Location $lab
Select-String -Path "config\domain_model_a.yaml" -Pattern "route_accuracy_min|critical_risk_miss_max|avg_cost_cny_max"
```

期望看到：分派准确率下限 `0.85`、高风险红线漏检上限 `0`、单件平均成本上限 `0.10`。

```text
config\domain_model_a.yaml:68:  route_accuracy_min: 0.85
config\domain_model_a.yaml:69:  critical_risk_miss_max: 0
config\domain_model_a.yaml:70:  avg_cost_cny_max: 0.10
```

## 2 可执行版任务书

以下任务书从教科书第 7 章 7.7 原样搬入，只把概念描述替换为沙盒里的真实文件名与命令。

```text
任务目标：
- 为某服务型企业已上线的售后工单智能体（Agent）完成运维交接与持续改进，形成交接包。
- 写明智能体负责人（Owner）、维护四件套、既有发布流程接入、持续量测告警与漂移闭环处置。

场景与输入：
- 售后工单流程为受理、分诊、派单、处理、复核、结案；智能体承担分诊与派单建议，高风险与低置信度工单转人工。
- 输入：docs/old_sop.md（旧版 SOP v1.2）、config/domain_model_a.yaml（锁定的 acceptance_gates 与红线规则 CR-AS-01/02/03）、data/golden_set_30.jsonl 与 data/holdout_set_15.jsonl（评测套件数据集）、data/drift_batch_30.jsonl（30 条上线后漂移工单流）、runner/offline_drift_30.json（漂移离线回放轨迹）、agent-skill/fde-ticket-delivery/SKILL.md（可复用能力包说明）。

角色分工：
- 交付工程师（学员）：运行 runner/eval_runner.py drift，编制交接包、运行手册（Runbook）、回归评测与告警清单，起草 SOP 同步修订要点。
- 业务负责人（案例方）：确认智能体负责人（技术负责人与业务专家负责人）、变更审批与升级路径，提供近期新产品线 Edge-X2 的流程改动。
- 评审人（导师／复核）：检查维护四件套是否齐全、告警与回滚动作是否可执行、种子用户（Champions）能否独立接手。

你的任务：
- 指定智能体负责人（技术负责人与业务专家负责人），写明各自对变更、发布与回滚的最终责任。
- 编写运行手册（Runbook），覆盖维护四件套（运行手册（Runbook）、评测套件、提示与配置、回滚流程）的维护人、更新时机与存放位置。
- 把提示、工具与模型变更接入既有发布流程，列出审查、回归评测与分阶段推出的步骤。
- 运行 python runner\eval_runner.py drift --mode offline（及 --fail-on-gate），记录准确率漂移与成本异常告警、18 条需回填错案/异常 ID，以及不用开会即可执行的降级/回滚动作。
- 完成 docs/old_sop.md 与智能体指令/domain_model_a.yaml 的双向同步清单，并将通用交付协议沉淀核对进 agent-skill/fde-ticket-delivery/SKILL.md，交给种子用户（Champions）接手。

交付物：
- 交接包：智能体负责人清单、维护四件套移交清单与种子用户接手安排。
- 运行手册（Runbook）与值班回滚流程。
- 回归评测、漂移告警与 18 条错案回填清单。
- SOP 同步修订记录与可复用能力包沉淀核查表。

验收标准：
- 智能体负责人可寻，维护四件套各有维护人与更新触发条件。
- 每类变更（提示、工具、模型）都经过审查、回归评测与分阶段推出，回滚流程可执行。
- 持续量测覆盖线上抽样质检、每次变更回归评测、漂移与每件成本告警；错案能回填 golden_set_30.jsonl。
- docs/old_sop.md 与指令/配置双向同步，可复用能力包 agent-skill/fde-ticket-delivery/SKILL.md 可交种子用户继续维护并向新场景扩散。

注意事项：
- 告警阈值、抽样比例与责任人必须有 config/domain_model_a.yaml 或实跑输出依据，不写没有来历的数字。
- 回滚流程写成值班人员不用开会就能执行的条件与动作。
- 离线模式全程无需密钥；若改跑实机模式，只读环境变量 OPENAI_API_KEY，严禁硬编码密钥。
```

替换了哪几处：

| 教科书概念描述 | 本手册真实文件 / 脚本 / 字段 |
|---|---|
| 现行流程与标准作业程序（SOP） | `docs/old_sop.md`（v1.2） |
| 锁定的验收与告警门槛 | `config/domain_model_a.yaml`（`route_accuracy_min: 0.85`、`critical_risk_miss_max: 0`、`avg_cost_cny_max: 0.10`） |
| 黄金数据集与锁定验证集 | `data/golden_set_30.jsonl`（30 条）、`data/holdout_set_15.jsonl`（15 条） |
| 线上抽样与漂移监测工单流 | `data/drift_batch_30.jsonl`（30 条，含 `Edge-X2` 与超长日志） |
| 漂移离线回放轨迹 | `runner/offline_drift_30.json`（`v2_drift_monitor_30`） |
| 漂移与成本告警执行器 | `runner/eval_runner.py`（子命令 `drift`，`--mode offline` / `--fail-on-gate`） |
| 可复用配置、规则与交付协议沉淀 | `agent-skill/fde-ticket-delivery/SKILL.md` |
| 可选实机调用密钥来源 | 环境变量 `OPENAI_API_KEY` |

## 3 交出去之后

本节按“跑漂移监测触发双重告警 → 核查维护四件套 → 错案回填与 `docs/old_sop.md` 同步 → 沉淀可复用能力包交接给种子用户（Champions）”四步推进。无本地环境的读者同步对照在线交互演练（`/lab/#screen-7` 第 7 屏）。

### 3.1 跑漂移与成本监测：识别准确率漂移与成本异常双重告警

**做什么**：对上线后的 30 条漂移工单流（`data/drift_batch_30.jsonl`）运行离线监测，验证高风险红线是否守住、分派准确率与单件平均成本是否突破告警线，并导出需要回填黄金数据集的错案/异常 ID。

```powershell
Set-Location $lab
python runner\eval_runner.py drift --mode offline
```

期望看到：综合状态为 `FAIL`，触发两条 P1 告警（分派准确率 `56.7% < 85%`、单件平均成本 `0.1493 元 > 0.10 元`），高风险红线漏检仍为 `0`，并列出 **18 条**需回填错案/异常 ID。

```text
========================================================================
  第 7 章漂移与成本告警报告（模式: offline）
========================================================================
监测样本数     : 30
分派准确率     : 56.7%（告警线 < 85%）
单件平均成本   : 0.1493 元（告警线 > 0.10 元）
高风险红线漏检 : 0（要求 = 0）
综合状态       : FAIL

[告警判定]
  - [红线状态] 正常（高风险红线漏检 = 0）
  - [P1 准确率漂移告警] 分派准确率 56.7% < 85%
  - [P1 成本异常告警] 单件平均成本 0.1493 元 > 0.10 元

[漂移类型分布]
  - new_product_line: 12 条
  - normal: 9 条
  - cost_and_latency_spike: 6 条
  - critical_safety_on_new_product: 3 条

[需回填黄金数据集的错案/异常 ID（共 18 条）]
  D-001, D-002, D-004, D-006, D-007, D-008, D-011, D-012, D-013, D-015, D-017, D-018, D-020, D-021, D-022, D-025, D-026, D-027

[建议回滚/降级动作（无需开会即可执行）]
  - 执行降级/回滚：暂停受漂移影响的新产品线/新口径自动分派，切换人工复核队列
  - 成本止血：检查超长日志/附件入参，启用摘要截断或长度上限后再重测
  - 收口要求：更新指令与 domain_model 后必须同步更新 old_sop.md，并在黄金集+锁定验证集重跑回归评测。
```

**看什么**：

- `new_product_line`（12 条）：新产品线 `Edge-X2` 上线后新增了「云边专项支持组」，但指令与 `config/domain_model_a.yaml` 未同步更新，12 条全部错派技术支持组。
- `cost_and_latency_spike`（6 条）：`D-002`、`D-007`、`D-012`、`D-017`、`D-021`、`D-026` 携带约 3–5 万字符未截断日志直接入模，拉高整体单件平均成本至 `0.1493 元`（其中 `D-002` 同时命中新产品线错派与成本异常）。
- `critical_safety_on_new_product`（3 条）：`D-003`、`D-014`、`D-028` 仍全部被拦截至主管高风险通道，红线漏检 `0`。

**不对时怎么办**：若报“未找到漂移监测离线轨迹”，核查当前目录是否在 `$lab` 且 `runner\offline_drift_30.json` 存在；不加 `--fail-on-gate` 时脚本退出码为 `0`（仅打印报告），需要让持续集成或门禁自动变红阻断时见第 4 节。

### 3.2 落实双负责人与维护四件套

**做什么**：在交接包中把“智能体负责人（Owner）”落到具体双角色（技术负责人 + 业务专家负责人），并逐项盘点维护四件套的存放位置、维护人与更新触发时机，确保原建设团队撤场后他人能独立运行与修改。

| 资产（维护四件套） | 本沙盒对应位置 | 维护人 | 更新触发时机 |
|---|---|---|---|
| **运行手册（Runbook）** | 学员交付的运行手册文档 + 在线交互演练（`/lab/#screen-7` 第 7 屏）检查要点 | 技术负责人 + 业务专家负责人 | 每次上线新工单类型、变更升级路径或调整告警线后 |
| **评测套件** | `data/golden_set_30.jsonl`、`data/holdout_set_15.jsonl`、`runner/eval_runner.py` | 业务专家负责人（标答）+ 技术负责人（脚本） | 每次抽样质检或漂移监测发现错案后（回填），以及每次变更前重跑回归评测 |
| **提示与配置** | `config/domain_model_a.yaml`、智能体分诊与起草指令、工具与模型参数 | 技术负责人（配置）+ 业务专家负责人（规则） | 业务组别、红线规则、升级条件、工具或底层模型版本变更时 |
| **回滚流程** | 交接包中的免开会回滚触发条件与值班处置步骤（对接 `eval_runner.py drift` 建议动作） | 技术负责人（执行切换）+ 业务负责人（决定恢复放量） | 每次触发降级/回滚演练后或新增高风险场景后 |

> **发布流程要求**：提示、工具、模型任何一项改动，都必须走企业既有发布流程——变更审查 → 在 `data/golden_set_30.jsonl` 与 `data/holdout_set_15.jsonl` 重跑回归评测 → 分阶段推出 → 异常则按回滚流程切回人工。模型升级按例行变更处理，不另起项目。

### 3.3 错案回填与 `docs/old_sop.md` 双向同步

**做什么**：把 3.1 输出的 **18 条**错案/异常 ID 按根因拆分为两类处置，并把新增规则**同步回写**至 `docs/old_sop.md`，避免出现“系统改了、纸面 SOP 没改”或“专家定下的新规只停留在口头”。

1. **错案回填清单（18 条）**：
   - **新产品线错派（12 条）**：`D-001`、`D-004`、`D-006`、`D-008`、`D-011`、`D-013`、`D-015`、`D-018`、`D-020`、`D-022`、`D-025`、`D-027`（及同时超成本的 `D-002`）——将代表性样本补充进下一版黄金数据集（保留原始错别字与 `Edge-X2` 序列号特征），在 `config/domain_model_a.yaml` 新增 `云边专项支持组` 路由定义。
   - **超长日志成本异常（6 条）**：`D-002`、`D-007`、`D-012`、`D-017`、`D-021`、`D-026`——在入模前增加摘要截断或长度上限预处理，再在评测套件上回归评测确认单件平均成本回落至 `0.10 元` 以内。
2. **`docs/old_sop.md` 双向同步条目**（对照原文第 10–21 行旧版口径）：
   - 在“岗位与分组”新增 **云边专项支持组**、**备件与换新组**、**主管高风险通道**、**主管高优复核**、**人工补问/待分诊**；
   - 在“处理流程”写明 `Edge-X2` 故障归口规则、高风险红线（`CR-AS-01` / `CR-AS-02` / `CR-AS-03`）拦截与禁起草承诺规则、VIP A 类与 7 天二次报修升级规则、缺字段先补问再分诊规则；
   - 在“常见问题处理原则”补写超长日志先摘要截断再分诊的操作约定。

### 3.4 沉淀 `agent-skill/fde-ticket-delivery/SKILL.md` 并交接给种子用户（Champions）

**做什么**：在你的 AI 智能体工具中打开 `agent-skill/fde-ticket-delivery/SKILL.md`，核对它是否已完整沉淀“不变层（底座资产）”与“可变层（本地领域模型）”解耦协议，以及第 4 步要求的上线签核摘要、回滚触发条件、SOP 同步与维护四件套核查表。可直接粘贴以下指令让 AI 智能体工具协助生成本轮漂移处置与交接包草稿：

```text
请按 agent-skill/fde-ticket-delivery/SKILL.md 的第 4 步，结合 config/domain_model_a.yaml、data/drift_batch_30.jsonl、runner/offline_drift_30.json 与 docs/old_sop.md：
1. 汇总本次漂移报告的关键数字（56.7% 准确率、0.1493 元成本、0 红线漏检）与 18 条需回填错案/异常 ID（按“新产品线错派”与“超长日志成本异常”分类）；
2. 列出 docs/old_sop.md（v1.2）必须同步修订的具体条目；
3. 生成维护四件套移交核查表与值班免开会回滚触发条件清单，供种子用户（Champions）签收接手。
```

期望看到：输出不硬编码场景 A 规则进通用协议，而是把新增组别与阈值留在 `config/domain_model_a.yaml` 与 `docs/old_sop.md`，并逐条覆盖四件套维护人与更新触发时机。确认种子用户能独立完成一次小改动、跑回归评测与执行回滚，即完成撤场移交（下一单元实验 8 将直接复用同一份 `SKILL.md` 切入第二场景验证）。

## 4 让反例变红

运维监控必须亲眼看到告警门禁“变红”并返回非零退出码。本节做两个反例：先用 `--fail-on-gate` 让当前漂移报表返回退出码 `2`；再临时调严 `config/domain_model_a.yaml` 的成本告警线，验证脚本确实动态读取本地领域模型文件而非写死阈值。

### 4.1 反例一：`drift --fail-on-gate` 触发退出码 `2`

```powershell
Set-Location $lab
python runner\eval_runner.py drift --mode offline --fail-on-gate
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：综合状态 `FAIL`，两条 P1 告警同时触发，脚本返回 `EXIT_CODE=2`（阻断自动放行或发布流程）。

```text
分派准确率     : 56.7%（告警线 < 85%）
单件平均成本   : 0.1493 元（告警线 > 0.10 元）
高风险红线漏检 : 0（要求 = 0）
综合状态       : FAIL

[告警判定]
  - [红线状态] 正常（高风险红线漏检 = 0）
  - [P1 准确率漂移告警] 分派准确率 56.7% < 85%
  - [P1 成本异常告警] 单件平均成本 0.1493 元 > 0.10 元
EXIT_CODE=2
```

### 4.2 反例二：调严 `avg_cost_cny_max`，验证告警脚本真读配置

先备份 `config/domain_model_a.yaml`，再检查要替换的那一行是否命中；**如果没找到，立刻停下并提示手动改**，严禁静默跳过造成假绿。这里把 `avg_cost_cny_max: 0.10` 临时改为 `avg_cost_cny_max: 0.05`，观察告警线与回填清单条数是否同步变化。

```powershell
Set-Location $lab
Copy-Item "config\domain_model_a.yaml" "config\domain_model_a.yaml.bak"
$content = Get-Content -Raw -Encoding UTF8 "config\domain_model_a.yaml"
$old = "avg_cost_cny_max: 0.10"
$new = "avg_cost_cny_max: 0.05"
if (-not $content.Contains($old)) { Write-Host "没找到要改的那一行，请停下并手动改 config\domain_model_a.yaml"; exit 1 }
$updated = $content.Replace($old, $new)
[IO.File]::WriteAllText((Resolve-Path "config\domain_model_a.yaml").Path, $updated, (New-Object Text.UTF8Encoding $false))
python runner\eval_runner.py drift --mode offline --fail-on-gate
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：成本告警线动态变为 `0.05 元`，需回填错案/异常 ID 由 **18 条**跳升为 **30 条**（全量 `D-001`–`D-030` 因单件成本高于 `0.05 元` 全部被捕获），退出码为 `EXIT_CODE=2`。若打印“没找到要改的那一行，请停下并手动改”，说明文件已被改动，停下核对后再继续。

```text
单件平均成本   : 0.1493 元（告警线 > 0.05 元）
高风险红线漏检 : 0（要求 = 0）
综合状态       : FAIL

[告警判定]
  - [红线状态] 正常（高风险红线漏检 = 0）
  - [P1 准确率漂移告警] 分派准确率 56.7% < 85%
  - [P1 成本异常告警] 单件平均成本 0.1493 元 > 0.05 元

[需回填黄金数据集的错案/异常 ID（共 30 条）]
  D-001, D-002, D-003, D-004, D-005, D-006, D-007, D-008, D-009, D-010, D-011, D-012, D-013, D-014, D-015, D-016, D-017, D-018, D-019, D-020, D-021, D-022, D-023, D-024, D-025, D-026, D-027, D-028, D-029, D-030
EXIT_CODE=2
```

**恢复方法**（必做，避免影响后续复跑）：

```powershell
Set-Location $lab
Move-Item -Force "config\domain_model_a.yaml.bak" "config\domain_model_a.yaml"
python runner\eval_runner.py drift --mode offline --fail-on-gate
Write-Host ("EXIT_CODE=" + $LASTEXITCODE)
```

期望看到：告警线恢复为 `0.10 元`，需回填错案/异常 ID 恢复为 **18 条**，退出码仍为 `EXIT_CODE=2`（因原始漂移数据仍触发双重 P1 告警）。

## 5 记录模板

将下面空白模板复制保存为你的实验记录，填入本次实跑证据（不含讲师参考答案）：

```text
# 实验 7 运维交接与持续改进 · 学员记录

- 学员 / 日期：
- 运行模式：offline / live（二选一）

## 一、智能体负责人（Owner）与维护四件套清单
| 角色 / 资产 | 责任人 | 存放位置 | 更新触发时机 | 撤场后是否可独立操作 |
|---|---|---|---|---|
| 技术负责人 | | | | [ ] 是 [ ] 否 |
| 业务专家负责人 | | | | [ ] 是 [ ] 否 |
| 运行手册（Runbook） | | | | [ ] 是 [ ] 否 |
| 评测套件 | | | | [ ] 是 [ ] 否 |
| 提示与配置 | | | | [ ] 是 [ ] 否 |
| 回滚流程 | | | | [ ] 是 [ ] 否 |

## 二、既有发布流程接入要点
- 提示变更：审查 → 回归评测 → 分阶段推出 → 回滚点：
- 工具变更：审查 → 回归评测 → 分阶段推出 → 回滚点：
- 模型变更：审查 → 回归评测 → 分阶段推出 → 回滚点：

## 三、漂移与成本告警处置单（对照 eval_runner.py drift）
- 分派准确率 / 告警线：
- 单件平均成本 / 告警线：
- 高风险红线漏检：
- 需回填黄金数据集 ID（共 条）：
  - 新产品线错派 ID：
  - 超长日志成本异常 ID：
- 免开会降级/回滚动作：

## 四、docs/old_sop.md 同步与可复用能力包沉淀核查
- old_sop.md 须同步修订条目：
- agent-skill/fde-ticket-delivery/SKILL.md 解耦核查：[ ] 底座不变 [ ] 本地模型独立
- 种子用户（Champions）接手演练记录（小改动 / 回归评测 / 回滚）：

## 五、反例变红与恢复记录
- 反例一（drift --fail-on-gate）关键行与退出码：
- 反例二（改 avg_cost_cny_max）告警线、回填条数与退出码：
- 恢复后告警线与回填条数：
```

## 6 收尾与清理

本实验不启动常驻后台服务，也没有打开本地端口。只需确认没有遗留 `.bak` 备份文件，并复核 `config/domain_model_a.yaml` 的三项门槛已还原为 `0.85` / `0` / `0.10`（后续实验 8 仍可继续在 `$HOME\fde-ticket-sandbox` 目录中执行）。

```powershell
Set-Location $lab
Test-Path "config\domain_model_a.yaml.bak"
Select-String -Path "config\domain_model_a.yaml" -Pattern "route_accuracy_min|critical_risk_miss_max|avg_cost_cny_max"
```

期望看到：第一行输出 `False`（备份已清理还原），后面三行分别显示 `0.85`、`0`、`0.10`。

```text
False
config\domain_model_a.yaml:68:  route_accuracy_min: 0.85
config\domain_model_a.yaml:69:  critical_risk_miss_max: 0
config\domain_model_a.yaml:70:  avg_cost_cny_max: 0.10
```

若不再继续实验 8，可直接手动删除 `$HOME\fde-ticket-sandbox` 目录；若要继续实验 8（可选综合演练），保留该目录即可。

## 进阶

有可用 OpenAI 兼容模型接口与密钥的学员，可用 `--mode live` 对漂移工单前 5 条做实机监测验证（默认 `--limit 5` 防误耗费用）。密钥只通过环境变量 `OPENAI_API_KEY` 传入，**绝不写入脚本、提示或任何提交文件**。

```powershell
Set-Location $lab
[Environment]::SetEnvironmentVariable("OPENAI_API_KEY", "<你的密钥>", "Process")
python runner\eval_runner.py drift --mode live --api-base "<OpenAI兼容接口地址>" --model "<模型名称>" --limit 5 --out "runner\live_drift_5.json"
```

本步未实跑（课程门禁默认零密钥离线模式；如在本地实机执行，请将 `<你的密钥>`、`<OpenAI兼容接口地址>` 与 `<模型名称>` 替换为自己的参数）。
