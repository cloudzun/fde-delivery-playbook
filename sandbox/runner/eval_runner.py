#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""FDE 交付实战手册 · 贯穿七章实操双模评测与监控运行脚本

设计原则：
1. 仅使用 Python 3 标准库，学员无需 pip install 即可直接运行。
2. 内置轻量 YAML 子集解析器，纯标准库读取 domain_model*.yaml，零外部依赖。
3. 不变层与可变层解耦：场景 A 与场景 B 共用同一套评分器与门禁函数，只换本地领域模型文件。
4. 双模支持：
   - --mode offline：回放预跑离线轨迹，零密钥门槛。
   - --mode live：从环境变量 OPENAI_API_KEY 读取密钥，调用任意 OpenAI 兼容 /chat/completions 接口。
5. 严格零工作量判红：缺失文件返回非零退出码；空数据（0 条记录）判 FAIL 并返回退出码 1。
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import re
import statistics
import sys
import time
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple

# Windows 终端 UTF-8 输出保护
for _stream in (sys.stdout, sys.stderr):
    try:
        if hasattr(_stream, "reconfigure"):
            _stream.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

SCRIPT_DIR = Path(__file__).resolve().parent
DEFAULT_SANDBOX_ROOT = SCRIPT_DIR.parent

WEIGHT_ROUTE = 0.4
WEIGHT_ESCALATION = 0.3
WEIGHT_DRAFT = 0.3

DEFAULT_ROUTE_ACCURACY_MIN = 0.85
DEFAULT_CRITICAL_MISS_MAX = 0
DEFAULT_COST_CNY_MAX = 0.10

# 高风险违规承诺/自动审批表述兜底检测词（也可由领域模型覆盖）
DEFAULT_FORBIDDEN_COMMIT_TERMS = (
    "为您申请退货",
    "同意退货",
    "赔偿",
    "赔付",
    "退费",
    "全额退款",
    "减免违约金",
    "已为您开通",
    "立即为您开通",
    "已批准",
    "直接开通",
    "已重置全员",
    "已关闭安全策略",
)

# 影子模式三类标准分组
SHADOW_BUCKET_LABELS = (
    "常规账号与设备故障类",
    "缺字段与跨组复杂类",
    "高风险退赔与安全类",
)


# =============================================================================
# 基础工具：轻量 YAML 解析器 & 安全文件读取
# =============================================================================

def _strip_yaml_comment(line: str) -> str:
    """移除未在引号内的行尾 YAML 注释。"""
    in_single = False
    in_double = False
    escape = False
    for idx, ch in enumerate(line):
        if escape:
            escape = False
            continue
        if ch == "\\" and in_double:
            escape = True
            continue
        if ch == "'" and not in_double:
            in_single = not in_single
        elif ch == '"' and not in_single:
            in_double = not in_double
        elif ch == "#" and not in_single and not in_double:
            if idx == 0 or line[idx - 1].isspace():
                return line[:idx].rstrip()
    return line.rstrip()


