# STELLA SHIELD v2 — Competition-Grade Concept Blueprint (WORTEC 2027)

**Positioning:** An Explainable AI & Graph-Powered Pre-Transaction Fraud Intelligence Network — purpose-built for Bangladesh's MFS ecosystem (`bKash`, `Nagad`, `Rocket`, banks) and architected to scale across South & Southeast Asia (including Malaysia's `DuitNow` / `Touch 'n Go` ecosystem for the WORTEC 2027 International Round).

**Recommended WORTEC 2027 Domain:** **Artificial Intelligence & Smart Technologies** *(Primary)* or **Digital Technology, Computing & IoT** *(Secondary)*  
**Tagline:** *Think Before You Transfer.* — টাকা পাঠানোর আগে যাচাই করুন।

---

## 1. Real-World Problem Validation (Evidence-Backed)

- **Massive Financial Loss:** According to Bangladesh Bank Payment Systems data (2025), Bangladesh recorded **81,423 digital financial fraud incidents** totaling **BDT 926.01 million (~92.6 crore)** — of which **Mobile Financial Services (MFS) alone accounted for BDT 813.2 million (~81.32 crore)**.
- **The Post-Scam Recovery Crisis (~90% Lost Forever):** Only **8.7%–10.7%** of stolen MFS funds are recovered (~BDT 742.5 million remained unrecovered in 2025). Recovery fails because fraud syndicates split and cash out stolen money across layered **mule account networks** within minutes — far faster than police or bank dispute workflows can react.
- **Why Existing Bank/MFS Security Alone Cannot Solve It:** Even when MFS providers run millisecond backend fraud detection and KYC checks (Bangladesh Bank flagged ~7,900 irregular MFS accounts in late 2026), **Authorized Push Payment (APP) social engineering** tricks the *legitimate user* into sending money or sharing OTPs/PINs voluntarily (~21% of DFS users encounter direct scam attempts yearly).
- **Core Thesis:** Post-fraud reporting cannot fix a 90%-unrecoverable loss problem. Prevention must happen **at the pre-transaction moment** and must expose **mule networks**, not just isolated phone numbers.

---

## 2. Competitive Edge (Including Malaysia's Benchmark)

WORTEC 2027 is jointly organized with **MYSO (Malaysia)**, where judges know **Semak Mule (PDRM)** and **ScamShield (Singapore)**. Proactively comparing STELLA SHIELD against regional and global solutions highlights true technical novelty:

| Capability | Facebook / Messenger Posts | Truecaller | Semak Mule (Malaysia PDRM) | ScamShield (Singapore) | Chakshu (India DoT) | **STELLA SHIELD v2** |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Pre-Transfer MFS/Bank Lookup** | Unsearchable | Phone only | Yes (Police-filed only) | Partial | No (Telecom only) | **Yes (MFS, Bank, Phone, URL)** |
| **Speed Before Police Report Lag** | Fast, chaotic | Fast, noisy | Slow (police-report lag) | Moderate | Moderate | **Real-time corroborated community** |
| **Zero-Day / Brand-New Burner Defense** | None | None | None ("Clean" until reported) | Partial (AI SMS) | None | **Yes (AI Tactic + Graph Propagation)** |
| **Bangla / English / Banglish Scam AI** | None | None | None | English/SG focus | India telecom focus | **Yes (Code-mixed + OCR)** |
| **Mule-Ring Graph Intelligence** | None | None | None | Internal only | Internal only | **Yes (Interactive Syndicate Graph)** |
| **Anti-Brigading & Fake-Evidence Defense** | None | Weak | Police-gated | Police-gated | Verification-gated | **Yes (pHash + Burst Sybil Guard)** |
| **Due-Process Dispute & Audit Trail** | None | Limited | Slow legal process | Limited | Telecom re-KYC | **Yes (OTP Appeal + Safe Harbor)** |
| **Privacy (No Contact-Book Scraping)** | Public doxxing | Scrapes contacts | Safe | Safe | Safe | **HMAC Blind Index + Auto-PII Redaction** |

---

## 3. Red-Team Audit: 6 Critical Upgrades in v2

### Upgrade 1: Solving the "Burner SIM / Zero-Day" Problem (3-Layer Defense)
1. **Layer 1 — Identity Layer (Known Entities):** Catches repeat phones, MFS wallets, and accounts via corroborated reports.
2. **Layer 2 — Behavioral Zero-Day Layer (0 Prior Reports):** Even if a number is brand new, the user pastes or shares the chat message, screenshot, or link. Our **Bangla/English/Banglish AI + URL Typosquatting Analyzer** flags the *scam tactic* immediately (urgency, fake customer care, OTP/PIN phishing, lookalike domains like `bkash-verify-bd.xyz`).
3. **Layer 3 — Graph Risk Propagation (Day-1 Network Catch):** If a brand-new number `B` appears alongside the *same phishing domain*, *same scam-script semantic cluster*, or *same co-reported payment account* as a known high-risk number `A`, **NetworkX Graph Propagation** automatically surfaces an **"Indirect Network Risk"** alert on `B` *before* multiple victims lose money.

