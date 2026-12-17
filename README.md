# STELLA SHIELD v2 — WORTEC 2027 Competition Prototype

**Tagline:** *Think Before You Transfer.* — টাকা পাঠানোর আগে যাচাই করুন।  
**Domain:** Artificial Intelligence & Smart Technologies

An explainable AI and Graph-Powered Pre-Transaction Fraud Intelligence Network designed for Mobile Financial Services (`bKash`, `Nagad`, `Rocket`, banks) and scalable across South & Southeast Asia.

---

## 🏆 WORTEC 2027 — Selected for International Round (Kuala Lumpur, Malaysia)

<p align="center">
  <img src="Posters/Social_Brand_Kit/poster_wortec2027_selected.png" alt="Stella Shield — Selected for WORTEC 2027 International Round" width="540" />
</p>

---

## 1. Quick Start (Run Locally on Laptop & Smartphone)

Start both the **FastAPI Backend** (`http://localhost:8000`) and **Responsive Web & Mobile Super-App + Central Intelligence Dashboard** (`http://localhost:5173`) with one command:

```bash
./start_demo.sh
```

Or run them in separate terminals:

```bash
# Terminal 1 — Backend API & AI/Graph Engine
cd backend
./.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000

# Terminal 2 — Responsive Citizen App & Moderator Intelligence Console
cd frontend
npm run dev
```

- **Laptop / Screen-Share Live Judging:** Open `http://localhost:5173`
- **Same Wi-Fi Smartphone Browser:** Open `http://<your-mac-lan-ip>:5173` (both backend and Vite proxy are configured for seamless responsive resizing on mobile and desktop).

---

## 2. Synthetic Judge Demo Cheat Sheet (`SYNTHETIC TEST DATA`)

All pre-seeded identifiers are 100% synthetic and stored only as `HMAC-SHA256` blind indexes:

| Scenario | Test Input | Provider | Expected Live Behavior |
| :--- | :--- | :--- | :--- |
| **High-Risk Mule Ring Leader** | `01711000891` | bKash | **RED (`HIGH RISK • 84/100`)** — 3 independent corroborated reports, 2 PII-redacted receipts, linked to `bkash-verify-bd.xyz` |
| **Zero-Day Burner Number** | `01911000999` | bKash | **ORANGE (`Zero-Day Network Warning`)** — `0` direct reports, caught on Day 1 via `NetworkX` graph propagation |
| **Single Unverified Report** | `01811000333` | Nagad | **YELLOW (`Limited Caution`)** — Hard Yellow cap prevents a single unverified accusation from turning Red |
| **Protected Innocent Merchant** | `01711000555` | bKash | **GREEN (`No Active Risk`)** — 3 coordinated fake burst/duplicate-`dHash` reports auto-quarantined by Sybil Guard |
| **Recycled Dormant SIM** | `01511000777` | Rocket | **YELLOW (`Time-Decayed`)** — 180-day exponential decay + active SIM-Reassignment Safe-Harbor appeal |
| **Clean Unreported Recipient** | `01811000204` | Nagad | **GREEN (`NO REPORTS`)** — Clean baseline with responsible verification reminder |

---

## 3. Running Automated Tests

```bash
cd backend
./.venv/bin/pytest -v
```