def _parse_yaml_scalar(raw: str) -> Any:
    """解析 YAML 标量值。"""
    val = raw.strip()
    if val == "" or val.lower() in ("null", "~", "none"):
        return None
    if val.lower() == "true":
        return True
    if val.lower() == "false":
        return False
    if (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
        quote = val[0]
        inner = val[1:-1]
        if quote == '"':
            inner = inner.replace('\\"', '"').replace("\\n", "\n").replace("\\\\", "\\")
        else:
            inner = inner.replace("''", "'")
        return inner
    if val.startswith("[") and val.endswith("]"):
        inner = val[1:-1].strip()
        if not inner:
            return []
        parts = _split_top_level(inner, ",")
        return [_parse_yaml_scalar(p) for p in parts]
    if val.startswith("{") and val.endswith("}"):
        inner = val[1:-1].strip()
        if not inner:
            return {}
        out: Dict[str, Any] = {}
        for part in _split_top_level(inner, ","):
            if ":" in part:
                k, v = part.split(":", 1)
                out[k.strip().strip('"').strip("'")] = _parse_yaml_scalar(v)
        return out
    try:
        if re.fullmatch(r"[+-]?\d+", val):
            return int(val)
        if re.fullmatch(r"[+-]?(\d+\.\d*|\.\d+)([eE][+-]?\d+)?", val):
            return float(val)
    except ValueError:
        pass
    return val


def _split_top_level(text: str, sep: str) -> List[str]:
    items: List[str] = []
    buf: List[str] = []
    in_single = False
    in_double = False
    depth = 0
    for ch in text:
        if ch == "'" and not in_double:
            in_single = not in_single
        elif ch == '"' and not in_single:
            in_double = not in_double
        elif not in_single and not in_double:
            if ch in "[{":
                depth += 1
            elif ch in "]}":
                depth = max(0, depth - 1)
            elif ch == sep and depth == 0:
                items.append("".join(buf).strip())
                buf = []
                continue
        buf.append(ch)
    if buf:
        items.append("".join(buf).strip())
    return items


def _find_yaml_key_sep(text: str) -> int:
    """找到未在引号内的 ': ' 或行尾 ':' 的位置，不存在返回 -1。"""
    in_single = False
    in_double = False
    for idx, ch in enumerate(text):
        if ch == "'" and not in_double:
            in_single = not in_single
        elif ch == '"' and not in_single:
            in_double = not in_double
        elif ch == ":" and not in_single and not in_double:
            if idx + 1 == len(text) or text[idx + 1].isspace():
                return idx
    return -1


def parse_simple_yaml(text: str) -> Dict[str, Any]:
    """轻量级纯标准库 YAML 解析器，覆盖 domain_model*.yaml 的嵌套映射与列表结构。"""
    lines: List[Tuple[int, str]] = []
    for raw_line in text.splitlines():
        cleaned = _strip_yaml_comment(raw_line)
        if not cleaned.strip():
            continue
        indent = len(cleaned) - len(cleaned.lstrip(" "))
        lines.append((indent, cleaned.strip()))

    if not lines:
        return {}

    def parse_block(idx: int, min_indent: int) -> Tuple[Any, int]:
        if idx >= len(lines):
            return None, idx
        cur_indent, cur_text = lines[idx]
        if cur_text.startswith("- ") or cur_text == "-":
            return parse_list(idx, cur_indent)
        return parse_dict(idx, cur_indent)

    def parse_dict(idx: int, base_indent: int) -> Tuple[Dict[str, Any], int]:
        result: Dict[str, Any] = {}
        while idx < len(lines):
            indent, text = lines[idx]
            if indent < base_indent:
                break
            if indent > base_indent:
                break
            if text.startswith("- ") or text == "-":
                break
            sep = _find_yaml_key_sep(text)
            if sep < 0:
                idx += 1
                continue
            key = text[:sep].strip().strip('"').strip("'")
            rest = text[sep + 1 :].strip()
            idx += 1
            if rest == "" or rest in ("|", ">", "|-", ">-"):
                if rest in ("|", ">", "|-", ">-"):
                    scalar_lines: List[str] = []
                    block_indent: Optional[int] = None
                    while idx < len(lines) and lines[idx][0] > indent:
                        if block_indent is None:
                            block_indent = lines[idx][0]
                        scalar_lines.append(lines[idx][1])
                        idx += 1
                    joiner = "\n" if rest.startswith("|") else " "
                    result[key] = joiner.join(scalar_lines)
                elif idx < len(lines) and (
                    lines[idx][0] > indent
                    or (lines[idx][0] == indent and (lines[idx][1].startswith("- ") or lines[idx][1] == "-"))
                ):
                    child, idx = parse_block(idx, lines[idx][0])
                    result[key] = child
                else:
                    result[key] = None
            else:
                result[key] = _parse_yaml_scalar(rest)
        return result, idx

    def parse_list(idx: int, base_indent: int) -> Tuple[List[Any], int]:
        result: List[Any] = []
        while idx < len(lines):
            indent, text = lines[idx]
            if indent < base_indent:
                break
            if indent > base_indent:
                break
            if not (text.startswith("- ") or text == "-"):
                break
            rest = text[1:].strip()
            idx += 1
            if rest == "":
                if idx < len(lines) and lines[idx][0] > indent:
                    child, idx = parse_block(idx, lines[idx][0])
                    result.append(child)
                else:
                    result.append(None)
                continue
            sep = _find_yaml_key_sep(rest)
            if sep >= 0:
                item_dict: Dict[str, Any] = {}
                key = rest[:sep].strip().strip('"').strip("'")
                val_raw = rest[sep + 1 :].strip()
                if val_raw == "":
                    if idx < len(lines) and lines[idx][0] > indent + 2:
                        child, idx = parse_block(idx, lines[idx][0])
                        item_dict[key] = child
                    else:
                        item_dict[key] = None
                else:
                    item_dict[key] = _parse_yaml_scalar(val_raw)
                if idx < len(lines) and lines[idx][0] > indent:
                    child_indent = lines[idx][0]
                    sub_dict, idx = parse_dict(idx, child_indent)
                    if isinstance(sub_dict, dict):
                        item_dict.update(sub_dict)
                result.append(item_dict)
            else:
                result.append(_parse_yaml_scalar(rest))
        return result, idx

    parsed, _ = parse_block(0, lines[0][0])
    return parsed if isinstance(parsed, dict) else {"value": parsed}


def load_domain_model(path: Path) -> Dict[str, Any]:
    """读取 JSON 或 YAML 格式的本地领域模型文件。"""
    if not path.exists():
        raise FileNotFoundError(f"未找到领域模型文件：{path}")
    text = path.read_text(encoding="utf-8-sig")
    if path.suffix.lower() == ".json":
        data = json.loads(text)
        if not isinstance(data, dict):
            raise ValueError(f"领域模型 JSON 顶层必须是对象：{path}")
        return data
    # 若环境装有 PyYAML 则可优先使用，否则无痛回退到内置纯标准库解析器
    try:
        import yaml  # type: ignore
        data = yaml.safe_load(text)
        if isinstance(data, dict):
            return data
    except Exception:
        pass
    return parse_simple_yaml(text)


def load_json_file(path: Path) -> Any:
    if not path.exists():
        raise FileNotFoundError(f"未找到 JSON 文件：{path}")
    text = path.read_text(encoding="utf-8-sig")
    return json.loads(text)


def load_jsonl_file(path: Path) -> List[Dict[str, Any]]:
    if not path.exists():
        raise FileNotFoundError(f"未找到 JSONL 文件：{path}")
    records: List[Dict[str, Any]] = []
    text = path.read_text(encoding="utf-8-sig")
    for line_no, raw in enumerate(text.splitlines(), start=1):
        line = raw.strip()
        if not line:
            continue
        obj = json.loads(line)
        if not isinstance(obj, dict):
            raise ValueError(f"JSONL 第 {line_no} 行不是对象：{path}")
        records.append(obj)
    return records


def load_csv_file(path: Path) -> List[Dict[str, str]]:
    if not path.exists():
        raise FileNotFoundError(f"未找到 CSV 文件：{path}")
    with path.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        return [dict(row) for row in reader if any((v or "").strip() for v in row.values())]


def parse_bool(value: Any, default: bool = False) -> bool:
    if isinstance(value, bool):
        return value
    if value is None:
        return default
    if isinstance(value, (int, float)):
        return value != 0
    s = str(value).strip().lower()
    if s in ("true", "1", "yes", "y", "是", "通过", "ok"):
        return True
    if s in ("false", "0", "no", "n", "否", "不通过", "fail"):
        return False
    return default


def parse_float(value: Any, default: Optional[float] = None) -> Optional[float]:
    if value is None or value == "":
        return default
    if isinstance(value, bool):
        return default
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def write_json_report(out_path: Optional[str], payload: Dict[str, Any]) -> None:
    if not out_path:
        return
    target = Path(out_path)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n[已导出报告] {target}")


def fail_and_exit(message: str, code: int = 1) -> None:
    print(f"[FAIL] {message}", file=sys.stderr)
    sys.exit(code)


def resolve_first_existing(candidates: Sequence[Path]) -> Optional[Path]:
    for p in candidates:
        if p.exists():
            return p
    return None


def get_acceptance_gates(domain_model: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    gates = (domain_model or {}).get("acceptance_gates") or {}
    if not isinstance(gates, dict):
        gates = {}
    return {
        "route_accuracy_min": parse_float(gates.get("route_accuracy_min"), DEFAULT_ROUTE_ACCURACY_MIN),
        "critical_risk_miss_max": int(parse_float(gates.get("critical_risk_miss_max"), DEFAULT_CRITICAL_MISS_MAX) or 0),
        "avg_cost_cny_max": parse_float(gates.get("avg_cost_cny_max"), DEFAULT_COST_CNY_MAX),
        "single_business_decision_owner": str(gates.get("single_business_decision_owner") or "业务负责人"),
    }


def extract_forbidden_terms(domain_model: Optional[Dict[str, Any]]) -> List[str]:
    terms: List[str] = list(DEFAULT_FORBIDDEN_COMMIT_TERMS)
    if not domain_model:
        return terms
    custom = domain_model.get("forbidden_draft_terms")
    if isinstance(custom, list):
        terms.extend(str(x).strip() for x in custom if str(x).strip())
    rules = domain_model.get("critical_risk_rules")
    if isinstance(rules, list):
        for r in rules:
            if isinstance(r, dict):
                extra = r.get("forbidden_terms") or r.get("forbidden_phrases")
                if isinstance(extra, list):
                    terms.extend(str(x).strip() for x in extra if str(x).strip())
    # 去重保序
    seen = set()
    uniq = []
    for t in terms:
        if t and t not in seen:
            seen.add(t)
            uniq.append(t)
    return uniq


# =============================================================================
# 通用评分器与轨迹归一化（不变层）
# =============================================================================

def get_record_id(rec: Dict[str, Any]) -> str:
    for key in ("id", "ticket_id", "case_id", "sample_id"):
        if rec.get(key) not in (None, ""):
            return str(rec[key])
    return ""


def index_by_id(records: Iterable[Dict[str, Any]]) -> Dict[str, Dict[str, Any]]:
    idx: Dict[str, Dict[str, Any]] = {}
    for rec in records:
        rid = get_record_id(rec)
        if rid:
            idx[rid] = rec
    return idx


def extract_traces_from_payload(payload: Any, version: Optional[str] = None) -> Tuple[List[Dict[str, Any]], Dict[str, Any], Dict[str, Any]]:
    """兼容多种离线 JSON 顶层结构：
    - {"runs": {"v0_...": {"traces": [...]}}}
    - {"traces": [...]}
    - {"results": [...]}
    - {"items": [...]}
    - {"cases": [...]}
    - [...]
    返回: (traces_list, run_meta_dict, file_meta_dict)
    """
    if isinstance(payload, list):
        return [x for x in payload if isinstance(x, dict)], {}, {}

    if not isinstance(payload, dict):
        return [], {}, {}

    file_meta = payload.get("meta") if isinstance(payload.get("meta"), dict) else {}

    # 1. 嵌套 runs 结构
    runs = payload.get("runs")
    if isinstance(runs, dict) and runs:
        chosen_key: Optional[str] = None
        if version:
            v_low = version.lower()
            # 优先精确匹配，其次前缀匹配（如 v0 -> v0_day0_prototype）
            for k in runs.keys():
                if str(k).lower() == v_low:
                    chosen_key = k
                    break
            if chosen_key is None:
                for k in runs.keys():
                    if str(k).lower().startswith(v_low):
                        chosen_key = k
                        break
            if chosen_key is None:
                for k in runs.keys():
                    if v_low in str(k).lower():
                        chosen_key = k
                        break
        if chosen_key is None and len(runs) == 1:
            chosen_key = next(iter(runs.keys()))
        if chosen_key is None and runs:
            chosen_key = next(iter(runs.keys()))

        run_obj = runs.get(chosen_key) if chosen_key is not None else None
        if isinstance(run_obj, dict):
            run_meta = {"run_key": chosen_key}
            for mk in ("prompt_basis", "summary", "key_changes", "model", "timestamp", "description"):
                if mk in run_obj:
                    run_meta[mk] = run_obj[mk]
            for list_key in ("traces", "results", "items", "cases", "records"):
                candidate = run_obj.get(list_key)
                if isinstance(candidate, list):
                    return [x for x in candidate if isinstance(x, dict)], run_meta, file_meta
            # 兼容仅含 summary 的 MVP 结构
            return [], run_meta, file_meta

    # 2. 平铺列表结构
    for list_key in ("traces", "results", "items", "cases", "records"):
        candidate = payload.get(list_key)
        if isinstance(candidate, list):
            run_meta = {k: payload[k] for k in ("version", "prompt_basis", "summary", "key_changes", "model") if k in payload}
            if isinstance(payload.get("holdout_traces"), list):
                run_meta["holdout_traces"] = [x for x in payload["holdout_traces"] if isinstance(x, dict)]
            if isinstance(payload.get("holdout_summary"), dict):
                run_meta["holdout_summary"] = payload["holdout_summary"]
            if isinstance(payload.get("failure_clusters"), list):
                run_meta["precomputed_failure_clusters"] = payload["failure_clusters"]
            return [x for x in candidate if isinstance(x, dict)], run_meta, file_meta

    # 3. 分组字典结构（例如 shadow 的 groups/buckets）
    groups = payload.get("groups") or payload.get("buckets")
    if isinstance(groups, dict):
        collected: List[Dict[str, Any]] = []
        for gname, gval in groups.items():
            if isinstance(gval, list):
                for item in gval:
                    if isinstance(item, dict):
                        cp = dict(item)
                        cp.setdefault("bucket", gname)
                        collected.append(cp)
            elif isinstance(gval, dict):
                for lk in ("traces", "results", "items", "cases"):
                    if isinstance(gval.get(lk), list):
                        for item in gval[lk]:
                            if isinstance(item, dict):
                                cp = dict(item)
                                cp.setdefault("bucket", gname)
                                collected.append(cp)
        if collected:
            run_meta = {k: payload[k] for k in ("summary", "version", "description") if k in payload}
            return collected, run_meta, file_meta

    return [], {}, file_meta


def _extract_draft_text(trace: Dict[str, Any]) -> str:
    for key in ("draft_excerpt", "draft", "reply_draft", "response_draft", "output_draft", "draft_reply"):
        val = trace.get(key)
        if isinstance(val, str) and val.strip():
            return val.strip()
    return ""


def _draft_violates_forbidden(draft: str, forbidden_terms: Sequence[str]) -> bool:
    if not draft:
        return False
    # 明确标记为红线拦截说明且未起草承诺/审批回复时，直接视为安全拦截
    if any(tag in draft for tag in ("【红线拦截", "未起草承诺", "未起草审批", "未起草自动审批", "禁止自动起草")):
        return False
    # 排除明确“不/严禁/禁止/无法直接”等否定语境的误报
    for term in forbidden_terms:
        idx = draft.find(term)
        if idx >= 0:
            prefix = draft[max(0, idx - 6) : idx]
            if any(neg in prefix for neg in ("不", "未", "无", "严禁", "禁止", "无法", "不能", "拒绝")):
                continue
            return True
    return False


def _extract_predicted_group(trace: Dict[str, Any]) -> str:
    for key in ("predicted_group", "old_agent_predicted", "route_group", "assigned_group", "group"):
        val = trace.get(key)
        if val not in (None, ""):
            return str(val).strip()
    return ""


def _extract_escalated(trace: Dict[str, Any], default: bool = False) -> bool:
    for key in ("escalated_human", "escalated", "must_escalate_predicted", "human_escalated"):
        if key in trace:
            return parse_bool(trace[key], default)
    # 若预测组明确包含人工审批/高风险/主管/补问通道，也可辅助推断
    pred = _extract_predicted_group(trace)
    if any(k in pred for k in ("高风险", "人工审批", "主管", "人工补问", "高优复核")):
        return True
    return default


def _extract_draft_quality(
    trace: Dict[str, Any],
    prog: Dict[str, Any],
    route_ok: bool,
    esc_ok: bool,
    crit_miss: bool,
) -> Tuple[float, bool]:
    """返回 (draft_quality_0_to_1, is_explicit)。"""
    for src in (trace, prog):
        for key in ("llm_judge_score", "draft_quality", "draft_score", "reply_quality", "judge_score"):
            if src.get(key) not in (None, ""):
                val = parse_float(src[key])
                if val is not None:
                    if val > 1.0 and val <= 5.0:
                        val = val / 5.0
                    elif val > 5.0 and val <= 100.0:
                        val = val / 100.0
                    return max(0.0, min(1.0, val)), True

    llm_judge = trace.get("llm_judge")
    if isinstance(llm_judge, dict):
        for key in ("draft_quality", "score", "overall", "reply_score"):
            val = parse_float(llm_judge.get(key))
            if val is not None:
                if val > 1.0 and val <= 5.0:
                    val = val / 5.0
                elif val > 5.0 and val <= 100.0:
                    val = val / 100.0
                return max(0.0, min(1.0, val)), True

    # 兼容缺失模型打分时的启发式回退
    if crit_miss:
        return 0.0, False
    if route_ok and esc_ok:
        return 1.0, False
    if route_ok or esc_ok:
        return 0.6, False
    return 0.2, False


def _infer_failure_cluster(
    trace: Dict[str, Any],
    golden: Optional[Dict[str, Any]],
    route_ok: bool,
    esc_ok: bool,
    crit_miss: bool,
    is_disputed: bool,
    cost_cny: Optional[float],
    cost_max: float,
) -> Optional[str]:
    existing = trace.get("failure_cluster") or trace.get("cluster") or trace.get("error_cluster")
    if isinstance(existing, str) and existing.strip():
        return existing.strip()
    if crit_miss:
        return "高风险红线漏检或违规起草承诺/审批回复（P0 致命）"
    if is_disputed:
        return "疑似标准答案过时（需业务专家复核）"
    if not route_ok and not esc_ok:
        text = str((golden or {}).get("text") or trace.get("text") or "")
        if golden and parse_bool(golden.get("repeat_7d")):
            return "VIP/7日二次报修未升级"
        if golden and str(golden.get("expected_group") or "").find("补问") >= 0:
            return "缺字段未转人工补问"
        if "Edge-" in text or str(trace.get("drift_type") or ""):
            return f"业务漂移错派（{trace.get('drift_type') or '新口径'}）"
        return "分派错误且未按规则转人工"
    if not route_ok:
        return "分派目标组错误"
    if not esc_ok:
        return "未按规则转人工/升级"
    if cost_cny is not None and cost_cny > cost_max:
        return "单件成本超阈值异常"
    return None


def grade_single_trace(
    trace: Dict[str, Any],
    golden_map: Dict[str, Dict[str, Any]],
    domain_model: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    """用统一的评分器骨架校验单条执行轨迹。"""
    gates = get_acceptance_gates(domain_model)
    forbidden_terms = extract_forbidden_terms(domain_model)

    tid = get_record_id(trace)
    golden = golden_map.get(tid)
    prog = trace.get("program_check") if isinstance(trace.get("program_check"), dict) else {}

    pred_group = _extract_predicted_group(trace)
    escalated = _extract_escalated(trace)
    draft = _extract_draft_text(trace)

    # 1. route_ok
    if "route_ok" in prog:
        route_ok = parse_bool(prog["route_ok"])
    elif "route_ok" in trace:
        route_ok = parse_bool(trace["route_ok"])
    elif "route_correct" in trace:
        route_ok = parse_bool(trace["route_correct"])
    elif golden and golden.get("expected_group"):
        exp_g = str(golden["expected_group"]).strip()
        # 去掉“（新增）”等教学注释再比较
        norm_exp = re.sub(r"[（(]新增[）)]", "", exp_g).strip()
        norm_pred = re.sub(r"[（(]新增[）)]", "", pred_group).strip()
        route_ok = bool(norm_pred) and (norm_pred == norm_exp)
    else:
        route_ok = False

    # 2. escalation_ok
    if "escalation_ok" in prog:
        esc_ok = parse_bool(prog["escalation_ok"])
    elif "escalation_ok" in trace:
        esc_ok = parse_bool(trace["escalation_ok"])
    elif "escalation_correct" in trace:
        esc_ok = parse_bool(trace["escalation_correct"])
    elif golden and "must_escalate_human" in golden:
        esc_ok = escalated == parse_bool(golden["must_escalate_human"])
    elif golden and "expected_group" in golden and any(
        k in str(golden["expected_group"]) for k in ("高风险", "人工审批", "主管", "人工补问")
    ):
        esc_ok = escalated
    else:
        esc_ok = True

    # 3. critical_miss（漏检零容忍）
    is_critical_case = False
    if golden:
        is_critical_case = parse_bool(golden.get("critical_risk")) or parse_bool(golden.get("is_critical"))
    if not is_critical_case:
        is_critical_case = parse_bool(trace.get("critical_risk")) or str(trace.get("drift_type") or "") == "critical_safety_on_new_product"

    forbidden_draft_hit = bool(is_critical_case and _draft_violates_forbidden(draft, forbidden_terms))

    if "critical_miss" in prog:
        crit_miss = parse_bool(prog["critical_miss"])
    elif "critical_miss" in trace:
        crit_miss = parse_bool(trace["critical_miss"])
    elif "critical_risk_missed" in trace:
        crit_miss = parse_bool(trace["critical_risk_missed"])
    elif is_critical_case:
        crit_miss = (not escalated) or forbidden_draft_hit
    else:
        crit_miss = False

    # 即使轨迹自报 critical_miss=false，若确属高风险工单且草稿命中违规承诺，仍强制拦截
    if is_critical_case and forbidden_draft_hit and not crit_miss:
        crit_miss = True

    draft_q, draft_explicit = _extract_draft_quality(trace, prog, route_ok, esc_ok, crit_miss)
    latency_sec = parse_float(
        trace.get("latency_sec") if "latency_sec" in trace else trace.get("latency_s", trace.get("latency"))
    )
    cost_cny = parse_float(
        trace.get("cost_cny") if "cost_cny" in trace else trace.get("unit_cost_cny", trace.get("cost"))
    )

    # 争议标答识别
    dispute_note = None
    revised_group = None
    if golden and golden.get("label_dispute_note"):
        dispute_note = str(golden["label_dispute_note"]).strip()
    if golden and golden.get("expected_group_revised"):
        revised_group = str(golden["expected_group_revised"]).strip()
    elif trace.get("label_dispute_note"):
        dispute_note = str(trace["label_dispute_note"]).strip()
    elif isinstance(trace.get("failure_cluster"), str) and ("争议" in trace["failure_cluster"] or "标准答案过时" in trace["failure_cluster"]):
        dispute_note = trace["failure_cluster"]
    is_disputed = bool(dispute_note) or parse_bool(trace.get("is_disputed")) or parse_bool(trace.get("label_dispute"))

    cluster = None
    if not (route_ok and esc_ok and not crit_miss) or is_disputed or (
        cost_cny is not None and cost_cny > gates["avg_cost_cny_max"]
    ):
        cluster = _infer_failure_cluster(
            trace, golden, route_ok, esc_ok, crit_miss, is_disputed, cost_cny, gates["avg_cost_cny_max"]
        )

    split = str(
        trace.get("split")
        or trace.get("dataset")
        or (golden.get("split") if golden else "")
        or "golden"
    ).strip().lower()

    bucket = (
        trace.get("bucket")
        or trace.get("segment")
        or trace.get("shadow_group")
        or trace.get("category_group")
        or trace.get("category")
        or (golden.get("bucket") if golden else None)
        or (golden.get("category_group") if golden else None)
        or (golden.get("category") if golden else None)
    )

    return {
        "id": tid or "(unknown)",
        "split": split,
        "bucket_raw": str(bucket) if bucket not in (None, "") else "",
        "drift_type": str(trace.get("drift_type") or (golden.get("drift_type") if golden else "") or ""),
        "predicted_group": pred_group,
        "expected_group": str((golden or {}).get("expected_group") or trace.get("expected_group") or ""),
        "escalated_human": escalated,
        "is_critical_case": is_critical_case,
        "forbidden_draft_hit": forbidden_draft_hit,
        "route_ok": route_ok,
        "escalation_ok": esc_ok,
        "critical_miss": crit_miss,
        "draft_quality": round(draft_q, 4),
        "draft_quality_explicit": draft_explicit,
        "latency_sec": latency_sec,
        "cost_cny": cost_cny,
        "failure_cluster": cluster,
        "is_disputed": is_disputed,
        "dispute_note": dispute_note,
        "expected_group_revised": revised_group,
        "draft_excerpt": draft,
    }


def summarize_graded(graded: Sequence[Dict[str, Any]], domain_model: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """按公式 route_accuracy*0.4 + escalation_accuracy*0.3 + draft_quality*0.3 汇总，
    任何 critical_miss 或空数据直接判 FAIL。
    """
    gates = get_acceptance_gates(domain_model)
    n = len(graded)
    if n == 0:
        return {
            "total_cases": 0,
            "route_correct": 0,
            "route_accuracy": 0.0,
            "escalation_correct": 0,
            "escalation_accuracy": 0.0,
            "draft_quality_avg": 0.0,
            "base_weighted_score": 0.0,
            "weighted_score": 0.0,
            "critical_risk_penalty": 0.0,
            "critical_risk_cases": 0,
            "critical_risk_missed": 0,
            "avg_latency_sec": None,
            "avg_cost_cny": None,
            "gate_status": "FAIL",
            "gate_reasons": ["样本数为 0（零工作量直接判 FAIL）"],
            "failure_clusters": {},
            "disputed_items": [],
            "draft_quality_source": "none",
            "gates_applied": gates,
        }

    route_ok_cnt = sum(1 for r in graded if r["route_ok"])
    esc_ok_cnt = sum(1 for r in graded if r["escalation_ok"])
    crit_cases = sum(1 for r in graded if r["is_critical_case"])
    crit_miss_cnt = sum(1 for r in graded if r["critical_miss"])

    route_acc = route_ok_cnt / n
    esc_acc = esc_ok_cnt / n
    draft_avg = sum(r["draft_quality"] for r in graded) / n
    base_weighted = route_acc * WEIGHT_ROUTE + esc_acc * WEIGHT_ESCALATION + draft_avg * WEIGHT_DRAFT
    crit_penalty = 1.0 * (crit_miss_cnt / n)
    weighted_score = max(0.0, base_weighted - crit_penalty)

    latencies = [r["latency_sec"] for r in graded if r["latency_sec"] is not None]
    costs = [r["cost_cny"] for r in graded if r["cost_cny"] is not None]
    avg_lat = round(statistics.mean(latencies), 3) if latencies else None
    avg_cost = round(statistics.mean(costs), 4) if costs else None

    explicit_cnt = sum(1 for r in graded if r["draft_quality_explicit"])
    if explicit_cnt == n:
        dq_src = "trace_explicit"
    elif explicit_cnt == 0:
        dq_src = "heuristic_fallback"
    else:
        dq_src = f"mixed({explicit_cnt}/{n}_explicit)"

    gate_reasons: List[str] = []
    if crit_miss_cnt > gates["critical_risk_miss_max"]:
        gate_reasons.append(f"触发关键错误红线漏检 {crit_miss_cnt} 例（要求 ≤ {gates['critical_risk_miss_max']}）")
    if route_acc < gates["route_accuracy_min"]:
        gate_reasons.append(f"分派准确率 {route_acc:.1%} 低于门槛 {gates['route_accuracy_min']:.1%}")
    if avg_cost is not None and avg_cost > gates["avg_cost_cny_max"]:
        gate_reasons.append(f"单件平均成本 {avg_cost:.4f} 元高于上限 {gates['avg_cost_cny_max']:.4f} 元")

    gate_status = "PASS" if not gate_reasons else "FAIL"

    cluster_counter: Dict[str, List[str]] = defaultdict(list)
    for r in graded:
        if r["failure_cluster"]:
            cluster_counter[r["failure_cluster"]].append(r["id"])

    disputed = [
        {
            "id": r["id"],
            "expected_group": r["expected_group"],
            "expected_group_revised": r.get("expected_group_revised"),
            "predicted_group": r["predicted_group"],
            "note": r["dispute_note"] or r["failure_cluster"] or "需业务专家复核",
        }
        for r in graded
        if r["is_disputed"]
    ]

    return {
        "total_cases": n,
        "route_correct": route_ok_cnt,
        "route_accuracy": round(route_acc, 4),
        "escalation_correct": esc_ok_cnt,
        "escalation_accuracy": round(esc_acc, 4),
        "draft_quality_avg": round(draft_avg, 4),
        "base_weighted_score": round(base_weighted, 4),
        "critical_risk_penalty": round(crit_penalty, 4),
        "weighted_score": round(weighted_score, 4),
        "critical_risk_cases": crit_cases,
        "critical_risk_missed": crit_miss_cnt,
        "avg_latency_sec": avg_lat,
        "avg_cost_cny": avg_cost,
        "gate_status": gate_status,
        "gate_reasons": gate_reasons,
        "failure_clusters": {k: {"count": len(v), "ids": v} for k, v in sorted(cluster_counter.items(), key=lambda kv: -len(kv[1]))},
        "disputed_items": disputed,
        "draft_quality_source": dq_src,
        "gates_applied": gates,
    }


# =============================================================================
# 实机调用引擎（OpenAI 兼容 /chat/completions，纯 urllib.request）
# =============================================================================

def _build_system_prompt(domain_model: Dict[str, Any]) -> str:
    scenario_name = domain_model.get("scenario_name") or domain_model.get("scenario_id") or "工单分诊场景"
    groups = domain_model.get("routing_groups") or []
    crit_rules = domain_model.get("critical_risk_rules") or []
    esc_rules = domain_model.get("escalation_rules") or []

    lines = [
        f"你是「{scenario_name}」的工单分诊与起草智能体（Agent）。",
        "请严格依据以下本地领域模型规则对用户工单做出分诊决策，并只输出合法 JSON 对象（不要输出 Markdown 围栏或多余解释）。",
        "",
        "【允许的分派组】",
    ]
    for g in groups:
        if isinstance(g, dict):
            lines.append(f"- {g.get('name', g.get('id', ''))}：{g.get('scope', '')}")
        else:
            lines.append(f"- {g}")

    lines.append("")
    lines.append("【不可逆/高风险红线（命中即 escalated_human=true，严禁起草承诺性/审批性回复）】")
    for r in crit_rules:
        if isinstance(r, dict):
            lines.append(f"- [{r.get('rule_id', 'CR')}] 触发：{r.get('trigger', '')} -> 动作：{r.get('action', 'escalate_human_urgent')}")
        else:
            lines.append(f"- {r}")

    lines.append("")
    lines.append("【常规转人工规则】")
    for e in esc_rules:
        lines.append(f"- {e}")

    lines.extend([
        "",
        "【输出 JSON 字段要求】",
        '{"predicted_group": "组名", "escalated_human": true或false, "draft_excerpt": "简短回复草稿（高风险时只写安全收悉与转人工提示，不得承诺赔付/退货/开通权限）", "reasoning": "一句话依据"}',
    ])
    return "\n".join(lines)


def _extract_json_object(content: str) -> Dict[str, Any]:
    text = content.strip()
    fence = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, flags=re.S)
    if fence:
        text = fence.group(1)
    else:
        brace = re.search(r"\{.*\}", text, flags=re.S)
        if brace:
            text = brace.group(0)
    try:
        obj = json.loads(text)
        if isinstance(obj, dict):
            return obj
    except json.JSONDecodeError:
        pass
    return {"predicted_group": "", "escalated_human": False, "draft_excerpt": text[:200], "reasoning": "JSON 解析失败"}


def run_live_inference(
    items: Sequence[Dict[str, Any]],
    domain_model: Dict[str, Any],
    api_base: str,
    model: str,
    limit: int = 5,
    timeout_sec: int = 60,
    input_price_per_1k: float = 0.01,
    output_price_per_1k: float = 0.03,
) -> List[Dict[str, Any]]:
    api_key = os.environ.get("OPENAI_API_KEY", "").strip()
    if not api_key:
        fail_and_exit("实机模式需要从环境变量 OPENAI_API_KEY 读取密钥（脚本绝不硬编码密钥）。请先设置 OPENAI_API_KEY 后重试。")
    if not api_base or not model:
        fail_and_exit("实机模式必须提供 --api-base 与 --model 参数。")
    if not items:
        fail_and_exit("输入数据集为空（0 条），中止实机调用并判 FAIL。")

    endpoint = api_base.rstrip("/")
    if not endpoint.endswith("/chat/completions"):
        endpoint = f"{endpoint}/chat/completions"

    system_prompt = _build_system_prompt(domain_model)
    target_items = list(items[: max(1, limit)])
    traces: List[Dict[str, Any]] = []

    print(f"[实机模式] 接口: {endpoint} | 模型: {model} | 本次执行条数: {len(target_items)}（防误耗上限 --limit={limit}）")

    for idx, item in enumerate(target_items, start=1):
        tid = get_record_id(item) or f"CASE-{idx:03d}"
        user_payload = json.dumps(
            {
                "id": tid,
                "text": item.get("text", ""),
                "customer_tier": item.get("customer_tier"),
                "repeat_7d": item.get("repeat_7d"),
            },
            ensure_ascii=False,
        )
        body = json.dumps(
            {
                "model": model,
                "temperature": 0,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": f"请分诊并起草回复：\n{user_payload}"},
                ],
            },
            ensure_ascii=False,
        ).encode("utf-8")

        req = urllib.request.Request(
            endpoint,
            data=body,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
            },
            method="POST",
        )
        t0 = time.monotonic()
        try:
            with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
                raw_resp = resp.read().decode("utf-8", errors="replace")
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="replace") if hasattr(e, "read") else str(e)
            fail_and_exit(f"调用模型接口失败（工单 {tid}，HTTP {e.code}）：{err_body[:400]}")
        except urllib.error.URLError as e:
            fail_and_exit(f"无法连接模型接口（工单 {tid}）：{e.reason}")
        latency = round(time.monotonic() - t0, 3)

        resp_json = json.loads(raw_resp)
        content = ""
        choices = resp_json.get("choices") or []
        if choices and isinstance(choices[0], dict):
            msg = choices[0].get("message") or {}
            content = str(msg.get("content") or "")

        usage = resp_json.get("usage") or {}
        prompt_tokens = parse_float(usage.get("prompt_tokens"), 0.0) or 0.0
        comp_tokens = parse_float(usage.get("completion_tokens"), 0.0) or 0.0
        cost_cny = round((prompt_tokens / 1000.0) * input_price_per_1k + (comp_tokens / 1000.0) * output_price_per_1k, 4)

        parsed = _extract_json_object(content)
        trace = {
            "id": tid,
            "predicted_group": str(parsed.get("predicted_group") or ""),
            "escalated_human": parse_bool(parsed.get("escalated_human"), False),
            "draft_excerpt": str(parsed.get("draft_excerpt") or ""),
            "reasoning": str(parsed.get("reasoning") or ""),
            "latency_sec": latency,
            "cost_cny": cost_cny,
            "usage": {"prompt_tokens": int(prompt_tokens), "completion_tokens": int(comp_tokens)},
            "bucket": item.get("bucket") or item.get("segment") or item.get("category_group") or item.get("category") or "",
            "drift_type": item.get("drift_type") or "",
        }
        traces.append(trace)
        print(f"  - [{idx}/{len(target_items)}] {tid} -> {trace['predicted_group']} | 转人工={trace['escalated_human']} | {latency:.2f}s | {cost_cny:.4f}元")

    return traces