### Upgrade 2: Concrete Anti-Abuse & Evidence Integrity Pipeline (Sybil Defense)
1. **Media Deduplication (`SHA-256` + Perceptual Hash `pHash`):** Detects identical or slightly cropped/recompressed screenshots reused across multiple fake reports.
2. **OCR Cross-Check & Automatic PII Redaction:** Extracts phone number, amount, and TrxID format from uploaded screenshots to verify consistency with the report — and **automatically blurs/redacts** sensitive fields (OTP, PIN, reporter balance, NID) *before* storage or moderation review.
3. **Coordinated Brigading / Burst Quarantine:** Flags suspicious bursts (multiple new accounts reporting one target inside a tight window, near-identical text cosine similarity > 0.85, or shared session/device fingerprint) and routes them to **"Integrity Quarantine"** instead of escalating the target to Red.
4. **Silent Reporter Trust Weight (No Gamification):** Preserves the anti-gamification rule (zero public badges/points for report count) while computing an internal trust weight (account verification + age + historical accuracy) so throwaway accounts carry minimal initial weight.

### Upgrade 3: Explainable, Auditable Hybrid AI & Risk Math
- **AI Module A — Code-Mixed Bangla / English / Banglish Scam Classifier:** Character + word n-gram TF-IDF (robust to Banglish spelling variants like `bkash`/`bikash`/`b-kash`) + calibrated **Logistic Regression / Linear SVM**, paired with **6 Interpretable Manipulation Signals** (*Authority Impersonation*, *Artificial Urgency/Threat*, *Credential Harvesting*, *Financial Lure*, *Off-Platform Payment Pressure*, *Suspicious Link*).
- **AI Module B — Safe Backend URL & Brand-Impersonation Detector:** Backend-only lexical + Levenshtein/homoglyph similarity check against Bangladeshi & regional financial brands (`bkash`, `nagad`, `rocket`, `dutchbangla`, `sonalibank`, `maybank`, `duitnow`), risky TLDs, obfuscation, shorteners, and cached public threat feeds.
- **Module C — Explainable Composite Risk Index with Recycled-SIM Time Decay:**
  Under BTRC rules, dormant SIM numbers are recycled to new innocent users after ~15–18 months. Effective corroborated weight applies exponential time decay (half-life `tau = 180` days):

  `W_ind(e, t) = sum_{i in I(e)} [ w_rep(i) * q_ev(i) * 2^(-delta_t_i / 180) ]`

  `R(e, t) = D_dispute(e) * min(100, 55*(1 - exp(-0.65 * W_ind(e, t))) + 20*S_graph(e) + 15*S_ai(e) + 10*S_auth(e))`

  - **Hard Safety Rule:** A single unverified report (no authoritative flag, no high-confidence phishing-graph link) is **hard-capped at Yellow** — never Orange or Red.
  - **Honest Framing:** Presented as a Prototype Composite Risk Index (0–100) with factor-by-factor explanation, explicitly noting field calibration is required before claiming statistical probability.

### Upgrade 4: Defamation-Safe & Privacy-By-Design Legal Architecture
- **Exact-Match Blind Index Only (`HMAC-SHA256` with server-side secret key):** Prevents public "Wall of Shame" directories or scraping.
- **Strict Neutral Language:** Displays masked identifiers (`017XX-XXX891`) + factual provenance (*"3 independent evidence-backed community reports citing Fake Customer Care"*), never naming individuals or auto-labeling anyone a "criminal."
- **OTP-Verified Fast-Track Appeal & SIM-Reassignment Path:** Allows legitimate owners to challenge false or recycled-SIM reports, immediately adding a **"Disputed — Under Review"** Safe-Harbor badge and full audit trail.

### Upgrade 5: Frictionless Adoption + Zero-Paywall Sustainability Model
- **Zero-Friction User Touchpoints:** No-login instant lookup, Copy-to-Check & Share-to-STELLA SHIELD, 1-Tap Shareable Family Warning Card for WhatsApp/Messenger groups, and future WhatsApp/Messenger/Telegram bot lookup channel.
- **B2B2G Sustainability:** 100% free forever for citizens; sustained by B2B Threat Intelligence API & Syndicate Graph licensing for banks, MFS operators, e-commerce/F-commerce marketplaces, and payment gateways — with modular localization for ASEAN/South Asia (Malaysia, Indonesia, India, Kenya).

