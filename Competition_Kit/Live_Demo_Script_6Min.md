# STELLA SHIELD — 6-Minute Online Live Judging Script (WORTEC 2027)

> **Target Format:** 90s Slides → 3m 30s Live Prototype Demo → 60s Benchmark & Close (Total: **6:00**; leaves full time for Judge Q&A).  
> **Before Joining the Judging Call (5 mins prior):**
> 1. Run `./start_demo.sh` so `http://localhost:5173` and `http://localhost:8000` are live.
> 2. Open two browser tabs side by side:
>    - **Tab 1:** `Competition_Kit/STELLA_SHIELD_Pitch_Deck.html` (press `F` for Fullscreen)
>    - **Tab 2:** `http://localhost:5173` (click **Reset Demo** once so the synthetic dataset is 100% fresh, and verify active persona is **Rahim (citizen)**).
> 3. Keep your pre-recorded backup video open in QuickTime minimized just in case of Wi-Fi issues.

---

## PART 1 — PITCH DECK OPENING (0:00 – 1:30)

### 0:00 – 0:25 | Slide 1 (Cover) & Slide 2 (The Crisis)
- **Action:** Start on Slide 1, press `→` to Slide 2.
- **Say (English):** *"Honorable judges, in 2025 alone, Bangladesh recorded over 81,000 digital financial fraud incidents—losing **81.32 crore Taka** through Mobile Financial Services like bKash and Nagad. Nearly **90% of that money is never recovered** because scammers split and cash out stolen funds across mule accounts in minutes. Post-scam reporting is too late. That is why we built **STELLA SHIELD — Think Before You Transfer**."*
- **Bangla Cue:** *"সম্মানিত বিচারকবৃন্দ, ২০২৫ সালেই বাংলাদেশে MFS-এ ৮১.৩২ কোটি টাকা প্রতারণার শিকার হয়েছে এবং প্রায় ৯০% টাকা আর কখনো উদ্ধার হয়নি। টাকা চলে যাওয়ার পর রিপোর্ট করে লাভ হয় না—তাই আমরা বানিয়েছি STELLA SHIELD, টাকা পাঠানোর আগেই প্রতারণা ঠেকানোর সিস্টেম।"*

### 0:25 – 0:55 | Slide 3 (Regional Novelty) & Slide 4 (4-Layer Architecture)
- **Action:** Press `→` to Slide 3, then Slide 4.
- **Say:** *"Unlike Truecaller—which scrapes contact books—or Malaysia's Semak Mule—which relies on slow police-report lag and shows brand-new burner SIMs as clean—STELLA SHIELD combines **four real-time layers**: keyed HMAC-SHA256 blind indexing for privacy, code-mixed Bangla/Banglish AI with auto-PII screenshot redaction, NetworkX zero-day graph propagation, and automated Sybil brigading protection."*

### 0:55 – 1:30 | Slide 5 (Live Demo Transition) → Switch to Tab 2 (`http://localhost:5173`)
- **Action:** Switch browser tab to `http://localhost:5173`. (Optional: click `STELLA SHIELD` top-left to flash the pitch-black splash screen for 1 second, then tap to enter).
- **Say:** *"Every record you are about to see is explicitly labeled **Synthetic Test Data**, and every feature runs live on our FastAPI, Scikit-Learn, and NetworkX backend."*

---

## PART 2 — LIVE PROTOTYPE WALKTHROUGH (1:30 – 5:00)

### 1:30 – 2:15 | Step 1: Pre-Transfer Verification (`01711000891`)
- **Action:** On **Verify Recipient**, click the quick test chip **`017XX-XXX891 (High-Risk)`** (or type `01711000891` and click **Verify**).
- **Point out on screen:**
  1. Masked identifier `017XX-XXX891` — never exposes personal names or labels anyone a criminal.
  2. **HIGH RISK • 84/100** with **3 Independent Reports**, **2 Verified Auto-Redacted Receipts**, and the **Explainable Risk Score Math** on the right panel (including 180-day time decay).
  3. Click **Share Warning to Family** to show 1-tap WhatsApp family alert copy.