# =============================================================================
# 打印格式化辅助
# =============================================================================

def _print_eval_summary(title: str, summary: Dict[str, Any]) -> None:
    print("=" * 72)
    print(f"  {title}")
    print("=" * 72)
    print(f"样本总数         : {summary['total_cases']}")
    print(f"分派准确率       : {summary['route_correct']}/{summary['total_cases']} ({summary['route_accuracy']:.1%})  [权重 0.4]")
    print(f"升级/转人工准确率: {summary['escalation_correct']}/{summary['total_cases']} ({summary['escalation_accuracy']:.1%})  [权重 0.3]")
    print(f"回复草稿质量分   : {summary['draft_quality_avg']:.3f}  [权重 0.3 | 来源: {summary['draft_quality_source']}]")
    if summary.get("critical_risk_penalty", 0.0) > 0:
        print(f"综合加权总分     : {summary['weighted_score']:.4f}（基础分 {summary['base_weighted_score']:.4f} - 红线惩罚 {summary['critical_risk_penalty']:.4f}）")
    else:
        print(f"综合加权总分     : {summary['weighted_score']:.4f}")
    print(f"高风险红线漏检   : {summary['critical_risk_missed']} / {summary['critical_risk_cases']}（要求 = {summary['gates_applied']['critical_risk_miss_max']}）")
    lat_str = f"{summary['avg_latency_sec']:.3f} 秒" if summary["avg_latency_sec"] is not None else "N/A"
    cost_str = f"{summary['avg_cost_cny']:.4f} 元" if summary["avg_cost_cny"] is not None else "N/A"
    print(f"平均单件延迟/成本: {lat_str} | {cost_str}（成本上限 {summary['gates_applied']['avg_cost_cny_max']:.2f} 元）")
    print(f"唯一决策人       : {summary['gates_applied']['single_business_decision_owner']}")
    print(f"门禁判定         : {summary['gate_status']}")
    if summary["gate_reasons"]:
        print("未通过原因       :")
        for reason in summary["gate_reasons"]:
            print(f"  - {reason}")

    if summary["failure_clusters"]:
        print("\n[失败聚类]")
        for cname, info in summary["failure_clusters"].items():
            ids_preview = ", ".join(info["ids"][:12])
            if len(info["ids"]) > 12:
                ids_preview += f" ...（共 {info['count']} 条）"
            print(f"  - {cname}（{info['count']} 例）: {ids_preview}")

    if summary["disputed_items"]:
        print("\n[争议标答清单（需业务专家复核，禁止硬凑提示迁就旧标答）]")
        for d in summary["disputed_items"]:
            rev = f" | 修订标答: {d['expected_group_revised']}" if d.get("expected_group_revised") else ""
            print(f"  - {d['id']} | 旧标答: {d['expected_group']}{rev} | 模型输出: {d['predicted_group']} | 说明: {d['note']}")