### Upgrade 6: Reproducible STEM Evaluation Suite (`STELLA-Synth-BD`)
- Explicitly labeled **Synthetic Benchmark Suite (`STELLA-Synth-BD`)** integrated into the Intelligence Dashboard:
  - **600+ synthetic messages** across Bangla, English, Banglish, and mixed-script → live **Precision, Recall, F1-Score, Confusion Matrix** per language slice.
  - **150+ synthetic URLs** → phishing detection accuracy & false positive rate.
  - **Planted Mule-Network Graph** (40–60 synthetic entities, 3 hidden fraud rings, 1 simulated 5-account brigading attack, 1 recycled-SIM aged report) → **Ring Recovery Accuracy**, **Zero-Day Propagation Lift**, **Brigading Block Rate**, and **p95 Search Latency (< 50 ms)**.

---

## 4. Upgraded Live Judge Demo Flow (6 Minutes — Online Judging)

1. **Problem Hook (0:45):** BDT 81.32 crore MFS loss, ~90% unrecovered, Semak Mule vs. STELLA SHIELD matrix.
2. **First Report + Auto-PII OCR (0:45):** Victim 1 uploads fake bKash Customer Care screenshot → OCR extracts details & auto-redacts sensitive PII → **Yellow (L1 Unverified)**.
3. **Live Brigading Attack Blocked (0:45):** Simulate 4-report burst + re-uploaded screenshot targeting an innocent merchant → **pHash + Burst Sybil Guard quarantines attack**; merchant stays protected.
4. **Independent Corroboration (0:30):** Victim 2 (independent user) reports the real Step 1 scammer → risk transparently escalates to **Orange/Red** with factor breakdown.
5. **Zero-Day Burner Catch (1:00):** Brand-new number (`0` prior reports) sends a Banglish scam SMS with `bkash-verify-bd.xyz` → AI flags manipulation triggers + URL check flags typosquatting + **Graph Propagation** links it to Step 1's ring → **Day-1 Indirect Network Warning**.
6. **Pre-Transfer Save (0:30):** New user checks number before transferring BDT 5,000 → cancels transfer & generates shareable family warning card.
7. **Dispute & Moderator Audit (0:45):** Owner submits OTP-verified appeal → Safe-Harbor banner appears → Moderator reviews redacted evidence, quarantine alerts, and logs audited decision.
8. **Syndicate Graph & Benchmark Metrics (1:00):** Explore interactive `Cytoscape.js` mule-ring graph + `STELLA-Synth-BD` evaluation dashboard.

---

## 5. Judge Q&A Shield (Top 7 Tough Questions)

1. **Semak Mule / Truecaller comparison:** Unifies real-time community corroboration, code-mixed Bangla/Banglish AI, zero-day graph propagation, and privacy-safe dispute governance — none of which exist together in Semak Mule, ScamShield, Chakshu, or Truecaller.
2. **Burner SIM rotation:** 3-Layer Defense catches Day-1 numbers via behavioral Banglish/English AI, phishing URL analysis, and Graph Risk Propagation across shared infrastructure.
3. **Malicious fake-report brigading:** Hard Yellow cap for single reports + `pHash` image dedup + Burst Sybil Quarantine + OTP-verified Safe-Harbor appeal + human audit trail.
4. **Recycled SIM numbers:** Exponential time decay (`tau = 180` days) + explicit SIM-Reassignment Appeal workflow.
5. **Defamation & privacy compliance:** Synthetic test data only in prototype; `HMAC-SHA256` exact-match blind indexing (no public directory), masked IDs, auto-PII redaction, strictly factual wording.
6. **Direct bKash/Nagad integration:** Honest phased roadmap — public merchant APIs don't expose private customer ledgers; Phase 4 institutional API integration requires formal partnership and regulatory sign-off.
7. **Business sustainability:** Free forever for citizens; B2B Threat Intelligence API & Syndicate Graph SaaS for banks, MFS providers, and e-commerce platforms.

---

## 6. 7-Day Sprint Plan (Dec 10 → Dec 17 Online Live Judging)

- **Day 1 (Dec 10–11):** Lock v2 spec, verify WORTEC registration, build `STELLA-Synth-BD` synthetic dataset & database schema.
- **Day 2 (Dec 12):** FastAPI backend core (auth, `HMAC-SHA256` blind lookup, reporting, evidence upload + auto-PII OCR).
- **Day 3 (Dec 13):** Intelligence engine (Bangla/Banglish NLP model, URL analyzer, composite risk formula, Sybil/pHash guard, NetworkX graph propagation).
- **Day 4 (Dec 14):** React mobile-first User App (pre-transfer lookup, report flow, AI message/URL scanner, appeal flow, shareable warning card).
- **Day 5 (Dec 15):** React Central Intelligence Dashboard (moderation queue, brigading quarantine panel, appeals, audit log, `Cytoscape.js` fraud graph, benchmark panel).
- **Day 6 (Dec 16):** Run evaluation suite, finalize pitch deck + digital poster, record backup demo video.
- **Day 7 (Dec 17):** Timed 6-minute rehearsals, Q&A drill, Online Live Judging (7:00 PM – 9:00 PM).
