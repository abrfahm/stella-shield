from datetime import datetime, timezone
import math
import re

from .config import BRIGADING_BURST_THRESHOLD, BRIGADING_WINDOW_MINUTES, DECAY_HALF_LIFE_DAYS
from .evidence_engine import is_duplicate_perceptual_hash


def _token_jaccard(a: str, b: str) -> float:
    ta = set(re.findall(r"\w+", (a or "").lower()))
    tb = set(re.findall(r"\w+", (b or "").lower()))
    if not ta or not tb:
        return 0.0
    return len(ta & tb) / float(len(ta | tb))


def _days_since(iso_str: str, override_days: float | None = None) -> float:
    if override_days is not None:
        return max(0.0, float(override_days))
    try:
        dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        delta = datetime.now(timezone.utc) - dt
        return max(0.0, delta.total_seconds() / 86400.0)
    except Exception:
        return 0.0


def evaluate_report_integrity(
    existing_entity_reports: list[dict],
    all_recent_dhashes: list[dict],
    new_reporter_id: int,
    new_reporter_trust: float,
    new_narrative: str,
    new_dhash: str | None,
    new_device_fp: str,
) -> dict:
    """
    Anti-Abuse & Sybil Brigading Detector:
    1. Same-user duplicate report check (does not count as independent corroboration).
    2. Perceptual hash (dHash) duplicate screenshot check across reports.
    3. Coordinated burst / copy-paste brigading check (quarantines malicious bursts).
    """
    # 1. Check perceptual duplicate screenshot reuse across different users
    if new_dhash:
        for item in all_recent_dhashes:
            if item.get("evidence_dhash") and is_duplicate_perceptual_hash(new_dhash, item["evidence_dhash"]):
                if item.get("reporter_id") != new_reporter_id:
                    return {
                        "status": "QUARANTINED_BRIGADING",
                        "quarantine_reason": (
                            f"Duplicate screenshot detected via perceptual dHash match "
                            f"with Report #{item['id']} (possible fabricated/reused evidence)."
                        ),
                    }

    # 2. Check same reporter submitting repeated report against same entity
    for rep in existing_entity_reports:
        if rep["reporter_id"] == new_reporter_id and rep["status"] not in ("REJECTED",):
            return {
                "status": "UNDER_REVIEW",
                "quarantine_reason": "Duplicate submission from same user account (merged for independence counting).",
            }

    # 3. Check coordinated burst / copy-paste brigading within window
    now = datetime.now(timezone.utc)
    recent_burst = []
    near_identical_text_count = 0
    same_device_diff_user = False

    for rep in existing_entity_reports:
        if rep["status"] == "REJECTED":
            continue
        sim = _token_jaccard(new_narrative, rep.get("narrative_redacted", ""))
        if sim >= 0.78 and rep["reporter_id"] != new_reporter_id:
            near_identical_text_count += 1

        if (
            new_device_fp
            and new_device_fp != "dev-standard"
            and rep.get("device_fingerprint") == new_device_fp
            and rep["reporter_id"] != new_reporter_id
        ):
            same_device_diff_user = True

        try:
            dt = datetime.fromisoformat(rep["created_at"].replace("Z", "+00:00"))
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            mins = (now - dt).total_seconds() / 60.0
            if mins <= BRIGADING_WINDOW_MINUTES:
                recent_burst.append(rep)
        except Exception:
            pass

    if same_device_diff_user:
        return {
            "status": "QUARANTINED_BRIGADING",
            "quarantine_reason": "Sybil multi-account device fingerprint match detected across distinct accounts.",
        }

    low_trust_burst = sum(1 for r in recent_burst if float(r.get("silent_trust_weight", 0.85)) <= 0.45)
    if (
        (len(recent_burst) + 1 >= BRIGADING_BURST_THRESHOLD and (low_trust_burst >= 2 or new_reporter_trust <= 0.45))
        or near_identical_text_count >= 2
    ):
        return {
            "status": "QUARANTINED_BRIGADING",
            "quarantine_reason": (
                "Coordinated brigading anomaly: rapid burst of low-trust/copy-paste reports quarantined for moderator audit."
            ),
        }

    return {"status": "CORROBORATED", "quarantine_reason": None}