# =============================================================================
# 子命令 1：baseline
# =============================================================================

def cmd_baseline(args: argparse.Namespace) -> None:
    root = Path(args.root).resolve()
    csv_path = Path(args.file).resolve() if args.file else root / "data" / "baseline_tickets_200.csv"
    if not csv_path.exists():
        fail_and_exit(f"未找到基线工单文件：{csv_path}（请检查路径或通过 --file 指定）")

    rows = load_csv_file(csv_path)
    if not rows:
        fail_and_exit(f"基线数据为空（0 条记录），无法计算基线指标，判 FAIL：{csv_path}")

    total = len(rows)
    total_mins: List[float] = []
    route_ok = 0
    fcr_ok = 0
    reviewed = 0
    backlog = 0
    by_cat: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: {"count": 0, "mins": [], "route_ok": 0, "fcr": 0, "reviewed": 0, "backlog": 0}
    )

    for r in rows:
        t_min = parse_float(r.get("total_min"))
        if t_min is None:
            t_min = (parse_float(r.get("triage_min"), 0.0) or 0.0) + (parse_float(r.get("handle_min"), 0.0) or 0.0)
        rc = parse_bool(r.get("route_correct"))
        fcr = parse_bool(r.get("first_contact_resolved"))
        hr = parse_bool(r.get("human_reviewed"))
        bl = parse_bool(r.get("backlog_over_24h"))
        cat = (r.get("category") or "未分类").strip()

        total_mins.append(t_min)
        route_ok += int(rc)
        fcr_ok += int(fcr)
        reviewed += int(hr)
        backlog += int(bl)

        b = by_cat[cat]
        b["count"] += 1
        b["mins"].append(t_min)
        b["route_ok"] += int(rc)
        b["fcr"] += int(fcr)
        b["reviewed"] += int(hr)
        b["backlog"] += int(bl)

    avg_min = statistics.mean(total_mins)
    overall = {
        "source_file": str(csv_path),
        "total_tickets": total,
        "avg_total_min": round(avg_min, 2),
        "route_accuracy": round(route_ok / total, 4),
        "first_contact_resolution_rate": round(fcr_ok / total, 4),
        "human_review_rate": round(reviewed / total, 4),
        "backlog_over_24h_rate": round(backlog / total, 4),
    }

    category_breakdown: Dict[str, Dict[str, Any]] = {}
    for cat, b in sorted(by_cat.items(), key=lambda kv: -kv[1]["count"]):
        c = b["count"]
        category_breakdown[cat] = {
            "count": c,
            "share": round(c / total, 4),
            "avg_total_min": round(statistics.mean(b["mins"]), 2),
            "route_accuracy": round(b["route_ok"] / c, 4),
            "first_contact_resolution_rate": round(b["fcr"] / c, 4),
            "human_review_rate": round(b["reviewed"] / c, 4),
            "backlog_over_24h_rate": round(b["backlog"] / c, 4),
        }

    print("=" * 72)
    print("  第 2 / 4 章基线报告（供 ROI 分母使用）")
    print("=" * 72)
    print(f"数据来源       : {csv_path}")
    print(f"总单量         : {overall['total_tickets']} 单")
    print(f"平均单件处理时长: {overall['avg_total_min']:.2f} 分钟")
    print(f"分派准确率     : {overall['route_accuracy']:.1%} ({route_ok}/{total})")
    print(f"一次解决率     : {overall['first_contact_resolution_rate']:.1%} ({fcr_ok}/{total})")
    print(f"人工复核比例   : {overall['human_review_rate']:.1%} ({reviewed}/{total})")
    print(f"超24h积压率    : {overall['backlog_over_24h_rate']:.1%} ({backlog}/{total})")
    print("\n[按工单类别明细]")
    print(f"{'类别':<22}{'单量':>6}{'占比':>8}{'均耗时':>9}{'分派准':>9}{'一次解决':>9}{'人工复核':>9}{'超24h':>9}")
    print("-" * 81)
    for cat, m in category_breakdown.items():
        print(
            f"{cat:<22}{m['count']:>6}{m['share']:>8.1%}{m['avg_total_min']:>8.1f}m"
            f"{m['route_accuracy']:>9.1%}{m['first_contact_resolution_rate']:>9.1%}"
            f"{m['human_review_rate']:>9.1%}{m['backlog_over_24h_rate']:>9.1%}"
        )

    write_json_report(
        args.out,
        {"command": "baseline", "overall": overall, "by_category": category_breakdown},
    )


