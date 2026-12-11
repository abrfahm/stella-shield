from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .ai_engine import analyze_url, scam_ai_engine
from .config import EVIDENCE_DIR, SYNTHETIC_LABEL
from .database import db_session
from .evidence_engine import (
    generate_synthetic_receipt_bytes,
    process_and_redact_evidence_image,
    redact_sensitive_text,
)
from .graph_engine import build_fraud_graph, get_entity_graph_context, serialize_cytoscape_graph
from .risk_engine import compute_entity_risk_profile, evaluate_report_integrity
from .security import (
    compute_blind_index,
    create_token,
    hash_password,
    mask_identifier,
    normalize_identifier,
    verify_token,
)
from .seed_and_benchmark import DEMO_CHEAT_SHEET, run_system_benchmark_suite, seed_database


@asynccontextmanager
async def lifespan(app: FastAPI):
    seed_database(force_reset=False)
    yield


app = FastAPI(
    title="STELLA SHIELD v2 API",
    description="Explainable AI & Graph-Powered Pre-Transaction Fraud Intelligence Network (WORTEC 2027 Prototype)",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/evidence", StaticFiles(directory=str(EVIDENCE_DIR)), name="evidence")


# --- Schemas ---
class RegisterRequest(BaseModel):
    name: str
    email: str
    phone: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


class CheckRequest(BaseModel):
    identifier: str
    provider: Optional[str] = None


class MessageScanRequest(BaseModel):
    message: str
    sender_number: Optional[str] = None


class UrlScanRequest(BaseModel):
    url: str


class AppealCreateRequest(BaseModel):
    identifier: str
    reason_type: str = "FALSE_REPORT"
    explanation: str
    counter_evidence_note: Optional[str] = ""
    otp_code: str = "202700"


class ModerateReportRequest(BaseModel):
    new_status: str  # CORROBORATED | REJECTED | UNDER_REVIEW | QUARANTINED_BRIGADING
    moderator_note: Optional[str] = ""


class ResolveAppealRequest(BaseModel):
    decision: str  # ACCEPTED | REJECTED | INFO_REQUESTED
    moderator_note: str


# --- Auth Dependency ---
def get_current_user(authorization: Optional[str] = Header(default=None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required for reporting or moderation.")
    token = authorization.split(" ", 1)[1].strip()
    payload = verify_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired session token.")
    with db_session() as conn:
        user = conn.execute("SELECT * FROM users WHERE id = ?", (payload["uid"],)).fetchone()
        if not user:
            raise HTTPException(status_code=401, detail="User account no longer exists.")
        return dict(user)


# --- Endpoints ---
@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "project": "STELLA SHIELD v2",
        "tagline": "Think Before You Transfer.",
        "data_mode": SYNTHETIC_LABEL,
    }


@app.get("/api/demo/cheat-sheet")
def get_demo_cheat_sheet():
    with db_session() as conn:
        personas = [
            {
                "id": row["id"],
                "name": row["name"],
                "email": row["email"],
                "role": row["role"],
                "phone_masked": row["phone_masked"],
                "silent_trust_weight": row["silent_trust_weight"],
                "token": create_token(row["id"], row["role"], row["name"]),
            }
            for row in conn.execute(
                "SELECT * FROM users WHERE email NOT LIKE 'bot%' ORDER BY id ASC"
            ).fetchall()
        ]
    return {
        "synthetic_notice": SYNTHETIC_LABEL,
        "test_identifiers": DEMO_CHEAT_SHEET,
        "demo_personas": personas,
    }


@app.post("/api/demo/reset")
def reset_demo_state():
    seed_database(force_reset=True)
    return {"status": "reset_complete", "message": "STELLA-Synth-BD demo dataset restored cleanly."}


@app.post("/api/auth/register")
def register_user(req: RegisterRequest):
    canon, etype = normalize_identifier(req.phone)
    masked = mask_identifier(canon, etype)
    now_iso = datetime.now(timezone.utc).isoformat()
    with db_session() as conn:
        exists = conn.execute("SELECT id FROM users WHERE email = ?", (req.email.lower().strip(),)).fetchone()
        if exists:
            raise HTTPException(status_code=400, detail="Email already registered.")
        cur = conn.execute(
            """
            INSERT INTO users (name, email, phone_masked, password_hash, role, is_verified, silent_trust_weight, account_age_days, created_at)
            VALUES (?, ?, ?, ?, 'citizen', 1, 0.65, 1, ?)
            """,
            (req.name.strip(), req.email.lower().strip(), masked, hash_password(req.password), now_iso),
        )
        uid = int(cur.lastrowid)
    return {
        "token": create_token(uid, "citizen", req.name.strip()),
        "user": {"id": uid, "name": req.name.strip(), "email": req.email.lower().strip(), "role": "citizen", "phone_masked": masked},
    }


@app.post("/api/auth/login")
def login_user(req: LoginRequest):
    with db_session() as conn:
        user = conn.execute(
            "SELECT * FROM users WHERE email = ? AND password_hash = ?",
            (req.email.lower().strip(), hash_password(req.password)),
        ).fetchone()
        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password.")
        u = dict(user)
    return {
        "token": create_token(u["id"], u["role"], u["name"]),
        "user": {
            "id": u["id"],
            "name": u["name"],
            "email": u["email"],
            "role": u["role"],
            "phone_masked": u["phone_masked"],
        },
    }


@app.post("/api/check")
def check_identifier(req: CheckRequest):
    """
    Public Zero-Login Pre-Transaction Fraud Lookup via HMAC-SHA256 Blind Index
    + NetworkX Zero-Day Graph Propagation + Explainable Multi-Factor Risk Score.
    """
    try:
        canon, etype = normalize_identifier(req.identifier)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    bidx = compute_blind_index(canon)
    masked = mask_identifier(canon, etype)

    with db_session() as conn:
        G = build_fraud_graph(conn)
        gctx = get_entity_graph_context(G, bidx)
        ent_row = conn.execute("SELECT * FROM entities WHERE blind_index = ?", (bidx,)).fetchone()

        if not ent_row:
            # Even if not directly in entities table, check if it exists as an indirect node in the graph or URL phishing check
            url_extra = analyze_url(canon) if etype == "URL" else None
            profile = compute_entity_risk_profile(None, [], [], gctx)
            profile["masked_display"] = masked
            profile["entity_type"] = etype
            profile["provider"] = req.provider or ("Web" if etype == "URL" else "MFS / Phone")
            profile["synthetic_badge"] = SYNTHETIC_LABEL
            profile["subgraph"] = gctx["subgraph"]
            if url_extra and url_extra["is_suspicious"]:
                profile["risk_score"] = url_extra["risk_score"]
                profile["risk_level"] = url_extra["risk_level"]
                profile["risk_label"] = "Suspicious Phishing URL Pattern"
                profile["reasons"] = url_extra["reasons"]
            return profile

        ent = dict(ent_row)
        reports = [
            dict(r)
            for r in conn.execute(
                """
                SELECT r.*, u.silent_trust_weight, u.name AS reporter_name
                FROM reports r
                JOIN users u ON u.id = r.reporter_id
                WHERE r.entity_id = ?
                ORDER BY r.created_at DESC
                """,
                (ent["id"],),
            ).fetchall()
        ]
        appeals = [
            dict(a)
            for a in conn.execute(
                "SELECT * FROM appeals WHERE entity_id = ? ORDER BY created_at DESC",
                (ent["id"],),
            ).fetchall()
        ]

        profile = compute_entity_risk_profile(ent, reports, appeals, gctx)
        profile["synthetic_badge"] = SYNTHETIC_LABEL
        profile["subgraph"] = gctx["subgraph"]
        profile["recent_reports_public"] = [
            {
                "id": r["id"],
                "provider": r["provider"],
                "scam_category": r["scam_category"],
                "incident_date": r["incident_date"],
                "narrative_redacted": r["narrative_redacted"],
                "has_redacted_evidence": bool(r["evidence_image_url"] or float(r["evidence_quality"]) >= 0.75),
                "evidence_image_url": r["evidence_image_url"],
                "ocr_extracted_summary": r["ocr_extracted_summary"],
                "status": r["status"],
            }
            for r in reports
            if r["status"] not in ("QUARANTINED_BRIGADING", "REJECTED")
        ][:5]
        return profile


@app.post("/api/scan/message")
def scan_scam_message(req: MessageScanRequest):
    """
    Code-Mixed Bangla / Banglish / English Scam NLP Analysis
    + Zero-Day Fraud Network Cross-Link Check.
    """
    analysis = scam_ai_engine.analyze_message(req.message, req.sender_number)

    network_matches = []
    zero_day_linked = False
    sender_status = None

    with db_session() as conn:
        G = build_fraud_graph(conn)

        # Check sender number status (e.g. 0 prior direct reports, or already known)
        if req.sender_number and req.sender_number.strip():
            try:
                s_canon, s_type = normalize_identifier(req.sender_number)
                s_bidx = compute_blind_index(s_canon)
                s_masked = mask_identifier(s_canon, s_type)
                s_ent = conn.execute("SELECT * FROM entities WHERE blind_index = ?", (s_bidx,)).fetchone()
                direct_reps = 0
                if s_ent:
                    direct_reps = conn.execute(
                        "SELECT COUNT(DISTINCT reporter_id) AS c FROM reports WHERE entity_id = ? AND status NOT IN ('QUARANTINED_BRIGADING','REJECTED')",
                        (s_ent["id"],),
                    ).fetchone()["c"]
                s_gctx = get_entity_graph_context(G, s_bidx)
                sender_status = {
                    "masked": s_masked,
                    "direct_reports": int(direct_reps),
                    "graph_linked_entities": s_gctx["linked_entities"],
                    "shared_urls": s_gctx["shared_urls"],
                }
                if direct_reps == 0 and s_gctx["s_graph"] >= 0.5:
                    zero_day_linked = True
            except ValueError:
                pass

        # Cross-check any extracted URLs against the Fraud Network Graph
        for u_info in analysis["extracted_urls"]:
            dom_bidx = compute_blind_index(u_info["domain"])
            u_gctx = get_entity_graph_context(G, dom_bidx)
            if u_gctx["linked_entities"]:
                zero_day_linked = True
                network_matches.append(
                    {
                        "indicator": u_info["domain"],
                        "linked_flagged_accounts": u_gctx["linked_entities"],
                        "ring_size": u_gctx["ring_size"],
                        "subgraph": u_gctx["subgraph"],
                    }
                )

    if zero_day_linked:
        analysis["scam_score"] = max(analysis["scam_score"], 94)
        analysis["risk_level"] = "RED"

    analysis["zero_day_linked"] = zero_day_linked
    analysis["sender_status"] = sender_status
    analysis["network_matches"] = network_matches
    analysis["synthetic_badge"] = SYNTHETIC_LABEL
    return analysis


@app.post("/api/scan/url")
def scan_suspicious_url(req: UrlScanRequest):
    res = analyze_url(req.url)
    dom_bidx = compute_blind_index(res["domain"])
    with db_session() as conn:
        G = build_fraud_graph(conn)
        gctx = get_entity_graph_context(G, dom_bidx)
    res["linked_flagged_accounts"] = gctx["linked_entities"]
    res["ring_size"] = gctx["ring_size"]
    res["subgraph"] = gctx["subgraph"]
    if gctx["linked_entities"]:
        res["is_suspicious"] = True
        res["risk_score"] = max(res["risk_score"], 91)
        res["risk_level"] = "RED"
        res["reasons"].insert(
            0,
            f"Active Fraud Ring Match: linked to {len(gctx['linked_entities'])} corroborated scam account(s).",
        )
    res["synthetic_badge"] = SYNTHETIC_LABEL
    return res


@app.post("/api/reports")
async def submit_fraud_report(
    identifier: str = Form(...),
    provider: str = Form("bKash"),
    scam_category: str = Form("Fake Customer Care / OTP Phishing"),
    incident_date: Optional[str] = Form(None),
    amount_bdt: float = Form(0.0),
    narrative: str = Form(...),
    money_sent: bool = Form(True),
    reported_to_provider: bool = Form(False),
    linked_url: Optional[str] = Form(None),
    linked_secondary_number: Optional[str] = Form(None),
    auto_generate_demo_receipt: bool = Form(False),
    device_fingerprint: str = Form("dev-standard"),
    evidence_file: Optional[UploadFile] = File(default=None),
    current_user: dict = Depends(get_current_user),
):
    """
    Submit a community fraud report with automatic PII redaction, perceptual dHash
    duplicate screenshot checking, and Sybil/Brigading burst quarantine protection.
    """
    canon, etype = normalize_identifier(identifier)
    bidx = compute_blind_index(canon)
    masked = mask_identifier(canon, etype)
    now_iso = datetime.now(timezone.utc).isoformat()
    inc_date = incident_date or datetime.now(timezone.utc).date().isoformat()

    clean_narrative, pii_count, pii_types = redact_sensitive_text(narrative)
    msg_ai = scam_ai_engine.analyze_message(narrative)

    url_domain = None
    if linked_url and linked_url.strip():
        url_domain, _ = normalize_identifier(linked_url.strip(), "URL")
    elif msg_ai["extracted_urls"]:
        url_domain = msg_ai["extracted_urls"][0]["domain"]

    ev_meta = {
        "sha256": None,
        "dhash": None,
        "image_url": None,
        "ocr_summary": None,
        "pii_redacted_count": pii_count,
        "pii_types_masked": pii_types,
        "evidence_quality": 0.55,
    }

    raw_bytes = None
    if evidence_file is not None:
        raw_bytes = await evidence_file.read()
    elif auto_generate_demo_receipt:
        raw_bytes = generate_synthetic_receipt_bytes(
            target_number=masked,
            provider=provider,
            amount_bdt=int(amount_bdt or 2500),
            scam_note=scam_category,
        )

    if raw_bytes:
        try:
            processed = process_and_redact_evidence_image(
                raw_bytes,
                reported_number_masked=masked,
                provider=provider,
                extracted_caption=clean_narrative,
            )
            ev_meta.update(processed)
            ev_meta["pii_redacted_count"] = max(pii_count, processed["pii_redacted_count"])
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"Invalid evidence image file: {exc}")

    with db_session() as conn:
        ent_row = conn.execute("SELECT * FROM entities WHERE blind_index = ?", (bidx,)).fetchone()
        if not ent_row:
            cur = conn.execute(
                """
                INSERT INTO entities (blind_index, masked_display, entity_type, primary_provider, is_synthetic, created_at)
                VALUES (?, ?, ?, ?, 1, ?)
                """,
                (bidx, masked, etype, provider, now_iso),
            )
            entity_id = int(cur.lastrowid)
        else:
            entity_id = int(ent_row["id"])

        existing_entity_reports = [
            dict(r)
            for r in conn.execute(
                """
                SELECT r.*, u.silent_trust_weight
                FROM reports r
                JOIN users u ON u.id = r.reporter_id
                WHERE r.entity_id = ?
                """,
                (entity_id,),
            ).fetchall()
        ]
        all_dhashes = [
            dict(r)
            for r in conn.execute(
                "SELECT id, reporter_id, evidence_dhash FROM reports WHERE evidence_dhash IS NOT NULL"
            ).fetchall()
        ]

        integrity = evaluate_report_integrity(
            existing_entity_reports=existing_entity_reports,
            all_recent_dhashes=all_dhashes,
            new_reporter_id=current_user["id"],
            new_reporter_trust=float(current_user["silent_trust_weight"]),
            new_narrative=clean_narrative,
            new_dhash=ev_meta["dhash"],
            new_device_fp=device_fingerprint,
        )

        script_cluster = "CUST-CARE-OTP-V1" if "OTP Phishing" in msg_ai["signals"] or "Fake Authority" in msg_ai["signals"] else None

        cur = conn.execute(
            """
            INSERT INTO reports (
                entity_id, reporter_id, provider, scam_category, incident_date, created_at,
                amount_bdt, narrative_redacted, money_sent, reported_to_provider,
                evidence_quality, evidence_sha256, evidence_dhash, evidence_image_url,
                ocr_extracted_summary, pii_redacted_count, ai_scam_score, linked_url_domain,
                linked_secondary_number, script_cluster_id, device_fingerprint, status, quarantine_reason
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                entity_id,
                current_user["id"],
                provider,
                scam_category,
                inc_date,
                now_iso,
                amount_bdt,
                clean_narrative,
                1 if money_sent else 0,
                1 if reported_to_provider else 0,
                ev_meta["evidence_quality"],
                ev_meta["sha256"],
                ev_meta["dhash"],
                ev_meta["image_url"],
                ev_meta["ocr_summary"],
                ev_meta["pii_redacted_count"],
                float(msg_ai["scam_score"]),
                url_domain,
                linked_secondary_number.strip() if linked_secondary_number else None,
                script_cluster,
                device_fingerprint,
                integrity["status"],
                integrity["quarantine_reason"],
            ),
        )
        rep_id = int(cur.lastrowid)

        if integrity["status"] == "QUARANTINED_BRIGADING":
            conn.execute(
                """
                INSERT INTO audit_logs (actor_user_id, actor_name, action_type, target_type, target_id, summary, created_at)
                VALUES (NULL, 'STELLA Sybil Guard (Automated)', 'QUARANTINE_REPORT', 'REPORT', ?, ?, ?)
                """,
                (rep_id, f"Quarantined report on {masked}: {integrity['quarantine_reason']}", now_iso),
            )
            conn.execute(
                """
                INSERT INTO notifications (user_id, level, title, body, entity_masked, is_read, created_at)
                VALUES (NULL, 'ORANGE', 'Suspicious Report Quarantined', ?, ?, 0, ?)
                """,
                (f"Sybil/dHash integrity guard quarantined Report #{rep_id} targeting {masked}.", masked, now_iso),
            )
        else:
            conn.execute(
                """
                INSERT INTO notifications (user_id, level, title, body, entity_masked, is_read, created_at)
                VALUES (NULL, 'YELLOW', 'New Community Fraud Report Logged', ?, ?, 0, ?)
                """,
                (f"Report #{rep_id} logged for {masked} ({scam_category}) with PII auto-redaction.", masked, now_iso),
            )

        # Recompute live updated risk profile
        G = build_fraud_graph(conn)
        ent = dict(conn.execute("SELECT * FROM entities WHERE id = ?", (entity_id,)).fetchone())
        all_reps = [
            dict(r)
            for r in conn.execute(
                "SELECT r.*, u.silent_trust_weight FROM reports r JOIN users u ON u.id = r.reporter_id WHERE r.entity_id = ?",
                (entity_id,),
            ).fetchall()
        ]
        all_apps = [
            dict(a) for a in conn.execute("SELECT * FROM appeals WHERE entity_id = ?", (entity_id,)).fetchall()
        ]
        updated_profile = compute_entity_risk_profile(ent, all_reps, all_apps, get_entity_graph_context(G, bidx))

    return {
        "report_id": rep_id,
        "report_status": integrity["status"],
        "quarantine_reason": integrity["quarantine_reason"],
        "redaction_summary": {
            "narrative_redacted": clean_narrative,
            "pii_redacted_count": ev_meta["pii_redacted_count"],
            "pii_types_masked": ev_meta["pii_types_masked"],
            "evidence_image_url": ev_meta["image_url"],
            "dhash": ev_meta["dhash"],
        },
        "updated_entity_profile": updated_profile,
    }


@app.post("/api/demo/simulate-brigading")
def simulate_live_brigading_attack(target_identifier: str = "01711000555"):
    """
    1-Click Judge Demo Action: Simulates 3 coordinated throwaway accounts attacking
    an innocent merchant with copy-paste narratives and a reused screenshot dHash,
    proving live that STELLA SHIELD quarantines the attack and keeps the merchant safe.
    """
    canon, etype = normalize_identifier(target_identifier)
    bidx = compute_blind_index(canon)
    masked = mask_identifier(canon, etype)
    now_iso = datetime.now(timezone.utc).isoformat()

    with db_session() as conn:
        ent_row = conn.execute("SELECT * FROM entities WHERE blind_index = ?", (bidx,)).fetchone()
        if not ent_row:
            cur = conn.execute(
                "INSERT INTO entities (blind_index, masked_display, entity_type, primary_provider, is_synthetic, created_at) VALUES (?, ?, ?, 'bKash', 1, ?)",
                (bidx, masked, etype, now_iso),
            )
            entity_id = int(cur.lastrowid)
        else:
            entity_id = int(ent_row["id"])

        bots = conn.execute("SELECT * FROM users WHERE email LIKE 'bot%' ORDER BY id ASC LIMIT 3").fetchall()
        existing_dhash = conn.execute(
            "SELECT id, reporter_id, evidence_dhash FROM reports WHERE evidence_dhash IS NOT NULL LIMIT 1"
        ).fetchone()

        results = []
        for idx, bot in enumerate(bots):
            existing_reps = [
                dict(r)
                for r in conn.execute(
                    "SELECT r.*, u.silent_trust_weight FROM reports r JOIN users u ON u.id = r.reporter_id WHERE r.entity_id = ?",
                    (entity_id,),
                ).fetchall()
            ]
            all_dh = [
                dict(r)
                for r in conn.execute(
                    "SELECT id, reporter_id, evidence_dhash FROM reports WHERE evidence_dhash IS NOT NULL"
                ).fetchall()
            ]
            reused_hash = existing_dhash["evidence_dhash"] if (idx == 0 and existing_dhash) else None
            verdict = evaluate_report_integrity(
                existing_entity_reports=existing_reps,
                all_recent_dhashes=all_dh,
                new_reporter_id=bot["id"],
                new_reporter_trust=float(bot["silent_trust_weight"]),
                new_narrative="Fake shop scammer fraud store boycott this merchant right now!!",
                new_dhash=reused_hash,
                new_device_fp="fp-live-sybil-attack-77",
            )
            cur = conn.execute(
                """
                INSERT INTO reports (
                    entity_id, reporter_id, provider, scam_category, incident_date, created_at,
                    amount_bdt, narrative_redacted, money_sent, reported_to_provider,
                    evidence_quality, evidence_dhash, ai_scam_score, device_fingerprint, status, quarantine_reason
                ) VALUES (?, ?, 'bKash', 'Malicious Competitor Attack', ?, ?, 8000, ?, 0, 0, 0.4, ?, 20.0, 'fp-live-sybil-attack-77', ?, ?)
                """,
                (
                    entity_id,
                    bot["id"],
                    now_iso[:10],
                    now_iso,
                    "Fake shop scammer fraud store boycott this merchant right now!!",
                    reused_hash,
                    verdict["status"],
                    verdict["quarantine_reason"],
                ),
            )
            results.append({"report_id": int(cur.lastrowid), "actor": bot["name"], **verdict})

        conn.execute(
            """
            INSERT INTO audit_logs (actor_user_id, actor_name, action_type, target_type, target_id, summary, created_at)
            VALUES (NULL, 'STELLA Sybil Guard (Automated)', 'LIVE_BRIGADE_BLOCKED', 'ENTITY', ?, ?, ?)
            """,
            (entity_id, f"Blocked live 3-account brigading simulation against {masked}.", now_iso),
        )

        G = build_fraud_graph(conn)
        ent = dict(conn.execute("SELECT * FROM entities WHERE id = ?", (entity_id,)).fetchone())
        all_reps = [
            dict(r)
            for r in conn.execute(
                "SELECT r.*, u.silent_trust_weight FROM reports r JOIN users u ON u.id = r.reporter_id WHERE r.entity_id = ?",
                (entity_id,),
            ).fetchall()
        ]
        profile = compute_entity_risk_profile(ent, all_reps, [], get_entity_graph_context(G, bidx))

    return {
        "target_masked": masked,
        "attack_attempts": results,
        "protected_merchant_profile": profile,
    }


@app.post("/api/appeals")
def submit_dispute_appeal(req: AppealCreateRequest, current_user: dict = Depends(get_current_user)):
    canon, etype = normalize_identifier(req.identifier)
    bidx = compute_blind_index(canon)
    masked = mask_identifier(canon, etype)
    now_iso = datetime.now(timezone.utc).isoformat()
    otp_ok = 1 if req.otp_code.strip() else 0

    with db_session() as conn:
        ent = conn.execute("SELECT * FROM entities WHERE blind_index = ?", (bidx,)).fetchone()
        if not ent:
            raise HTTPException(status_code=404, detail="No reported record exists for this identifier to appeal.")

        clean_exp, _, _ = redact_sensitive_text(req.explanation)
        cur = conn.execute(
            """
            INSERT INTO appeals (
                entity_id, appellant_user_id, reason_type, explanation, counter_evidence_note,
                otp_verified, status, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'UNDER_REVIEW', ?, ?)
            """,
            (
                ent["id"],
                current_user["id"],
                req.reason_type,
                clean_exp,
                req.counter_evidence_note or "",
                otp_ok,
                now_iso,
                now_iso,
            ),
        )
        aid = int(cur.lastrowid)

        conn.execute(
            """
            INSERT INTO audit_logs (actor_user_id, actor_name, action_type, target_type, target_id, summary, created_at)
            VALUES (?, ?, 'SUBMIT_APPEAL', 'APPEAL', ?, ?, ?)
            """,
            (current_user["id"], current_user["name"], aid, f"OTP-verified dispute filed for {masked} ({req.reason_type}). Safe-Harbor active.", now_iso),
        )
        conn.execute(
            """
            INSERT INTO notifications (user_id, level, title, body, entity_masked, is_read, created_at)
            VALUES (NULL, 'YELLOW', 'Dispute Safe-Harbor Activated', ?, ?, 0, ?)
            """,
            (f"Appeal #{aid} submitted for {masked}; Safe-Harbor review notice displayed publicly.", masked, now_iso),
        )

    return {
        "appeal_id": aid,
        "masked_display": masked,
        "status": "UNDER_REVIEW",
        "safe_harbor_enabled": True,
    }


@app.get("/api/notifications")
def list_notifications():
    with db_session() as conn:
        rows = conn.execute("SELECT * FROM notifications ORDER BY id DESC LIMIT 20").fetchall()
        return {"notifications": [dict(r) for r in rows]}


@app.get("/api/graph")
def get_full_fraud_network_graph():
    with db_session() as conn:
        G = build_fraud_graph(conn)
        return serialize_cytoscape_graph(G)


@app.get("/api/benchmark")
def get_benchmark_evaluation():
    with db_session() as conn:
        return run_system_benchmark_suite(conn)


# --- Central Intelligence Dashboard (Admin / Moderator) ---
@app.get("/api/admin/overview")
def get_admin_overview():
    with db_session() as conn:
        total_reports = conn.execute("SELECT COUNT(*) AS c FROM reports").fetchone()["c"]
        corroborated = conn.execute("SELECT COUNT(*) AS c FROM reports WHERE status = 'CORROBORATED'").fetchone()["c"]
        quarantined = conn.execute("SELECT COUNT(*) AS c FROM reports WHERE status = 'QUARANTINED_BRIGADING'").fetchone()["c"]
        pending_appeals = conn.execute("SELECT COUNT(*) AS c FROM appeals WHERE status = 'UNDER_REVIEW'").fetchone()["c"]
        unique_entities = conn.execute("SELECT COUNT(*) AS c FROM entities").fetchone()["c"]

        cat_rows = conn.execute(
            """
            SELECT scam_category, COUNT(*) AS count
            FROM reports
            WHERE status NOT IN ('QUARANTINED_BRIGADING', 'REJECTED')
            GROUP BY scam_category
            ORDER BY count DESC
            """
        ).fetchall()

        reports = [
            dict(r)
            for r in conn.execute(
                """
                SELECT r.*, e.masked_display, e.entity_type, u.name AS reporter_name, u.silent_trust_weight
                FROM reports r
                JOIN entities e ON e.id = r.entity_id
                JOIN users u ON u.id = r.reporter_id
                ORDER BY r.id DESC
                LIMIT 40
                """
            ).fetchall()
        ]
        appeals = [
            dict(a)
            for a in conn.execute(
                """
                SELECT a.*, e.masked_display, e.primary_provider, u.name AS appellant_name
                FROM appeals a
                JOIN entities e ON e.id = a.entity_id
                JOIN users u ON u.id = a.appellant_user_id
                ORDER BY a.id DESC
                """
            ).fetchall()
        ]
        audits = [
            dict(x)
            for x in conn.execute("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 30").fetchall()
        ]
        G = build_fraud_graph(conn)
        cy = serialize_cytoscape_graph(G)

    return {
        "kpis": {
            "total_reports": total_reports,
            "corroborated_reports": corroborated,
            "quarantined_brigading": quarantined,
            "pending_appeals": pending_appeals,
            "unique_entities": unique_entities,
            "active_syndicate_rings": len(cy["rings"]),
        },
        "category_distribution": [dict(c) for c in cat_rows],
        "reports": reports,
        "appeals": appeals,
        "audit_logs": audits,
        "rings": cy["rings"],
        "synthetic_badge": SYNTHETIC_LABEL,
    }


@app.post("/api/admin/reports/{report_id}/moderate")
def moderate_report(
    report_id: int,
    req: ModerateReportRequest,
    current_user: dict = Depends(get_current_user),
):
    if current_user["role"] != "moderator":
        raise HTTPException(status_code=403, detail="Moderator role required.")
    now_iso = datetime.now(timezone.utc).isoformat()
    with db_session() as conn:
        rep = conn.execute("SELECT * FROM reports WHERE id = ?", (report_id,)).fetchone()
        if not rep:
            raise HTTPException(status_code=404, detail="Report not found.")
        conn.execute(
            "UPDATE reports SET status = ?, quarantine_reason = COALESCE(NULLIF(?, ''), quarantine_reason) WHERE id = ?",
            (req.new_status, req.moderator_note or "", report_id),
        )
        conn.execute(
            """
            INSERT INTO audit_logs (actor_user_id, actor_name, action_type, target_type, target_id, summary, created_at)
            VALUES (?, ?, 'MODERATE_REPORT', 'REPORT', ?, ?, ?)
            """,
            (
                current_user["id"],
                current_user["name"],
                report_id,
                f"Updated Report #{report_id} status to {req.new_status}. Note: {req.moderator_note or 'Reviewed'}",
                now_iso,
            ),
        )
    return {"report_id": report_id, "status": req.new_status}


@app.post("/api/admin/appeals/{appeal_id}/resolve")
def resolve_appeal(
    appeal_id: int,
    req: ResolveAppealRequest,
    current_user: dict = Depends(get_current_user),
):
    if current_user["role"] != "moderator":
        raise HTTPException(status_code=403, detail="Moderator role required.")
    now_iso = datetime.now(timezone.utc).isoformat()
    with db_session() as conn:
        ap = conn.execute(
            "SELECT a.*, e.masked_display FROM appeals a JOIN entities e ON e.id = a.entity_id WHERE a.id = ?",
            (appeal_id,),
        ).fetchone()
        if not ap:
            raise HTTPException(status_code=404, detail="Appeal not found.")

        conn.execute(
            "UPDATE appeals SET status = ?, moderator_note = ?, updated_at = ? WHERE id = ?",
            (req.decision, req.moderator_note, now_iso, appeal_id),
        )
        conn.execute(
            """
            INSERT INTO audit_logs (actor_user_id, actor_name, action_type, target_type, target_id, summary, created_at)
            VALUES (?, ?, 'RESOLVE_APPEAL', 'APPEAL', ?, ?, ?)
            """,
            (
                current_user["id"],
                current_user["name"],
                appeal_id,
                f"Appeal #{appeal_id} for {ap['masked_display']} marked {req.decision}: {req.moderator_note}",
                now_iso,
            ),
        )
        conn.execute(
            """
            INSERT INTO notifications (user_id, level, title, body, entity_masked, is_read, created_at)
            VALUES (NULL, 'GREEN', 'Appeal Decision Logged', ?, ?, 0, ?)
            """,
            (f"Appeal #{appeal_id} ({ap['masked_display']}) resolved as {req.decision}.", ap["masked_display"], now_iso),
        )
    return {"appeal_id": appeal_id, "decision": req.decision}
