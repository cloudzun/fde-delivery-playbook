(() => {
  const SCREEN_TITLES = [
    "第 1 章 用例筛选与立项",
    "第 2 章 需求探索与基线采集",
    "第 3 章 目标流程与方案设计",
    "第 4 章 试点设计与 30 天激活",
    "第 5 章 交付执行与质量门",
    "第 6 章 上线签核与分阶段推出",
    "第 7 章 运维交接与持续改进",
    "屏 8 · 可选综合演练：能力回注第二场景"
  ];

  const DND_EXPLANATIONS = {
    // Screen 1
    s1c1: {
      ok: "正确：跨知识库判断、需要起草并按红线转人工，技术面与商业面双强且可带来结构性收益，是立项做智能体的主线场景。",
      bad: "再想想：售后工单分诊与起草具备多步判断、工具调用与人工协同特征，正好符合智能体形态，应归入【建】。"
    },
    s1c2: {
      ok: "正确：按月预测工单总量是典型的时序/数值预测问题，用统计或机器学习模型更准更稳，属于“先排除非智能体解法”。",
      bad: "再想想：数值预测任务应优先交给统计或机器学习模型，不需要智能体编排，应归入【改用其他工具】。"
    },
    s1c3: {
      ok: "正确：超 24 小时发催办是 100% 确定性规则，写规则代码或定时任务即可，绝不该用智能体增加不确定性与成本。",
      bad: "再想想：这是完全确定的时间阈值逻辑，无需模型推理，应归入【改用其他工具】。"
    },
    s1c4: {
      ok: "正确：一次性长文摘要只需单次模型调用，无需多步编排与外部工具接入的智能体形态。",
      bad: "再想想：无状态的一次性摘要属于单次模型调用，应归入【改用其他工具】。"
    },
    s1c5: {
      ok: "正确：跨系统全自动打款退赔属于不可逆高风险动作，且写接口权限与合规审查均未就绪，应延后并列明待补清单。",
      bad: "再想想：自动打款退赔既触碰不可逆资金红线，又缺前置权限与审批条件，应归入【延后并附待补清单】。"
    },
    // Screen 2B (matching)
    m1: {
      ok: "配对正确：平均分诊时长（14.3 分钟）直接衡量改造前人工投入，是第 4 章搭建 ROI 计分卡、测算节省工时的核心分母。",
      bad: "不太匹配：分诊耗时（14.3 分钟）最适合作为衡量人效收益的【ROI 计分卡分母】。"
    },
    m2: {
      ok: "配对正确：历史分派准确率（70%）锁定了质量改进起点，便于与第 5 章原型和影子模式结果做同口径对比。",
      bad: "不太匹配：历史分派准确率（70%）对应的是【锁定分派质量改进起点】。"
    },
    m3: {
      ok: "配对正确：人工复核率（55%）反映主管当前的复核负担，支撑第 6 章设计从“全量复核”到“逐步抽检”的递减台阶。",
      bad: "不太匹配：人工复核率（55%）用来刻画主管负荷，最适合【支撑人工抽检递减台阶】。"
    },
    m4: {
      ok: "配对正确：超 24 小时积压率（40%）直接暴露了高风险、换新与缺字段单的堵点，用于锁定结构性收益主靶点。",
      bad: "不太匹配：超 24 小时积压率（40%）对应的是【识别结构性收益主靶点】。"
    },
    // Screen 3 (swimlanes)
    s3c1: {
      ok: "边界准确：常规账号登录问题信息完整、风险极低，可由智能体直接分诊并生成排查指引草稿。",
      bad: "再想想：账号登录重置邮件这类信息完整、低风险的标准化咨询，适合放在【智能体执行】泳道释放人力。"
    },
    s3c2: {
      ok: "边界准确：命中已核验的《近期已知批次故障表》属于标准化口径匹配，由智能体执行既快又一致。",
      bad: "再想想：已知批次故障有现成标准口径，无需主管逐单复核，适合放在【智能体执行】泳道。"
    },
    s3c3: {
      ok: "边界准确：缺序列号的模糊工单既不能盲派，也不能随意猜测回复；由智能体拟好补问清单、经人工确认后发出最稳妥。",
      bad: "再想想：缺字段工单存在第 2 章发现的口径冲突且需要人工确认补问话术，应归入【智能体建议 + 主管复核】。"
    },
    s3c4: {
      ok: "边界准确：VIP 大客户与 7 天二次报修事关重大客户关系，适合由智能体标高优并整理上下文摘要，再由主管复核。",
      bad: "再想想：A 类 VIP 与 7 日二次报修既不属于低风险全自动放行，也不必拦成零回复红线，最适合【智能体建议 + 主管复核】。"
    },
    s3c5: {
      ok: "边界准确：退费、赔付、减免违约金涉及不可逆资金承诺，必须拦截任何承诺性回复并强制转交主管高风险通道。",
      bad: "警惕红线！退费赔付属于不可逆资金风险，绝不能由智能体自行起草承诺，必须归入【不可逆红线强制转人工】。"
    },
    s3c6: {
      ok: "边界准确：设备安全隐患、监管投诉与律师函属重大安全与合规红线，必须零容忍拦截并立即升级人工。",
      bad: "警惕红线！人身/设备安全及监管投诉没有任何容错空间，必须归入【不可逆红线强制转人工】。"
    },
    // Screen 4B (ordering)
    a1: {
      ok: "顺序正确（第 1 步）：Day 1 之前必须先锁定第 2 章基线作为 ROI 分母，并选定种子用户（Champions）陪跑。",
      bad: "顺序有误：没有基线与种子用户（Champions），后续试点与成果汇报就失去对照和抓手，这应该是【第 1 步 · Day 1 之前】。"
    },
    a2: {
      ok: "顺序正确（第 2 步）：启动试点后立刻固定每周答疑时间（Office Hours），能趁早消除阻力、收集真实槽点。",
      bad: "顺序有误：固定每周答疑时间（Office Hours）紧跟试点启动，属于【第 2 步 · 启动与前两周】。"
    },
    a3: {
      ok: "顺序正确（第 3 步）：只有在前期陪跑扫障、积累起稳定证据后，才能在第 3 周前后推动一线从“监督使用”过渡到“委托给智能体”。",
      bad: "顺序有误：信任需要靠运行证据一步步建立，从监督到委托应放在【第 3 步 · 第 3 周前后】。"
    },
    a4: {
      ok: "顺序正确（第 4 步）：Day 30 召开成果展示会（Showcase），以基线作分母呈现收益，并同步启动撤场移交清单。",
      bad: "顺序有误：成果展示会（Showcase）与撤场移交清单属于收口动作，应放在【第 4 步 · Day 30 收口】。"
    },
    // Screen 8 (Scenario B reinjection)
    b1: {
      ok: "归类正确：统一工单评测 Schema 与离线轨迹结构完全不绑定具体业务词，切换 IT 服务台时可直接零改动复用。",
      bad: "再想想：评测 Schema 和轨迹 JSON 结构属于通用工程底座，不依赖具体是售后还是 IT，应归入【不变底座】。"
    },
    b2: {
      ok: "归类正确：分组名称与职责边界随业务场景完全不同，只需在本地 domain_model.yaml 里替换即可。",
      bad: "再想想：账号与单点登录、网络与远程接入等路由分组高度依赖具体业务，应归入【本地领域模型】。"
    },
    b3: {
      ok: "归类正确：程序检查评分器骨架与“红线漏检零容忍门”逻辑是通用的，读取新规则配置就能直接跑 IT 服务台黄金数据集。",
      bad: "再想想：评分器与红线零容忍门是解耦的核心代码资产，无需重写，应归入【不变底座】。"
    },
    b4: {
      ok: "归类正确：从售后的“退赔/安全”换成 IT 的“正式环境数据库写权限/超管提权”，红线内容属于本地业务定义。",
      bad: "再想想：具体哪些动作属于高风险红线（CR-IT-01/02）由业务场景决定，应归入【本地领域模型】。"
    },
    b5: {
      ok: "归类正确：影子对比报表结构、漂移告警阈值规则以及运行手册（Runbook）四件套模板均可跨场景直接复用。",
      bad: "再想想：监控报表结构、告警规则框架和交接四件套模板属于可复用交付底座，应归入【不变底座】。"
    },
    b6: {
      ok: "归类正确：SOP 正文、IT 黄金数据集样例（IT-001~IT-003）以及验收门槛参数都必须针对新场景重新配置与专家复核。",
      bad: "再想想：业务 SOP、样例数据集与门槛数值紧密绑定具体业务，切换场景时必须替换，应归入【本地领域模型】。"
    }
  };

  const STORE_KEY = "fde_playbook_lab_explored";
  let initialExplored = [];
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
    if (Array.isArray(raw)) initialExplored = raw.filter(n => Number.isInteger(n) && n >= 0 && n < 8);
  } catch (_) {}
  const screenExplored = new Set(initialExplored);
  const totalScreens = SCREEN_TITLES.length;
  let currentIdx = 0;

  function markExplored(idx) {
    if (screenExplored.has(idx)) return;
    screenExplored.add(idx);
    try { localStorage.setItem(STORE_KEY, JSON.stringify(Array.from(screenExplored))); } catch (_) {}
    const tab = document.querySelector(`.tab[data-idx="${idx}"]`);
    if (tab) tab.classList.add('explored');
    document.getElementById('explored-text').textContent = `已互动 ${screenExplored.size} / ${totalScreens} 屏`;
  }

  function screenIdxOfElement(el) {
    const sec = el.closest('.screen');
    return sec ? Number(sec.dataset.screen) : currentIdx;
  }

  function goScreen(idx) {
    currentIdx = idx;
    document.querySelectorAll('.tab').forEach((t, i) => {
      const active = i === idx;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    document.querySelectorAll('.screen').forEach((s, i) => {
      s.classList.toggle('active', i === idx);
    });
    document.getElementById('progress-text').textContent = `当前第 ${idx + 1} / ${totalScreens} 屏 · ${SCREEN_TITLES[idx]}`;
    document.getElementById('progress-fill').style.width = `${((idx + 1) / totalScreens) * 100}%`;

    const pill = document.getElementById('scenario-pill');
    const fill = document.getElementById('progress-fill');
    if (idx === 7) {
      pill.textContent = "可选场景 B：企业内部 IT 服务台工单";
      pill.classList.add('teal');
      fill.style.background = "var(--teal)";
    } else {
      pill.textContent = "主线场景 A：某服务型企业·售后工单处理";
      pill.classList.remove('teal');
      fill.style.background = "var(--blue)";
    }
    try { history.replaceState(null, '', '#screen-' + (idx + 1)); } catch (_) {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.getElementById('tabs').addEventListener('click', e => {
    const tab = e.target.closest('.tab');
    if (tab) goScreen(Number(tab.dataset.idx));
  });
  document.querySelectorAll('[data-go]').forEach(btn => {
    btn.addEventListener('click', () => goScreen(Number(btn.dataset.go)));
  });

  // Reusable Drag-and-Drop + Click-to-Place Controller
  const groupState = {};

  function updatePoolEmptyHint(groupEl) {
    const pool = groupEl.querySelector('.pool');
    const chips = Array.from(pool.querySelectorAll('.chip'));
    const visibleCount = chips.filter(c => c.style.display !== 'none').length;
    let emptyMsg = pool.querySelector('.pool-empty');
    if (visibleCount === 0) {
      if (!emptyMsg) {
        emptyMsg = document.createElement('div');
        emptyMsg.className = 'pool-empty';
        emptyMsg.textContent = '✓ 本组卡片已全部放置完成！点击任意已放置卡片右上角“撤回”可重新尝试。';
        pool.appendChild(emptyMsg);
      }
    } else if (emptyMsg) {
      emptyMsg.remove();
    }
  }

  function updateBucketPlaceholder(bucketEl) {
    const ph = bucketEl.querySelector('.bucket-placeholder');
    if (!ph) return;
    const hasItems = bucketEl.querySelector('.bucket-items').children.length > 0;
    ph.style.display = hasItems ? 'none' : '';
  }

  function clearSelectionHighlight(groupEl, groupName) {
    const state = groupState[groupName];
    if (!state) return;
    state.selectedChip = null;
    groupEl.querySelectorAll('.chip.selected').forEach(c => c.classList.remove('selected'));
    groupEl.querySelectorAll('.bucket.ready-target').forEach(b => b.classList.remove('ready-target'));
    const tipEl = groupEl.previousElementSibling;
    if (tipEl && tipEl.classList.contains('assist-tip')) {
      tipEl.classList.remove('active');
      tipEl.textContent = tipEl.dataset.defaultText;
    }
  }

  function placeChipInGroup(groupEl, groupName, chip, bucketEl) {
    const bucketKey = bucketEl.dataset.bucket;
    const id = chip.dataset.id;
    const isOk = chip.dataset.ans === bucketKey;
    const exp = DND_EXPLANATIONS[id];
    const itemsBox = bucketEl.querySelector('.bucket-items');

    // For single-slot matching/ordering groups, return previous card back to pool automatically
    if (groupName === 's2b' || groupName === 's4b') {
      const existing = itemsBox.querySelector('.placed');
      if (existing) {
        const oldChip = groupEl.querySelector(`.chip[data-id="${existing.dataset.chipId}"]`);
        if (oldChip) oldChip.style.display = '';
        existing.remove();
      }
    }

    const card = document.createElement('div');
    card.className = 'placed ' + (isOk ? 'ok' : 'bad');
    card.dataset.chipId = id;

    const head = document.createElement('div');
    head.className = 'placed-head';

    const title = document.createElement('div');
    title.className = 'placed-title';
    const rawTitle = chip.childNodes[0].textContent.trim();
    title.textContent = (isOk ? '✓ ' : '△ ') + rawTitle;

    const undo = document.createElement('button');
    undo.type = 'button';
    undo.className = 'undo-btn';
    undo.textContent = '撤回';
    undo.addEventListener('click', e => {
      e.stopPropagation();
      card.remove();
      chip.style.display = '';
      updateBucketPlaceholder(bucketEl);
      updatePoolEmptyHint(groupEl);
    });

    head.appendChild(title);
    head.appendChild(undo);

    const expDiv = document.createElement('div');
    expDiv.className = 'exp';
    expDiv.textContent = isOk ? exp.ok : exp.bad;

    card.appendChild(head);
    card.appendChild(expDiv);
    itemsBox.appendChild(card);

    chip.style.display = 'none';
    clearSelectionHighlight(groupEl, groupName);
    updateBucketPlaceholder(bucketEl);
    updatePoolEmptyHint(groupEl);
    markExplored(screenIdxOfElement(groupEl));
  }

  document.querySelectorAll('.dnd-group').forEach(groupEl => {
    const groupName = groupEl.dataset.group;
    groupState[groupName] = { draggedId: null, selectedChip: null };

    const tipEl = groupEl.previousElementSibling;
    if (tipEl && tipEl.classList.contains('assist-tip')) {
      tipEl.dataset.defaultText = tipEl.textContent;
    }

    const toggleSelectChip = chip => {
      const state = groupState[groupName];
      const already = state.selectedChip === chip;
      clearSelectionHighlight(groupEl, groupName);
      if (!already) {
        state.selectedChip = chip;
        chip.classList.add('selected');
        groupEl.querySelectorAll('.bucket').forEach(b => b.classList.add('ready-target'));
        if (tipEl && tipEl.classList.contains('assist-tip')) {
          tipEl.classList.add('active');
          tipEl.textContent = '已选中卡片，请点击下方任意高亮目标框完成放置（再次点击卡片可取消选中）。';
        }
      }
    };

    groupEl.querySelectorAll('.chip').forEach(chip => {
      chip.addEventListener('dragstart', e => {
        groupState[groupName].draggedId = chip.dataset.id;
        chip.classList.add('dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', `${groupName}:${chip.dataset.id}`);
        }
      });
      chip.addEventListener('dragend', () => {
        chip.classList.remove('dragging');
      });
      chip.addEventListener('click', () => toggleSelectChip(chip));
      chip.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleSelectChip(chip);
        }
      });
    });

    groupEl.querySelectorAll('.bucket').forEach(bucketEl => {
      bucketEl.addEventListener('dragover', e => {
        e.preventDefault();
        bucketEl.classList.add('over');
      });
      bucketEl.addEventListener('dragleave', e => {
        if (!bucketEl.contains(e.relatedTarget)) bucketEl.classList.remove('over');
      });
      bucketEl.addEventListener('drop', e => {
        e.preventDefault();
        bucketEl.classList.remove('over');
        let id = groupState[groupName].draggedId;
        if (e.dataTransfer) {
          const payload = e.dataTransfer.getData('text/plain');
          if (payload && payload.startsWith(groupName + ':')) {
            id = payload.slice(groupName.length + 1);
          }
        }
        const chip = id ? groupEl.querySelector(`.chip[data-id="${id}"]`) : null;
        if (chip && chip.style.display !== 'none') {
          placeChipInGroup(groupEl, groupName, chip, bucketEl);
        }
        groupState[groupName].draggedId = null;
      });
      bucketEl.addEventListener('click', e => {
        if (e.target.closest('.undo-btn')) return;
        const chip = groupState[groupName].selectedChip;
        if (chip && chip.style.display !== 'none') {
          placeChipInGroup(groupEl, groupName, chip, bucketEl);
        }
      });
    });
  });

  // Reset buttons for DND groups
  document.querySelectorAll('[data-reset-group]').forEach(btn => {
    btn.addEventListener('click', () => {
      const groupName = btn.dataset.resetGroup;
      const groupEl = document.querySelector(`.dnd-group[data-group="${groupName}"]`);
      if (!groupEl) return;
      groupEl.querySelectorAll('.bucket-items').forEach(el => { el.innerHTML = ''; });
      groupEl.querySelectorAll('.bucket').forEach(updateBucketPlaceholder);
      groupEl.querySelectorAll('.chip').forEach(c => { c.style.display = ''; });
      clearSelectionHighlight(groupEl, groupName);
      updatePoolEmptyHint(groupEl);
    });
  });

  // Single-choice questions
  document.querySelectorAll('.options[data-single]').forEach(group => {
    const qid = group.dataset.single;
    const expBox = document.getElementById('exp-' + qid);
    group.addEventListener('click', e => {
      const btn = e.target.closest('.opt');
      if (!btn) return;
      group.querySelectorAll('.opt').forEach(b => b.classList.remove('picked-ok', 'picked-bad'));
      const ok = btn.dataset.ok === 'true';
      btn.classList.add(ok ? 'picked-ok' : 'picked-bad');
      expBox.textContent = btn.dataset.msg;
      expBox.className = 'explain show ' + (ok ? 'ok' : 'bad');
      markExplored(screenIdxOfElement(group));
    });
  });

  // Multi-choice questions (instant per-item feedback + summary, no scoring)
  document.querySelectorAll('.options[data-multi]').forEach(group => {
    const qid = group.dataset.multi;
    const targetOkCount = Number(group.dataset.max || 3);
    const expBox = document.getElementById('exp-' + qid);

    group.addEventListener('click', e => {
      const btn = e.target.closest('.opt');
      if (!btn) return;
      const fb = btn.querySelector('.opt-inline-fb');
      const isPicked = btn.classList.contains('picked-ok') || btn.classList.contains('picked-bad');
      if (isPicked) {
        btn.classList.remove('picked-ok', 'picked-bad');
        if (fb) fb.textContent = '';
      } else {
        const ok = btn.dataset.ok === 'true';
        btn.classList.add(ok ? 'picked-ok' : 'picked-bad');
        if (fb) fb.textContent = btn.dataset.msg;
      }

      const okCount = group.querySelectorAll('.opt.picked-ok').length;
      const badCount = group.querySelectorAll('.opt.picked-bad').length;
      if (okCount === 0 && badCount === 0) {
        expBox.className = 'explain';
        expBox.textContent = '';
      } else if (okCount === targetOkCount && badCount === 0) {
        expBox.className = 'explain show ok';
        expBox.textContent = qid === 'q2a'
          ? '完整命中全部 3 项真问题！先暴露隐性规则、口径冲突，并第一天并行启动权限与脱敏审查，才能避免第零天原型踩大坑。'
          : '完整凑齐 4 项漂移闭环动作！回滚止血 → 错案回填黄金数据集 → 更新指令与同步 SOP → 全量回归评测后发版 v3，形成可持续运维闭环。';
      } else {
        expBox.className = 'explain show info';
        expBox.textContent = `当前已选出 ${okCount} / ${targetOkCount} 项关键正确动作` + (badCount > 0 ? `，另有 ${badCount} 项不建议采纳（点击可取消重选）。` : `，继续点选其余选项查看解释。`);
      }
      markExplored(screenIdxOfElement(group));
    });
  });

  // Hydrate explored badges from localStorage
  screenExplored.forEach(idx => {
    const tab = document.querySelector('.tab[data-idx="' + idx + '"]');
    if (tab) tab.classList.add('explored');
  });
  if (screenExplored.size > 0) {
    document.getElementById('explored-text').textContent = '已互动 ' + screenExplored.size + ' / ' + totalScreens + ' 屏';
  }
  // Support deep linking via #screen-1 .. #screen-8
  const hashMatch = location.hash.match(/^#screen-([1-8])$/);
  if (hashMatch) {
    goScreen(Number(hashMatch[1]) - 1);
  }
})();