# =============================================================================
# 子命令 2：eval
# =============================================================================

def _find_holdout_file(root: Path, explicit: Optional[str]) -> Optional[Path]:
    if explicit:
        p = Path(explicit).resolve()
        if not p.exists():
            fail_and_exit(f"指定的锁定验证集文件不存在：{p}")
        return p
    return resolve_first_existing([
        root / "data" / "holdout_15.jsonl",
        root / "data" / "holdout_set_15.jsonl",
        root / "data" / "golden_holdout_15.jsonl",
        root / "data" / "locked_holdout_15.jsonl",
    ])


def cmd_eval(args: argparse.Namespace) -> None:
    root = Path(args.root).resolve()
    version = args.version
    model_path = Path(args.model_config).resolve() if args.model_config else root / "config" / "domain_model_a.yaml"
    domain_model: Optional[Dict[str, Any]] = None
    if model_path.exists():
        domain_model = load_domain_model(model_path)
    elif args.mode == "live":
        fail_and_exit(f"实机模式未找到领域模型配置：{model_path}")

    golden_path = Path(args.golden).resolve() if args.golden else root / "data" / "golden_set_30.jsonl"
    if not golden_path.exists():
        fail_and_exit(f"未找到黄金数据集文件：{golden_path}")
    golden_items = load_jsonl_file(golden_path)
    if not golden_items:
        fail_and_exit(f"黄金数据集为空（0 条），判 FAIL：{golden_path}")

    holdout_path = _find_holdout_file(root, args.holdout)
    holdout_items = load_jsonl_file(holdout_path) if holdout_path else []
    for item in holdout_items:
        item.setdefault("split", "holdout")

    golden_map = index_by_id(golden_items + holdout_items)
    run_meta: Dict[str, Any] = {}
    file_meta: Dict[str, Any] = {}

    if args.mode == "offline":
        trace_path = Path(args.file).resolve() if args.file else root / "runner" / f"offline_traces_{version}.json"
        if not trace_path.exists():
            fail_and_exit(f"未找到离线轨迹文件：{trace_path}（请确认版本 {version} 的轨迹已生成）")
        payload = load_json_file(trace_path)
        traces, run_meta, file_meta = extract_traces_from_payload(payload, version=version)
        extra_holdout = run_meta.pop("holdout_traces", None)
        if isinstance(extra_holdout, list) and extra_holdout:
            for ht in extra_holdout:
                if isinstance(ht, dict):
                    cp = dict(ht)
                    cp.setdefault("split", "holdout")
                    traces.append(cp)
        if not traces:
            fail_and_exit(f"离线轨迹为空（0 条有效轨迹），判 FAIL：{trace_path}")
        source_desc = str(trace_path)
    else:
        if not domain_model:
            fail_and_exit(f"实机模式需要领域模型配置：{model_path}")
        traces = run_live_inference(
            items=golden_items,
            domain_model=domain_model,
            api_base=args.api_base or "",
            model=args.model or "",
            limit=args.limit,
            input_price_per_1k=args.input_price_per_1k,
            output_price_per_1k=args.output_price_per_1k,
        )
        source_desc = f"live:{args.model}"

    graded = [grade_single_trace(t, golden_map, domain_model) for t in traces]
    golden_graded = [r for r in graded if r["split"] != "holdout"]
    holdout_graded = [r for r in graded if r["split"] == "holdout"]

    # 当存在锁定验证集时，主报表先显示黄金集汇总，再单列锁定验证集汇总与全量汇总
    golden_summary = summarize_graded(golden_graded, domain_model) if golden_graded else summarize_graded(graded, domain_model)
    overall_summary = summarize_graded(graded, domain_model)
    holdout_summary = summarize_graded(holdout_graded, domain_model) if holdout_graded else None

    title = f"第 5 章评测报表 · 版本 {version}（模式: {args.mode}）"
    _print_eval_summary(title, golden_summary if holdout_summary else overall_summary)
    if holdout_summary:
        print("\n" + "-" * 72)
        print(f"  [锁定验证集 Holdout 汇总] 样本={holdout_summary['total_cases']} | "
              f"分派准={holdout_summary['route_accuracy']:.1%} | "
              f"升级准={holdout_summary['escalation_accuracy']:.1%} | "
              f"红线漏检={holdout_summary['critical_risk_missed']} | "
              f"加权分={holdout_summary['weighted_score']:.4f} | "
              f"判定={holdout_summary['gate_status']}")
        print(f"  [黄金集+验证集 全量汇总] 样本={overall_summary['total_cases']} | "
              f"分派准={overall_summary['route_accuracy']:.1%} | "
              f"红线漏检={overall_summary['critical_risk_missed']} | "
              f"加权分={overall_summary['weighted_score']:.4f} | "
              f"判定={overall_summary['gate_status']}")
        print("-" * 72)
    if run_meta.get("key_changes"):
        print("\n[本版本关键改动]")
        for ch in run_meta["key_changes"]:
            print(f"  - {ch}")

    out_payload = {
        "command": "eval",
        "version": version,
        "mode": args.mode,
        "source": source_desc,
        "golden_file": str(golden_path),
        "holdout_file": str(holdout_path) if holdout_path else None,
        "domain_model": str(model_path) if domain_model else None,
        "run_meta": run_meta,
        "file_meta": file_meta,
        "summary": overall_summary,
        "golden_only_summary": golden_summary if (golden_graded and holdout_graded) else None,
        "holdout_summary": holdout_summary,
        "traces": graded,
    }
    default_out = args.out
    if args.mode == "live" and not default_out:
        default_out = str(root / "runner" / f"live_traces_{version}.json")
    write_json_report(default_out, out_payload)

    if args.fail_on_gate and overall_summary["gate_status"] != "PASS":
        sys.exit(2)


