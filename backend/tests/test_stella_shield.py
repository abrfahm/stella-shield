from fastapi.testclient import TestClient
from app.main import app


def test_end_to_end_competition_journey():
    with TestClient(app) as client:
        # Reset demo state for deterministic verification
        r_reset = client.post("/api/demo/reset")
        assert r_reset.status_code == 200

        # 1. Health & Demo Personas
        cs = client.get("/api/demo/cheat-sheet").json()
        personas = cs["demo_personas"]
        assert len(personas) >= 4
        rahim = next(p for p in personas if "Rahim" in p["name"])
        nusrat = next(p for p in personas if "Nusrat" in p["name"])
        merchant = next(p for p in personas if p["role"] == "merchant")
        moderator = next(p for p in personas if p["role"] == "moderator")

        # 2. High-Risk Mule Ring Leader Check (01711000891) -> RED
        res_leader = client.post("/api/check", json={"identifier": "+880 1711-000891", "provider": "bKash"}).json()
        assert res_leader["masked_display"] == "017XX-XXX891"
        assert res_leader["risk_level"] == "RED"
        assert res_leader["independent_reports"] == 3
        assert res_leader["risk_score"] >= 70

        # 3. Zero-Day Burner Check (01911000999) -> 0 direct reports, caught via Graph Risk Propagation!
        res_zd = client.post("/api/check", json={"identifier": "01911000999", "provider": "bKash"}).json()
        assert res_zd["independent_reports"] == 0
        assert res_zd["zero_day_network_flag"] is True
        assert res_zd["risk_level"] in ("ORANGE", "RED")

        # 4. Hard Yellow Cap for Single Unverified Report (01811000333)
        res_single = client.post("/api/check", json={"identifier": "01811000333"}).json()
        assert res_single["independent_reports"] == 1
        assert res_single["risk_level"] == "YELLOW"
        assert res_single["risk_score"] <= 34

        # 5. Innocent Merchant Protected from Brigading (01711000555)
        res_merch = client.post("/api/check", json={"identifier": "01711000555"}).json()
        assert res_merch["risk_level"] == "GREEN"
        assert res_merch["quarantined_reports"] >= 3

        # 6. Banglish Zero-Day Scam SMS Scan
        scan_res = client.post(
            "/api/scan/message",
            json={
                "message": "Sir apnar bKash account block hobe. Verify OTP now at bkash-verify-bd.xyz",
                "sender_number": "01911000999",
            },
        ).json()
        assert scan_res["scam_score"] >= 90
        assert scan_res["zero_day_linked"] is True
        assert "OTP Phishing" in scan_res["signals"]
        assert "Lookalike URL" in scan_res["signals"]

        # 7. Bangla Unicode Scam SMS Scan & Safe Education Message Anti-False-Positive
        bn_res = client.post(
            "/api/scan/message",
            json={
                "message": "বিকাশ কাস্টমার কেয়ার অফিস থেকে বলছি, আপনার অ্যাকাউন্ট বন্ধ হয়ে যাবে। এখনি ওটিপি কোড বলুন।"
            },
        ).json()
        assert bn_res["scam_score"] >= 75

        safe_edu = client.post(
            "/api/scan/message",
            json={"message": "বিকাশ কখনোই আপনার পিন বা ওটিপি জানতে চায় না। গোপন কোড শেয়ার করবেন না।"},
        ).json()
        assert safe_edu["scam_score"] < 30

        # 8. Two-Step Live Reporting & Corroboration on a Fresh Number (01799887766)
        rep1 = client.post(
            "/api/reports",
            headers={"Authorization": f"Bearer {rahim['token']}"},
            data={
                "identifier": "01799887766",
                "provider": "bKash",
                "scam_category": "Fake Customer Care / OTP Phishing",
                "amount_bdt": "4000",
                "narrative": "Caller demanded OTP 554433 and my Balance: BDT 19,200.",
                "auto_generate_demo_receipt": "true",
            },
        ).json()
        assert rep1["redaction_summary"]["pii_redacted_count"] >= 2
        assert "[REDACTED" in rep1["redaction_summary"]["narrative_redacted"]
        # First report must be capped at YELLOW!
        assert rep1["updated_entity_profile"]["risk_level"] == "YELLOW"

        # Independent second user reports same number -> escalates to ORANGE/RED!
        rep2 = client.post(
            "/api/reports",
            headers={"Authorization": f"Bearer {nusrat['token']}"},
            data={
                "identifier": "01799887766",
                "provider": "bKash",
                "scam_category": "Fake Customer Care / OTP Phishing",
                "amount_bdt": "2800",
                "narrative": "Separate customer care impersonation scam via bkash-verify-bd.xyz link.",
                "linked_url": "bkash-verify-bd.xyz",
                "auto_generate_demo_receipt": "true",
            },
        ).json()
        assert rep2["updated_entity_profile"]["independent_reports"] == 2
        assert rep2["updated_entity_profile"]["risk_level"] in ("ORANGE", "RED")

        # 9. Dispute Appeal + Moderator Resolution + Audit Trail
        ap = client.post(
            "/api/appeals",
            headers={"Authorization": f"Bearer {merchant['token']}"},
            json={
                "identifier": "01799887766",
                "reason_type": "FALSE_REPORT",
                "explanation": "Requesting human audit of transaction dispute.",
                "otp_code": "202700",
            },
        ).json()
        assert ap["safe_harbor_enabled"] is True

        chk_after_appeal = client.post("/api/check", json={"identifier": "01799887766"}).json()
        assert chk_after_appeal["has_active_dispute"] is True

        res_mod = client.post(
            f"/api/admin/appeals/{ap['appeal_id']}/resolve",
            headers={"Authorization": f"Bearer {moderator['token']}"},
            json={"decision": "REJECTED", "moderator_note": "Two independent redacted receipts verified."},
        )
        assert res_mod.status_code == 200

        # 10. Graph & STEM Benchmark Suite
        bm = client.get("/api/benchmark").json()
        assert bm["ai_nlp_and_url"]["overall"]["f1"] >= 0.90
        assert bm["anti_brigading_and_safety"]["innocent_merchant_protected_green"] is True