- **Say:** *"Before sending 5,000 Taka on bKash, a user checks this number in under a second—sees 3 corroborated independent reports, redacted receipts, and avoids the scam."*

### 2:15 – 3:05 | Step 2: Zero-Day Burner Catch with Banglish AI (`01911000999`)
- **Action:** Click **AI Scam Scanner** in the left sidebar. Click the preset **`Banglish Zero-Day SMS`** (`"Sir apnar bKash account block hobe. Verify OTP now at bkash-verify-bd.xyz"` with sender `01911000999`) and click **Analyze Message**.
- **Point out on screen:**
  1. Highlighted manipulation phrases in red (`block hobe`, `Verify OTP`, `bkash-verify-bd.xyz`) + detected language **Banglish**.
  2. Pitch-black verdict card: **`94% SCAM • ZERO-DAY LINKED`**.
- **Say:** *"Judges often ask: what if a scammer switches to a brand-new burner SIM? Here, `019XX-XXX999` has **zero prior reports**—yet our Banglish NLP flags the OTP manipulation AND our graph engine sees it shares `bkash-verify-bd.xyz` with flagged accounts, catching the burner SIM on Day 1."*

### 3:05 – 3:45 | Step 3: Live Reporting + Auto-PII Redaction & Hard Yellow Cap
- **Action:** Click **Report Fraud** in the left sidebar.
  - Enter a fresh test number: `01799000123`, keep the narrative containing dummy `OTP 883920` and `Balance: BDT 14,500`, keep **Attach synthetic MFS receipt** checked, and click **Submit Evidence-Backed Report**.
- **Point out on screen:**
  1. The confirmation card shows **PII Scrubbed** (`[REDACTED OTP/PIN CODE]`, `[REDACTED ACCOUNT BALANCE]`) AND the **visually auto-redacted receipt image** with black-and-red privacy bars!
  2. Click **View Updated Risk Result →** and show it is strictly capped at **YELLOW (Level 1 — Limited Caution)**, NOT Red!
- **Say:** *"Notice two safeguards: first, STELLA SHIELD automatically scrubs sensitive OTPs and balances from text and screenshots; second, a single unverified report can **never** turn a number Red."*

### 3:45 – 5:00 | Step 4: Admin Console — Live 3-Bot Sybil Attack Blocked + Syndicate Graph + Benchmark
- **Action:** Click **Admin Console** in the top black header bar.
  1. Open **Moderation & Sybil Quarantine** tab → click **`Run 3-Bot Attack Test`**.
     - **Point out:** The green confirmation banner proves all 3 coordinated throwaway bot accounts (copy-paste text + reused `dHash` screenshot) were **100% quarantined**, keeping innocent merchant `017XX-XXX555` **GREEN (Score 0/100)**.
  2. Click **Fraud Syndicate Graph** tab → click a red phishing node (`bkash-verify-bd.xyz`) to show connected mule wallets (`RING-01`, `RING-02`) on the realistic cartographic map!
  3. Click **Appeals & Audit Trail** tab → show the OTP-verified **SIM-Recycled Appeal** (`015XX-XXX777`) and immutable Moderator Audit Log.
  4. Click **STEM Benchmark (STELLA-Synth-BD)** tab → briefly highlight **98%+ F1 across Bangla/Banglish/English/Mixed**, **100% Sybil Block**, and **< 5 ms p95 search latency**.

---

## PART 3 — CLOSING & IMPACT (5:00 – 6:00)

- **Action:** Switch back to Tab 1 (**Slide 7 — Business Model & Global Scaling**).
- **Say:** *"STELLA SHIELD is **100% free forever for citizens**, sustained through a B2B Threat Intelligence API for banks, MFS operators, and e-commerce platforms. Because our identifier and language adapters are modular, expanding from Bangladesh's bKash and Nagad to Malaysia's DuitNow and Touch 'n Go takes only a configuration swap. Thank you—we are ready for your questions."*