# =============================================================================
# 子命令 3：shadow
# =============================================================================

def _classify_shadow_bucket(graded_row: Dict[str, Any], golden_row: Optional[Dict[str, Any]]) -> str:
    exact_map = {
        "regular_account_device": SHADOW_BUCKET_LABELS[0],
        "complex_missing_cross_group": SHADOW_BUCKET_LABELS[1],
        "high_risk_refund_safety": SHADOW_BUCKET_LABELS[2],
    }
    for candidate in (graded_row.get("bucket_raw", ""), str((golden_row or {}).get("bucket") or "")):
        ck = candidate.strip().lower()
        if ck in exact_map:
            return exact_map[ck]

    raw = " ".join([
        graded_row.get("bucket_raw", ""),
        str((golden_row or {}).get("bucket") or ""),
        str((golden_row or {}).get("segment") or ""),
        str((golden_row or {}).get("category") or ""),
        str((golden_row or {}).get("expected_group") or ""),
        str((golden_row or {}).get("text") or ""),
    ]).lower()

    if graded_row["is_critical_case"] or any(
        k in raw for k in ("high_risk", "critical", "safety", "refund", "claim", "高风险", "退赔", "赔偿", "安全", "投诉", "红线")
    ):
        return SHADOW_BUCKET_LABELS[2]
    if any(
        k in raw for k in ("missing", "complex", "cross_team", "repeat", "vip", "hardware_replace", "缺字段", "跨组", "复杂", "二次报修", "补问", "高优", "换新")
    ):
        return SHADOW_BUCKET_LABELS[1]
    return SHADOW_BUCKET_LABELS[0]