def compute_entity_risk_profile(
    entity: dict | None,
    reports: list[dict],
    appeals: list[dict],
    graph_context: dict,
) -> dict:
    """
    Explainable Multi-Factor Composite Risk Index R(e, t) in [0, 100]:
    - Deduplicates reports by reporter_id and device_fingerprint for true independent counting
    - Excludes QUARANTINED_BRIGADING and REJECTED reports from escalating risk
    - Applies 180-day exponential time decay (BTRC Recycled-SIM safeguard)
    - Enforces Hard Yellow Cap for single unverified report (Option 3 rule)
    - Incorporates Zero-Day NetworkX Graph Risk Propagation S_graph
    - Applies Safe-Harbor Dispute Dampening when an OTP-verified appeal is under review
    """
    s_graph = float(graph_context.get("s_graph", 0.0))
    linked_high_risk = graph_context.get("linked_entities", [])
    shared_urls = graph_context.get("shared_urls", [])

    if not entity:
        return {
            "found": False,
            "risk_score": 0,
            "risk_level": "GREEN",
            "risk_label": "No Known Reports",
            "trust_tier": "Level 0 — No Matching Record",
            "independent_reports": 0,
            "total_reports": 0,
            "quarantined_reports": 0,
            "evidence_backed_reports": 0,
            "has_active_dispute": False,
            "dispute_status": None,
            "recycled_sim_decay_active": False,
            "zero_day_network_flag": False,
            "user_guidance": "No matching reports found. Still verify unknown recipients before transferring money.",
            "reasons": ["No community or institutional reports match this blind-indexed identifier."],
            "factor_breakdown": {
                "corroboration_component": 0.0,
                "graph_propagation_component": 0.0,
                "ai_signal_component": 0.0,
                "authoritative_component": 0.0,
                "dispute_dampener": 1.0,
            },
        }

    valid_reports = []
    quarantined_count = 0
    for r in reports:
        if r["status"] == "QUARANTINED_BRIGADING":
            quarantined_count += 1
            continue
        if r["status"] == "REJECTED":
            continue
        valid_reports.append(r)

    # Group by independent reporter (keep strongest report per unique reporter)
    by_reporter: dict[int, dict] = {}
    for r in valid_reports:
        rid = int(r["reporter_id"])
        if rid not in by_reporter or float(r["evidence_quality"]) > float(by_reporter[rid]["evidence_quality"]):
            by_reporter[rid] = r

    independent_list = list(by_reporter.values())
    ind_count = len(independent_list)
    evidence_count = sum(1 for r in independent_list if float(r.get("evidence_quality", 0)) >= 0.75)

    w_ind = 0.0
    max_ai = 0.0
    oldest_only_aged = ind_count > 0
    categories: dict[str, int] = {}

    for r in independent_list:
        age_days = _days_since(r["created_at"], r.get("age_days_override"))
        if age_days < 240:
            oldest_only_aged = False
        decay = math.pow(2.0, -age_days / DECAY_HALF_LIFE_DAYS)
        w_rep = float(r.get("silent_trust_weight", 0.85))
        q_ev = float(r.get("evidence_quality", 0.55))
        w_ind += w_rep * q_ev * decay
        max_ai = max(max_ai, float(r.get("ai_scam_score", 0.0)) / 100.0)
        cat = r.get("scam_category") or "Financial Scam"
        categories[cat] = categories.get(cat, 0) + 1

    s_auth = 1.0 if int(entity.get("authoritative_confirmed", 0)) == 1 else 0.0

    # Active appeal / Safe-Harbor status
    active_appeal = next((a for a in appeals if a["status"] == "UNDER_REVIEW"), None)
    accepted_appeal = next((a for a in appeals if a["status"] == "ACCEPTED"), None)

    d_dispute = 1.0
    dispute_status = None
    if accepted_appeal:
        d_dispute = 0.20
        dispute_status = "APPEAL ACCEPTED — RECORD CLEARED / CORRECTED"
    elif active_appeal:
        d_dispute = 0.72 if int(active_appeal.get("otp_verified", 1)) == 1 else 0.85
        dispute_status = "DISPUTED — UNDER MODERATOR REVIEW (SAFE HARBOR)"

    c_corr = 55.0 * (1.0 - math.exp(-0.65 * w_ind)) if ind_count > 0 else 0.0
    c_graph = 20.0 * min(1.0, s_graph)
    c_ai = 15.0 * min(1.0, max_ai) if (ind_count > 0 or s_graph > 0) else 0.0
    c_auth = 10.0 * s_auth

    # Boost zero-day indirect network catch when 0 direct reports exist but entity is directly tied to a known scam ring
    zero_day_network = ind_count == 0 and s_graph >= 0.55
    raw_score = c_corr + c_graph + c_ai + c_auth
    if zero_day_network:
        raw_score = max(raw_score, 52.0 * s_graph + 14.0)

    final_score = int(round(d_dispute * min(100.0, raw_score)))

    # Hard Safety Rule: Single unverified report without authoritative flag or strong phishing-ring link -> capped at Yellow (<=34)
    if ind_count == 1 and s_auth == 0 and s_graph < 0.55:
        final_score = min(final_score, 32)

    if accepted_appeal and ind_count <= 1:
        final_score = min(final_score, 10)

    # Determine 4-color Risk Level & 4-tier Corroboration Level
    if s_auth == 1:
        trust_tier = "Level 4 — Authoritatively Confirmed"
    elif ind_count >= 3 and evidence_count >= 2 and final_score >= 68:
        trust_tier = "Level 3 — High Community Risk"
    elif ind_count >= 2 or zero_day_network:
        trust_tier = "Level 2 — Corroborated / Network-Linked"
    elif ind_count == 1:
        trust_tier = "Level 1 — Unverified Single Report"
    else:
        trust_tier = "Level 0 — No Verified Reports"

    if final_score >= 70 and (ind_count >= 2 or s_auth == 1):
        risk_level = "RED"
        risk_label = "High Reported Risk"
        guidance = "Strong corroborated fraud risk. Do NOT transfer money without direct independent verification."
    elif final_score >= 35:
        risk_level = "ORANGE"
        risk_label = "Corroborated Suspicion" if ind_count >= 2 else "Zero-Day Network Warning"
        guidance = "Elevated risk from independent reports or linked scam infrastructure. Pause and verify carefully."
    elif final_score >= 12 or ind_count == 1:
        risk_level = "YELLOW"
        risk_label = "Limited / Aged Caution"
        guidance = "Limited or aged unverified report on record. Exercise caution; not confirmed proof of fraud."
    else:
        risk_level = "GREEN"
        risk_label = "No Active Risk Reports"
        guidance = "No active corroborated reports. Remember: absence of reports does not guarantee 100% safety."

    reasons = []
    if top_cats := sorted(categories.items(), key=lambda kv: kv[1], reverse=True):
        top_cat, cat_n = top_cats[0]
        reasons.append(
            f"{top_cat} pattern reported across {ind_count} independent user account(s)."
        )
    if evidence_count > 0:
        reasons.append(f"{evidence_count} report(s) include corroborated receipt/chat screenshot (PII auto-redacted).")
    if shared_urls:
        reasons.append(f"Linked to phishing domain: {', '.join(shared_urls[:2])}")
    if linked_high_risk:
        reasons.append(
            f"Connected in Fraud Network Graph to {len(linked_high_risk)} flagged identifier(s): {', '.join(linked_high_risk[:2])}."
        )
    if zero_day_network:
        reasons.append(
            "Zero-Day Graph Catch: 0 prior direct reports, but shares active phishing infrastructure with a corroborated mule ring."
        )
    if oldest_only_aged and ind_count > 0:
        reasons.append(
            "Recycled-SIM Time Decay applied: historical reports are >8 months old with no recent repetition."
        )
    if quarantined_count > 0:
        reasons.append(
            f"Anti-Brigading Shield active: {quarantined_count} suspicious burst/duplicate report(s) quarantined and excluded from score."
        )
    if dispute_status:
        reasons.append(f"Due-Process Notice: {dispute_status}.")
    if s_auth == 1 and entity.get("authoritative_source"):
        reasons.append(f"Institutional advisory flag: {entity['authoritative_source']} (Synthetic Demo).")
    if not reasons:
        reasons.append("No active corroborated fraud signals on record.")

    return {
        "found": True,
        "entity_id": entity["id"],
        "masked_display": entity["masked_display"],
        "entity_type": entity["entity_type"],
        "provider": entity["primary_provider"],
        "is_synthetic": bool(entity.get("is_synthetic", 1)),
        "risk_score": final_score,
        "risk_level": risk_level,
        "risk_label": risk_label,
        "trust_tier": trust_tier,
        "independent_reports": ind_count,
        "total_reports": len(valid_reports),
        "quarantined_reports": quarantined_count,
        "evidence_backed_reports": evidence_count,
        "top_categories": [k for k, _ in sorted(categories.items(), key=lambda kv: kv[1], reverse=True)],
        "has_active_dispute": active_appeal is not None,
        "dispute_status": dispute_status,
        "recycled_sim_decay_active": oldest_only_aged and ind_count > 0,
        "zero_day_network_flag": zero_day_network,
        "user_guidance": guidance,
        "reasons": reasons,
        "factor_breakdown": {
            "corroboration_component": round(c_corr, 1),
            "graph_propagation_component": round(c_graph, 1),
            "ai_signal_component": round(c_ai, 1),
            "authoritative_component": round(c_auth, 1),
            "dispute_dampener": round(d_dispute, 2),
            "effective_decayed_weight": round(w_ind, 2),
        },
    }