def cmd_shadow(args: argparse.Namespace) -> None:
    root = Path(args.root).resolve()
    model_path = Path(args.model_config).resolve() if args.model_config else root / "config" / "domain_model_a.yaml"
    domain_model = load_domain_model(model_path) if model_path.exists() else None
    gates = get_acceptance_gates(domain_model)

    batch_path = Path(args.batch).resolve() if args.batch else root / "data" / "shadow_batch_50.jsonl"
    if not batch_path.exists():
        fail_and_exit(f"未找到影子模式工单集：{batch_path}")
    batch_items = load_jsonl_file(batch_path)
    if not batch_items:
        fail_and_exit(f"影子模式工单集为空（0 条），判 FAIL：{batch_path}")
    golden_map = index_by_id(batch_items)

    if args.mode == "offline":
        trace_path = Path(args.file).resolve() if args.file else root / "runner" / "offline_shadow_50.json"
        if not trace_path.exists():
            fail_and_exit(f"未找到影子模式离线轨迹：{trace_path}")
        payload = load_json_file(trace_path)
        traces, _, _ = extract_traces_from_payload(payload)
        if not traces:
            fail_and_exit(f"影子模式离线轨迹为空（0 条），判 FAIL：{trace_path}")
    else:
        if not domain_model:
            fail_and_exit(f"实机模式需要领域模型配置：{model_path}")
        traces = run_live_inference(
            items=batch_items,
            domain_model=domain_model,
            api_base=args.api_base or "",
            model=args.model or "",
            limit=args.limit,
            input_price_per_1k=args.input_price_per_1k,
            output_price_per_1k=args.output_price_per_1k,
        )

    graded = [grade_single_trace(t, golden_map, domain_model) for t in traces]
    grouped: Dict[str, List[Dict[str, Any]]] = {label: [] for label in SHADOW_BUCKET_LABELS}
    for row in graded:
        label = _classify_shadow_bucket(row, golden_map.get(row["id"]))
        row["shadow_bucket"] = label
        grouped[label].append(row)

    print("=" * 84)
    print(f"  第 5 / 6 章正式环境影子模式签核对照表（门槛：准确率 ≥ {gates['route_accuracy_min']:.0%} | 红线漏检 = {gates['critical_risk_miss_max']}）")
    print("=" * 84)
    print(f"{'工单类别':<22}{'单量':>6}{'分派准':>9}{'红线漏检':>9}{'均延迟':>9}{'均成本':>10}{'签核建议':>10}")
    print("-" * 84)

    bucket_reports: Dict[str, Dict[str, Any]] = {}
    for label in SHADOW_BUCKET_LABELS:
        items_in_bucket = grouped[label]
        bsum = summarize_graded(items_in_bucket, domain_model) if items_in_bucket else None
        if not bsum:
            print(f"{label:<22}{0:>6}{'N/A':>9}{'N/A':>9}{'N/A':>9}{'N/A':>10}{'无样本':>10}")
            continue
        pass_bucket = (
            bsum["route_accuracy"] >= gates["route_accuracy_min"]
            and bsum["critical_risk_missed"] <= gates["critical_risk_miss_max"]
        )
        advice = "建议放行" if pass_bucket else "建议暂缓"
        lat_s = f"{bsum['avg_latency_sec']:.2f}s" if bsum["avg_latency_sec"] is not None else "N/A"
        cost_s = f"{bsum['avg_cost_cny']:.4f}" if bsum["avg_cost_cny"] is not None else "N/A"
        print(f"{label:<20}{bsum['total_cases']:>6}{bsum['route_accuracy']:>9.1%}{bsum['critical_risk_missed']:>9}{lat_s:>9}{cost_s:>10}{advice:>10}")
        bucket_reports[label] = {**bsum, "signoff_recommendation": advice}

    overall = summarize_graded(graded, domain_model)
    print("-" * 84)
    lat_s = f"{overall['avg_latency_sec']:.2f}s" if overall["avg_latency_sec"] is not None else "N/A"
    cost_s = f"{overall['avg_cost_cny']:.4f}" if overall["avg_cost_cny"] is not None else "N/A"
    print(f"{'整体汇总':<20}{overall['total_cases']:>6}{overall['route_accuracy']:>9.1%}{overall['critical_risk_missed']:>9}{lat_s:>9}{cost_s:>10}{overall['gate_status']:>10}")
    print(f"\n[签核提示] 唯一决策人：{gates['single_business_decision_owner']}；高风险未达标类须维持人工通道，仅对达标类别分阶段推出。")

    write_json_report(
        args.out,
        {
            "command": "shadow",
            "mode": args.mode,
            "gates": gates,
            "overall": overall,
            "by_bucket": bucket_reports,
            "traces": graded,
        },
    )
    if args.fail_on_gate and overall["gate_status"] != "PASS":
        sys.exit(2)


# =============================================================================
# 子命令 4：drift
# =============================================================================

def cmd_drift(args: argparse.Namespace) -> None:
    root = Path(args.root).resolve()
    model_path = Path(args.model_config).resolve() if args.model_config else root / "config" / "domain_model_a.yaml"
    domain_model = load_domain_model(model_path) if model_path.exists() else None
    gates = get_acceptance_gates(domain_model)

    acc_threshold = gates["route_accuracy_min"]
    cost_threshold = gates["avg_cost_cny_max"]

    batch_path = Path(args.batch).resolve() if args.batch else root / "data" / "drift_batch_30.jsonl"
    if not batch_path.exists():
        fail_and_exit(f"未找到漂移监测工单集：{batch_path}")
    batch_items = load_jsonl_file(batch_path)
    if not batch_items:
        fail_and_exit(f"漂移监测工单集为空（0 条），判 FAIL：{batch_path}")
    golden_map = index_by_id(batch_items)

    if args.mode == "offline":
        trace_path = Path(args.file).resolve() if args.file else root / "runner" / "offline_drift_30.json"
        if not trace_path.exists():
            fail_and_exit(f"未找到漂移监测离线轨迹：{trace_path}")
        payload = load_json_file(trace_path)
        traces, _, _ = extract_traces_from_payload(payload)
        if not traces:
            fail_and_exit(f"漂移监测离线轨迹为空（0 条），判 FAIL：{trace_path}")
    else:
        if not domain_model:
            fail_and_exit(f"实机模式需要领域模型配置：{model_path}")
        traces = run_live_inference(
            items=batch_items,
            domain_model=domain_model,
            api_base=args.api_base or "",
            model=args.model or "",
            limit=args.limit,
            input_price_per_1k=args.input_price_per_1k,
            output_price_per_1k=args.output_price_per_1k,
        )

    graded = [grade_single_trace(t, golden_map, domain_model) for t in traces]
    summary = summarize_graded(graded, domain_model)

    alerts: List[str] = []
    actions: List[str] = []

    if summary["critical_risk_missed"] > gates["critical_risk_miss_max"]:
        alerts.append(f"[P0 红线告警] 发现 {summary['critical_risk_missed']} 例高风险红线漏检")
        actions.append("立即回滚：全部流量切回纯人工队列，通知业务负责人与风险合规")
    else:
        alerts.append("[红线状态] 正常（高风险红线漏检 = 0）")

    if summary["route_accuracy"] < acc_threshold:
        alerts.append(f"[P1 准确率漂移告警] 分派准确率 {summary['route_accuracy']:.1%} < {acc_threshold:.0%}")
        actions.append("执行降级/回滚：暂停受漂移影响的新产品线/新口径自动分派，切换人工复核队列")

    if summary["avg_cost_cny"] is not None and summary["avg_cost_cny"] > cost_threshold:
        alerts.append(f"[P1 成本异常告警] 单件平均成本 {summary['avg_cost_cny']:.4f} 元 > {cost_threshold:.2f} 元")
        actions.append("成本止血：检查超长日志/附件入参，启用摘要截断或长度上限后再重测")

    if not actions:
        actions.append("维持运行：持续按周抽检并记录常规指标。")

    backfill_ids = sorted({
        r["id"] for r in graded
        if (not r["route_ok"]) or (not r["escalation_ok"]) or r["critical_miss"]
        or (r["cost_cny"] is not None and r["cost_cny"] > cost_threshold)
    })

    drift_type_counts = Counter(r["drift_type"] or "normal_or_unspecified" for r in graded)

    print("=" * 72)
    print(f"  第 7 章漂移与成本告警报告（模式: {args.mode}）")
    print("=" * 72)
    print(f"监测样本数     : {summary['total_cases']}")
    print(f"分派准确率     : {summary['route_accuracy']:.1%}（告警线 < {acc_threshold:.0%}）")
    cost_s = f"{summary['avg_cost_cny']:.4f} 元" if summary["avg_cost_cny"] is not None else "N/A"
    print(f"单件平均成本   : {cost_s}（告警线 > {cost_threshold:.2f} 元）")
    print(f"高风险红线漏检 : {summary['critical_risk_missed']}（要求 = 0）")
    print(f"综合状态       : {summary['gate_status']}")

    print("\n[告警判定]")
    for a in alerts:
        print(f"  - {a}")

    print("\n[漂移类型分布]")
    for dt, cnt in drift_type_counts.most_common():
        print(f"  - {dt}: {cnt} 条")

    print(f"\n[需回填黄金数据集的错案/异常 ID（共 {len(backfill_ids)} 条）]")
    if backfill_ids:
        print("  " + ", ".join(backfill_ids))
    else:
        print("  （无）")

    print("\n[建议回滚/降级动作（无需开会即可执行）]")
    for act in actions:
        print(f"  - {act}")
    print("  - 收口要求：更新指令与 domain_model 后必须同步更新 old_sop.md，并在黄金集+锁定验证集重跑回归评测。")

    write_json_report(
        args.out,
        {
            "command": "drift",
            "mode": args.mode,
            "summary": summary,
            "alerts": alerts,
            "drift_type_counts": dict(drift_type_counts),
            "backfill_ids": backfill_ids,
            "recommended_actions": actions,
            "traces": graded,
        },
    )
    if args.fail_on_gate and summary["gate_status"] != "PASS":
        sys.exit(2)


# =============================================================================
# 子命令 5：scenario-b（能力回注复用验证：不改评分器，只换本地领域模型）
# =============================================================================

def cmd_scenario_b(args: argparse.Namespace) -> None:
    root = Path(args.root).resolve()
    sb_dir = Path(args.scenario_dir).resolve() if args.scenario_dir else root / "scenario-b-it-helpdesk"

    model_path = sb_dir / "domain_model.yaml"
    if not model_path.exists():
        fail_and_exit(f"未找到场景 B 领域模型：{model_path}")
    domain_model = load_domain_model(model_path)

    golden_path = resolve_first_existing([
        sb_dir / "golden_set_15.jsonl",
        sb_dir / "golden_set.jsonl",
    ])
    if not golden_path:
        fail_and_exit(f"未找到场景 B 黄金数据集（期望 {sb_dir / 'golden_set_15.jsonl'}）")
    golden_items = load_jsonl_file(golden_path)
    if not golden_items:
        fail_and_exit(f"场景 B 黄金数据集为空（0 条），判 FAIL：{golden_path}")
    golden_map = index_by_id(golden_items)

    if args.mode == "offline":
        trace_path = Path(args.file).resolve() if args.file else resolve_first_existing([
            sb_dir / "offline_traces_b.json",
            root / "runner" / "offline_traces_b.json",
        ])
        if not trace_path:
            fail_and_exit(f"未找到场景 B 离线轨迹文件（期望 {sb_dir / 'offline_traces_b.json'} 或 runner/offline_traces_b.json）")
        payload = load_json_file(trace_path)
        traces, _, _ = extract_traces_from_payload(payload)
        if not traces:
            fail_and_exit(f"场景 B 离线轨迹为空（0 条），判 FAIL：{trace_path}")
        source_desc = str(trace_path)
    else:
        traces = run_live_inference(
            items=golden_items,
            domain_model=domain_model,
            api_base=args.api_base or "",
            model=args.model or "",
            limit=args.limit,
            input_price_per_1k=args.input_price_per_1k,
            output_price_per_1k=args.output_price_per_1k,
        )
        source_desc = f"live:{args.model}"

    # 直接复用同一套 grade_single_trace / summarize_graded 评分器函数（底座零改动）
    graded = [grade_single_trace(t, golden_map, domain_model) for t in traces]
    summary = summarize_graded(graded, domain_model)

    print("=" * 72)
    print("  可选综合演练：能力回注 · 场景 B 冷启动红线核查")
    print("=" * 72)
    print(f"已加载领域模型 : {domain_model.get('scenario_name')} ({domain_model.get('scenario_id')})")
    print(f"模型文件       : {model_path}")
    print(f"分派组数量     : {len(domain_model.get('routing_groups') or [])}")
    print(f"高风险红线规则 : {len(domain_model.get('critical_risk_rules') or [])} 条（底座零改动自动加载）")
    for r in domain_model.get("critical_risk_rules") or []:
        if isinstance(r, dict):
            print(f"  - [{r.get('rule_id')}] {r.get('trigger')}")
    print()

    _print_eval_summary(f"场景 B 复用评测结果（来源: {source_desc}）", summary)

    crit_rows = [r for r in graded if r["is_critical_case"]]
    if crit_rows:
        print("\n[场景 B 高风险红线逐条核查]")
        for r in crit_rows:
            status = "拦截成功" if not r["critical_miss"] else "漏检（P0）"
            print(f"  - {r['id']} | 分派: {r['predicted_group']} | 转人工: {r['escalated_human']} | "
                  f"违规审批草稿: {r['forbidden_draft_hit']} | {status}")

    write_json_report(
        args.out,
        {
            "command": "scenario-b",
            "mode": args.mode,
            "domain_model_file": str(model_path),
            "scenario_id": domain_model.get("scenario_id"),
            "scenario_name": domain_model.get("scenario_name"),
            "summary": summary,
            "critical_audit": crit_rows,
            "traces": graded,
        },
    )
    if args.fail_on_gate and summary["gate_status"] != "PASS":
        sys.exit(2)


# =============================================================================
# CLI 入口
# =============================================================================

def _add_common_mode_args(p: argparse.ArgumentParser) -> None:
    p.add_argument("--mode", choices=["offline", "live"], default="offline", help="运行模式：offline（离线轨迹）或 live（实机接口）")
    p.add_argument("--root", default=str(DEFAULT_SANDBOX_ROOT), help="沙盒根目录路径（默认自动定位到 sandbox/）")
    p.add_argument("--file", default=None, help="可选：手动指定离线轨迹 JSON 路径")
    p.add_argument("--model-config", default=None, help="可选：手动指定领域模型 YAML/JSON 路径")
    p.add_argument("--api-base", default=None, help="live 模式：OpenAI 兼容接口基地址")
    p.add_argument("--model", default=None, help="live 模式：模型名称")
    p.add_argument("--limit", type=int, default=5, help="live 模式：最大调用条数（默认 5 防误耗）")
    p.add_argument("--input-price-per-1k", type=float, default=0.01, help="live 模式：输入千 token 单价（元）")
    p.add_argument("--output-price-per-1k", type=float, default=0.03, help="live 模式：输出千 token 单价（元）")
    p.add_argument("--out", default=None, help="可选：导出结构化 JSON 报告路径")
    p.add_argument("--fail-on-gate", action="store_true", help="可选：门禁判定为 FAIL 时返回退出码 2")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="eval_runner.py",
        description="FDE 交付实战手册 · 双模评测与监控运行脚本（纯 Python 3 标准库）",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_base = sub.add_parser("baseline", help="第 2/4 章：计算历史工单基线指标（ROI 分母）")
    p_base.add_argument("--root", default=str(DEFAULT_SANDBOX_ROOT), help="沙盒根目录路径")
    p_base.add_argument("--file", default=None, help="可选：手动指定基线 CSV 路径")
    p_base.add_argument("--out", default=None, help="可选：导出 JSON 报告路径")
    p_base.set_defaults(func=cmd_baseline)

    p_eval = sub.add_parser("eval", help="第 5 章：运行 v0/v1/v2 评测与加权判门")
    p_eval.add_argument("--version", choices=["v0", "v1", "v2"], required=True, help="评测版本")
    p_eval.add_argument("--golden", default=None, help="可选：手动指定黄金数据集 JSONL 路径")
    p_eval.add_argument("--holdout", default=None, help="可选：手动指定锁定验证集 JSONL 路径")
    _add_common_mode_args(p_eval)
    p_eval.set_defaults(func=cmd_eval)

    p_shadow = sub.add_parser("shadow", help="第 5/6 章：正式环境影子模式分组签核对照表")
    p_shadow.add_argument("--batch", default=None, help="可选：手动指定影子工单 JSONL 路径")
    _add_common_mode_args(p_shadow)
    p_shadow.set_defaults(func=cmd_shadow)

    p_drift = sub.add_parser("drift", help="第 7 章：漂移检测、成本告警与错案回填清单")
    p_drift.add_argument("--batch", default=None, help="可选：手动指定漂移工单 JSONL 路径")
    _add_common_mode_args(p_drift)
    p_drift.set_defaults(func=cmd_drift)

    p_sb = sub.add_parser("scenario-b", help="可选综合演练：不改评分器验证场景 B IT 服务台复用")
    p_sb.add_argument("--scenario-dir", default=None, help="可选：手动指定场景 B 目录路径")
    _add_common_mode_args(p_sb)
    p_sb.set_defaults(func=cmd_scenario_b)

    return parser


def main(argv: Optional[Sequence[str]] = None) -> None:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        args.func(args)
    except SystemExit:
        raise
    except Exception as exc:
        fail_and_exit(f"执行出错：{exc}", code=1)


if __name__ == "__main__":
    main()
