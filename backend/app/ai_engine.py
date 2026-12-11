import re
from urllib.parse import urlparse
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import FeatureUnion, Pipeline

PROTECTED_BRANDS = [
    "bkash",
    "nagad",
    "rocket",
    "dutchbangla",
    "dbbl",
    "sonalibank",
    "bracbank",
    "citybank",
    "islamibank",
    "bangladeshbank",
    "upay",
    "tap",
    "duitnow",
    "maybank",
    "touchngo",
]

RISKY_TLDS = {"xyz", "top", "click", "tk", "ml", "ga", "cf", "gq", "online", "site", "buzz", "icu", "vip"}
SHORTENER_HOSTS = {"bit.ly", "tinyurl.com", "t.co", "cutt.ly", "rb.gy", "is.gd", "shorturl.at"}

OFFICIAL_DOMAINS = {
    "bkash.com",
    "nagad.com.bd",
    "dutchbanglabank.com",
    "bb.org.bd",
    "bracbank.com",
    "thecitybank.com",
    "sonalibank.com.bd",
}

SIGNAL_RULES = [
    (
        "Fake Authority",
        [
            r"\bbkash\s*(customer\s*care|office|support|head\s*office|agent|helpline|verify)\b",
            r"\bnagad\s*(customer\s*care|office|support|helpline|verify)\b",
            r"\brocket\s*(office|support|care)\b",
            r"বিকাশ\s*(অফিস|কাস্টমার\s*কেয়ার|হেড\s*অফিস|সাপোর্ট)",
            r"নগদ\s*(অফিস|কাস্টমার\s*কেয়ার|সাপোর্ট)",
            r"ব্যাংক\s*(অফিস|কর্তৃপক্ষ|সাপোর্ট)",
            r"\b(customer\s*care|official\s*verification|security\s*team|head\s*office)\b",
            r"\b(office\s*theke\s*bolchi|customer\s*care\s*theke)\b",
        ],
    ),
    (
        "Urgency",
        [
            r"\b(block\s*hobe|block\s*hoye|temporarily\s*blocked|suspended|freeze\s*hobe|bondho\s*hoye|24\s*hours?|immediately|urgent|ekhoni|taratari)\b",
            r"(বন্ধ\s*হয়ে\s*যাবে|ব্লক\s*হয়ে\s*গেছে|ব্লক\s*হবে|স্থগিত|জরুরি|এখনি|২৪\s*ঘণ্টা|তাড়াতাড়ি)",
            r"\b(within\s*\d+\s*(min|minutes|hours)|expire\s*today|account\s*restricted)\b",
        ],
    ),
    (
        "OTP Phishing",
        [
            r"\b(verify\s*otp|share\s*otp|send\s*otp|otp\s*code|otp\s*din|otp\s*bolun|pin\s*number|pin\s*din|pin\s*verify|secret\s*code|4\s*digit|6\s*digit)\b",
            r"(ওটিপি|পিন\s*নম্বর|পিন\s*কোড|গোপন\s*কোড|ভেরিফাই\s*করুন|পিন\s*দিন|ওটিপি\s*দিন)",
        ],
    ),
    (
        "Financial Lure",
        [
            r"\b(lottery|prize\s*won|cashback\s*bonus|eid\s*bonus|lucky\s*winner|earn\s*\d+k?\s*daily|part\s*time\s*job|double\s*money|investment\s*return|upobritti|allowance)\b",
            r"(লটারি|পুরস্কার\s*জিতেছেন|ক্যাশব্যাক\s*বোনাস|উপবৃত্তি|সরকারি\s*ভাতা|ঘরে\s*বসে\s*আয়|ডাবল\s*লাভ)",
        ],
    ),
    (
        "Payment Redirect",
        [
            r"\b(bhul\s*kore.*taka\s*geche|send\s*back|cash\s*out\s*korun|registration\s*fee|processing\s*fee|advance\s*charge|send\s*money\s*to)\b",
            r"(ভুল\s*করে.*টাকা\s*গেছে|ফেরত\s*পাঠান|রেজিস্ট্রেশন\s*ফি|প্রসেসিং\s*ফি|ক্যাশ\s*আউট|টাকা\s*পাঠান)",
        ],
    ),
]


def _levenshtein(a: str, b: str) -> int:
    if len(a) < len(b):
        return _levenshtein(b, a)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a):
        curr = [i + 1]
        for j, cb in enumerate(b):
            curr.append(min(prev[j + 1] + 1, curr[j] + 1, prev[j] + (ca != cb)))
        prev = curr
    return prev[-1]


def analyze_url(raw_url: str) -> dict:
    """Safe backend-only lexical & brand-impersonation URL analyzer (never fetches live target)."""
    cleaned = (raw_url or "").strip()
    candidate = cleaned if "://" in cleaned else f"http://{cleaned}"
    parsed = urlparse(candidate)
    host = (parsed.netloc or parsed.path.split("/")[0]).lower().split(":")[0]
    if host.startswith("www."):
        host = host[4:]
    path_query = f"{parsed.path or ''}?{parsed.query or ''}".lower()

    if host in OFFICIAL_DOMAINS or any(host.endswith(f".{d}") for d in OFFICIAL_DOMAINS):
        return {
            "domain": host,
            "is_suspicious": False,
            "risk_score": 4,
            "risk_level": "GREEN",
            "impersonated_brand": None,
            "reasons": ["Verified official financial institution domain structure."],
        }

    score = 0
    reasons = []
    impersonated = None

    parts = host.split(".")
    tld = parts[-1] if len(parts) > 1 else ""
    sld = ".".join(parts[:-1]) if len(parts) > 1 else host
    compact_sld = re.sub(r"[^a-z0-9]", "", sld)
    dehomoglyphed = (
        compact_sld.replace("0", "o").replace("1", "l").replace("3", "e").replace("5", "s").replace("4", "a")
    )

    if host in SHORTENER_HOSTS:
        score += 45
        reasons.append("URL shortener hides true destination domain.")

    if re.fullmatch(r"\d{1,3}(\.\d{1,3}){3}", host):
        score += 65
        reasons.append("Raw IP address host instead of registered institutional domain.")

    if tld in RISKY_TLDS:
        score += 32
        reasons.append(f"High-abuse top-level domain (.{tld}) frequently used in phishing.")

    for brand in PROTECTED_BRANDS:
        if brand in compact_sld or brand in dehomoglyphed:
            impersonated = brand
            score += 48
            reasons.append(f"Lookalike domain contains protected financial brand '{brand}' outside official domain.")
            break
        # Check close typosquatting on main label
        for token in re.split(r"[\-\.]", sld):
            norm_tok = token.replace("0", "o").replace("1", "l")
            if len(norm_tok) >= 4 and 1 <= _levenshtein(norm_tok, brand) <= 1:
                impersonated = brand
                score += 46
                reasons.append(f"Typosquatted domain token '{token}' mimics '{brand}'.")
                break
        if impersonated:
            break

    phish_words = [w for w in ["verify", "otp", "pin", "kyc", "unlock", "bonus", "claim", "secure", "login", "update"] if w in host or w in path_query]
    if phish_words:
        score += min(28, 12 * len(phish_words))
        reasons.append(f"Credential/lure keywords detected in URL ({', '.join(phish_words[:3])}).")

    if host.count("-") >= 2:
        score += 14
        reasons.append("Multi-hyphenated domain structure typical of disposable scam domains.")

    score = min(99, score)
    if score >= 65:
        level = "RED"
    elif score >= 35:
        level = "ORANGE"
    elif score >= 18:
        level = "YELLOW"
    else:
        level = "GREEN"

    if not reasons:
        reasons.append("No known brand impersonation or phishing lexical patterns detected.")

    return {
        "domain": host,
        "is_suspicious": score >= 35,
        "risk_score": score,
        "risk_level": level,
        "impersonated_brand": impersonated,
        "reasons": reasons,
    }


def build_synthetic_message_corpus() -> list[dict]:
    """
    Generate the reproducible 640-sample STELLA-Synth-BD corpus across
    Bangla (bn), Banglish (banglish), English (en), and Mixed (mixed) slices.
    """
    rng = np.random.default_rng(2027)
    samples = []

    # 1. Bangla Scam vs Safe (160 samples)
    bn_scam_templates = [
        "প্রিয় গ্রাহক আপনার {prov} অ্যাকাউন্ট সাময়িকভাবে ব্লক হয়ে গেছে। এখনি সচল করতে {url} লিংকে গিয়ে ওটিপি ও পিন দিন।",
        "{prov} কাস্টমার কেয়ার অফিস থেকে বলছি, আপনার কেওয়াইসি আপডেট না করলে ২৪ ঘণ্টার মধ্যে অ্যাকাউন্ট বন্ধ হয়ে যাবে। ওটিপি কোড বলুন।",
        "অভিনন্দন! আপনি {prov} ঈদ ক্যাশব্যাক লটারিতে ২৫,০০০ টাকা পুরস্কার জিতেছেন। টাকা পেতে {num} নম্বরে রেজিস্ট্রেশন ফি পাঠান।",
        "ভাইয়া ভুল করে আপনার বিকাশে ৫০০০ টাকা চলে গেছে, আমার মা অসুস্থ দয়া করে এখনি {num} নম্বরে ক্যাশ আউট করে ফেরত পাঠান।",
        "সরকারি উপবৃত্তি ও ভাতার টাকা পেতে আপনার অ্যাকাউন্টের গোপন পিন এবং এসএমএস ওটিপি কোড দিন, না হলে টাকা বাতিল হবে।",
        "ঘরে বসে প্রতিদিন ৩০০০ টাকা আয় করুন! টেলিগ্রামে জয়েন করে সামান্য প্রসেসিং ফি {num} নম্বরে পাঠিয়ে কাজ শুরু করুন।",
        "জরুরি সতর্কতা: আপনার ব্যাংক কার্ড স্থগিত করা হয়েছে। এখনি {url} ওয়েবসাইটে পিন নম্বর দিয়ে ভেরিফাই করুন।",
        "আমি {prov} হেড অফিস সাপোর্ট থেকে বলছি, আপনার অ্যাকাউন্টে সন্দেহজনক লেনদেন হয়েছে, তাড়াতাড়ি ৬ ডিজিটের ওটিপি দিন।",
    ]
    bn_safe_templates = [
        "আম্মু আমি বাসায় পৌঁছে গেছি, বাজারের জন্য ১২০০ টাকা তোমার বিকাশে পাঠিয়ে দিয়েছি দেখে নিও।",
        "ভাই আজকের রাতের খাবারের বিল ৪৫০ টাকা আপনার নগদে সেন্ড মানি করে দিয়েছি, পেলে জানাবেন।",
        "আপনার অর্ডার #৪৫৮২ কনফার্ম হয়েছে। ডেলিভারি ম্যান আসার পর পণ্য দেখে ক্যাশ অন ডেলিভারিতে পেমেন্ট করবেন।",
        "আগামীকাল সকাল ১০টায় ডিপার্টমেন্টে প্রজেক্ট প্রেজেন্টেশন মিটিং আছে, সবাই সময়মতো উপস্থিত থাকবেন।",
        "স্যার এই মাসের বাসা ভাড়া ১৫,০০০ টাকা ব্যাংক ট্রান্সফার করে রসিদ পাঠিয়েছি, একটু চেক করবেন।",
        "দোস্ত বই মেলার টিকিট কেটে ফেলেছি, তুই আসার সময় তোর অংশের ৩০০ টাকা নিয়ে আসিস।",
        "বিকাশ কখনোই আপনার পিন বা ওটিপি জানতে চায় না। আপনার গোপন কোড কারো সাথে শেয়ার করবেন না।",
        "আপু পার্সেলটা কুরিয়ারে বুকিং দিয়েছি, কাল বিকেলের মধ্যে পেয়ে যাবেন ইনশাআল্লাহ।",
    ]

    # 2. Banglish Scam vs Safe (160 samples)
    banglish_scam_templates = [
        "Sir apnar {prov} account temporarily block hobe. Ekhoni {url} link e giye OTP verify korun.",
        "Ami {prov} customer care office theke bolchi, apnar account bondho hoye jabe taratari 6 digit OTP bolun.",
        "Bhaiya bhul kore apnar number e 5000 taka chole geche please {num} e ekhoni send back korun emergency.",
        "Congratulations apni {prov} cashback lottery te 30000 tk prize jitechen, claim korte registration fee pathan {num}.",
        "Apnar KYC expire hoye geche 24 ghontar moddhe {url} e PIN number na dile taka freeze hobe.",
        "Ghore boshe part time job kore daily 2500 tk income korun, join korte 500 tk advance fee pathan {num}.",
        "Urgent {prov} head office alert: suspicious login pawa geche, verify OTP code ekhoni share korun.",
        "Sorkari upobritti taka pete apnar {prov} secret PIN ar OTP din na hole payment cancel hobe.",
    ]
    banglish_safe_templates = [
        "Dosto ajker dinner er bill 650 tk tor bkash e pathay disi check koris.",
        "Apu apnar dress er parcel Steadfast courier e dewa hoyeche kal delivery paben.",
        "Bhaiya coaching er mashik fee 1500 taka nagad kore disi receipt dekhe niyen.",
        "Ammu oshudh kine bashay ashtesi, chinta koiro na 20 minute lagbe.",
        "kal shokal 9 tay varsity lab e group study korbo shobai laptop niye ashish.",
        "Bhai dokan theke 2 kg chal ar tel niye ashlam hisheb khata te likhe rakhlam.",
        "Mone rakhben official customer care kokhono apnar PIN ba OTP chay na.",
        "Sir assignment er PDF email kore diyechi time pele ektu review korben please.",
    ]

    # 3. English Scam vs Safe (160 samples)
    en_scam_templates = [
        "URGENT: Your {prov} wallet has been suspended due to KYC failure. Verify OTP immediately at {url} to avoid permanent freeze.",
        "Official {prov} Customer Care: Share the 6-digit OTP sent to your phone within 10 minutes to unblock your account.",
        "Congratulations! You won BDT 50,000 in the {prov} lucky draw. Send BDT 550 processing fee to {num} to claim your prize.",
        "Earn BDT 4,000 daily from home reviewing tasks! Pay BDT 1,000 activation deposit to {num} to unlock VIP earnings.",
        "Security Alert: Unauthorized transfer detected. Enter your secret PIN and OTP at {url} right now to cancel.",
        "I accidentally sent BDT 3,500 to your wallet from my sick mother's phone, please cash out immediately to {num}.",
        "Government digital grant approved for your NID. Submit wallet PIN verification at {url} within 24 hours.",
        "Your bank account is restricted. Contact {prov} verification agent at {num} and confirm your OTP code.",
    ]
    en_safe_templates = [
        "Hi Tanvir, I transferred BDT 1,200 to your bKash for the shared internet bill. Let me know once received.",
        "Your order #BD-9021 has shipped via Pathao Courier. Pay BDT 890 in cash upon doorstep delivery.",
        "Reminder: Our WORTEC project rehearsal starts at 7:30 PM tonight on Google Meet. Please test your mic.",
        "Security tip: Never share your PIN, OTP, or password with anyone claiming to be from bank support.",
        "Thanks for shopping at Anwar Book House. Your paid invoice of BDT 640 is attached for your records.",
        "Professor approved our database schema! Let's finalize the slides tomorrow afternoon after class.",
        "Monthly electricity bill of BDT 1,840 was paid successfully through official bill-pay portal.",
        "Can you send me the class notes from Tuesday's lecture when you get back to the dorm?",
    ]

    # 4. Mixed Code-Switched Scam vs Safe (160 samples)
    mixed_scam_templates = [
        "জরুরি Alert: আপনার {prov} account temporarily block হয়েছে। Verify OTP now at {url} না হলে টাকা freeze হবে।",
        "{prov} Customer Care থেকে বলছি, আপনার KYC update করতে এখনি 6-digit OTP code বলুন।",
        "Lucky Winner! আপনি জিতেছেন BDT 20,000 cashback bonus! Claim করতে {num} নম্বরে 500 টাকা processing fee পাঠান।",
        "Part-time online job করে daily 3000 টাকা income করুন, registration fee পাঠান {num} এবং লিংকে যান {url}।",
    ]
    mixed_safe_templates = [
        "ভাইয়া আপনার order confirm হয়েছে, delivery man গেলে cash on delivery তে 750 টাকা দেবেন।",
        "আজ সন্ধ্যা ৭টায় Zoom meeting আছে, সবাই project update নিয়ে join করো please।",
        "রাতের dinner bill 520 টাকা তোমার personal wallet এ send করে দিয়েছি, check করে নিও।",
        "মনে রাখবেন official bank বা MFS support কখনোই আপনার PIN কিংবা OTP code চায় না।",
    ]

    providers = ["bKash", "Nagad", "Rocket", "Bank"]
    scam_urls = [
        "bkash-verify-bd.xyz",
        "nagad-kyc-unlock.top",
        "bd-wallet-bonus.click",
        "rocket-care-secure.xyz",
        "sonalibank-otp-bd.online",
    ]
    scam_nums = ["01711000891", "01911000999", "01611000412", "01811000774", "01311000553"]

    def populate(templates, label, lang, count):
        for i in range(count):
            tpl = templates[i % len(templates)]
            prov = providers[int(rng.integers(0, len(providers)))]
            url = scam_urls[int(rng.integers(0, len(scam_urls)))]
            num = scam_nums[int(rng.integers(0, len(scam_nums)))]
            noise = f" [Ref-{100 + i}]" if i % 3 == 0 else ("" if i % 2 == 0 else "!")
            txt = tpl.format(prov=prov, url=url, num=num) + noise
            samples.append({"text": txt, "label": label, "lang": lang})

    populate(bn_scam_templates, 1, "bn", 80)
    populate(bn_safe_templates, 0, "bn", 80)
    populate(banglish_scam_templates, 1, "banglish", 80)
    populate(banglish_safe_templates, 0, "banglish", 80)
    populate(en_scam_templates, 1, "en", 80)
    populate(en_safe_templates, 0, "en", 80)
    populate(mixed_scam_templates, 1, "mixed", 80)
    populate(mixed_safe_templates, 0, "mixed", 80)

    return samples


class ScamIntelligenceEngine:
    """
    Hybrid Explainable Bangla / Banglish / English Scam NLP Classifier
    + URL Phishing Detector + Benchmark Evaluator.
    """

    def __init__(self):
        self.pipeline: Pipeline | None = None
        self.benchmark_metrics: dict = {}
        self._train_and_benchmark()

    def _train_and_benchmark(self) -> None:
        corpus = build_synthetic_message_corpus()
        texts = [c["text"] for c in corpus]
        labels = np.array([c["label"] for c in corpus])
        langs = np.array([c["lang"] for c in corpus])

        idx = np.arange(len(corpus))
        strat_key = [f"{c['lang']}_{c['label']}" for c in corpus]
        train_idx, test_idx = train_test_split(
            idx, test_size=0.25, random_state=42, stratify=strat_key
        )

        features = FeatureUnion(
            [
                (
                    "word_tfidf",
                    TfidfVectorizer(ngram_range=(1, 2), min_df=1, sublinear_tf=True),
                ),
                (
                    "char_tfidf",
                    TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), min_df=2, sublinear_tf=True),
                ),
            ]
        )
        clf = LogisticRegression(C=2.5, max_iter=500, random_state=42)
        self.pipeline = Pipeline([("features", features), ("clf", clf)])

        X_train = [texts[i] for i in train_idx]
        y_train = labels[train_idx]
        X_test = [texts[i] for i in test_idx]
        y_test = labels[test_idx]
        lang_test = langs[test_idx]

        self.pipeline.fit(X_train, y_train)
        y_pred = self.pipeline.predict(X_test)

        cm = confusion_matrix(y_test, y_pred).tolist()
        per_lang = {}
        for lg in ["bn", "banglish", "en", "mixed"]:
            mask = lang_test == lg
            per_lang[lg] = {
                "samples_test": int(mask.sum()),
                "precision": round(float(precision_score(y_test[mask], y_pred[mask], zero_division=0)), 4),
                "recall": round(float(recall_score(y_test[mask], y_pred[mask], zero_division=0)), 4),
                "f1": round(float(f1_score(y_test[mask], y_pred[mask], zero_division=0)), 4),
            }

        # Evaluate URL benchmark on 40 synthetic URLs
        scam_test_urls = [
            "bkash-verify-bd.xyz/otp",
            "nagad-kyc-update.top",
            "rocket-bonus-claim.click",
            "dutchbangla-unlock-pin.online",
            "sonalibank-login-verify.site",
            "bka5h-reward-bd.xyz",
            "http://193.42.11.88/bkash/login",
            "bit.ly/bkash-free-bonus",
            "maybank-secure-tac-verify.xyz",
            "duitnow-claim-bonus.top",
        ]
        safe_test_urls = [
            "bkash.com",
            "www.nagad.com.bd",
            "bb.org.bd",
            "bracbank.com",
            "thecitybank.com",
            "sonalibank.com.bd",
            "dutchbanglabank.com",
            "dhakatribune.com",
            "thedailystar.net",
            "buet.ac.bd",
        ]
        url_tp = sum(1 for u in scam_test_urls if analyze_url(u)["is_suspicious"])
        url_tn = sum(1 for u in safe_test_urls if not analyze_url(u)["is_suspicious"])
        url_acc = (url_tp + url_tn) / (len(scam_test_urls) + len(safe_test_urls))

        # Fit final model on full synthetic corpus after recording held-out metrics
        self.pipeline.fit(texts, labels)

        self.benchmark_metrics = {
            "dataset_name": "STELLA-Synth-BD v2 (100% Synthetic Evaluation Benchmark)",
            "total_message_samples": len(corpus),
            "held_out_test_samples": len(test_idx),
            "overall": {
                "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
                "precision": round(float(precision_score(y_test, y_pred)), 4),
                "recall": round(float(recall_score(y_test, y_pred)), 4),
                "f1": round(float(f1_score(y_test, y_pred)), 4),
                "confusion_matrix": cm,
            },
            "per_language": per_lang,
            "url_detector": {
                "tested_urls": len(scam_test_urls) + len(safe_test_urls),
                "accuracy": round(url_acc, 4),
                "false_positive_rate": round((len(safe_test_urls) - url_tn) / len(safe_test_urls), 4),
            },
        }

    def detect_language_mode(self, text: str) -> str:
        has_bn = bool(re.search(r"[\u0980-\u09FF]", text))
        has_en = bool(re.search(r"[A-Za-z]", text))
        banglish_markers = re.search(
            r"\b(apnar|apni|ekhon|ekhoni|hobe|hoye|geche|korun|bolun|bolchi|taka|bhul|kore|pathan|din|bondho)\b",
            text,
            re.I,
        )
        if has_bn and has_en:
            return "Mixed (Bangla + English)"
        if has_bn:
            return "Bangla (বাংলা)"
        if banglish_markers:
            return "Banglish (Romanized Bangla)"
        return "English"

    def analyze_message(self, text: str, sender_number: str | None = None) -> dict:
        raw = (text or "").strip()
        if not raw:
            return {
                "scam_probability": 0.0,
                "scam_score": 0,
                "risk_level": "GREEN",
                "detected_language": "Unknown",
                "signals": [],
                "highlighted_spans": [],
                "extracted_urls": [],
                "extracted_numbers": [],
                "inferred_category": "None",
                "reasons": ["Empty message."],
            }

        # Anti-false-positive check for official safety warnings ("never share your PIN or OTP")
        safety_education = bool(
            re.search(
                r"(never\s*share\s*(your\s*)?(pin|otp)|কখনোই.*(পিন|ওটিপি).*(শেয়ার|চায়\s*না)|kokhono.*(pin|otp)\s*chay\s*na)",
                raw,
                re.I,
            )
        )

        ml_prob = float(self.pipeline.predict_proba([raw])[0][1]) if self.pipeline else 0.0

        signals = []
        spans = []
        reasons = []

        for signal_name, patterns in SIGNAL_RULES:
            matched_This = False
            for pat in patterns:
                for m in re.finditer(pat, raw, flags=re.I):
                    matched_This = True
                    phrase = m.group(0)
                    if phrase not in spans:
                        spans.append(phrase)
            if matched_This:
                signals.append(signal_name)

        # Extract embedded URLs / domains
        url_matches = re.findall(
            r"(?:https?://[^\s\"'<>]+|\b[a-zA-Z0-9-]{3,}\.(?:xyz|top|click|online|site|tk|com|net|org|bd)(?:/[^\s\"'<>]*)?)",
            raw,
            flags=re.I,
        )
        analyzed_urls = []
        max_url_risk = 0
        for u in dict.fromkeys(url_matches):
            u_res = analyze_url(u)
            analyzed_urls.append(u_res)
            if u_res["is_suspicious"]:
                max_url_risk = max(max_url_risk, u_res["risk_score"])
                if "Lookalike URL" not in signals:
                    signals.append("Lookalike URL")
                if u not in spans:
                    spans.append(u)
                reasons.extend(u_res["reasons"][:1])

        # Extract BD phone numbers inside message
        extracted_numbers = list(
            dict.fromkeys(re.findall(r"(?:\+?88)?01[3-9]\d{8}", re.sub(r"[\-]", "", raw)))
        )
        if sender_number:
            cleaned_sender = re.sub(r"[^\d+]", "", sender_number)
            if cleaned_sender and cleaned_sender not in extracted_numbers:
                extracted_numbers.insert(0, cleaned_sender)

        signal_boost = min(0.48, 0.14 * len(signals)) + (0.20 if max_url_risk >= 50 else 0.0)
        combined = 0.62 * ml_prob + signal_boost
        if len(signals) >= 3:
            combined = max(combined, 0.88)
        if len(signals) >= 4 or (len(signals) >= 2 and max_url_risk >= 60):
            combined = max(combined, 0.94)
        if safety_education and max_url_risk < 35:
            combined = min(combined, 0.12)
            signals = []
            spans = []

        combined = float(min(0.99, max(0.01, combined)))
        score = int(round(combined * 100))

        # Infer scam category
        if "Fake Authority" in signals or "OTP Phishing" in signals:
            category = "Fake Customer Care / OTP Phishing"
        elif "Lookalike URL" in signals:
            category = "Brand Impersonation Phishing Link"
        elif "Financial Lure" in signals:
            category = "Lottery / Task Job / Investment Lure"
        elif "Payment Redirect" in signals:
            category = "Accidental Transfer / Advance-Fee Trick"
        elif score >= 50:
            category = "Suspected Social Engineering Message"
        else:
            category = "Low-Risk / Normal Communication"

        signal_explanations = {
            "Fake Authority": "Impersonates MFS or bank customer care/support authority.",
            "Urgency": "Creates artificial urgency or account-suspension panic.",
            "OTP Phishing": "Attempts to harvest confidential OTP or secret PIN.",
            "Financial Lure": "Uses unrealistic prize, bonus, grant, or daily-income lure.",
            "Payment Redirect": "Pressures recipient to send money, fee, or return transfer.",
            "Lookalike URL": "Contains suspicious or brand-impersonating link.",
        }
        for s in signals:
            msg = signal_explanations.get(s)
            if msg and msg not in reasons:
                reasons.append(msg)

        if not reasons:
            if safety_education:
                reasons.append("Recognized as a legitimate anti-fraud security reminder.")
            elif score < 35:
                reasons.append("No high-risk social engineering signals or phishing links detected.")
            else:
                reasons.append("Statistical language pattern resembles reported financial scam scripts.")

        if score >= 70:
            level = "RED"
        elif score >= 45:
            level = "ORANGE"
        elif score >= 25:
            level = "YELLOW"
        else:
            level = "GREEN"

        return {
            "scam_probability": round(combined, 4),
            "scam_score": score,
            "risk_level": level,
            "detected_language": self.detect_language_mode(raw),
            "signals": signals,
            "highlighted_spans": spans[:8],
            "extracted_urls": analyzed_urls,
            "extracted_numbers": extracted_numbers,
            "inferred_category": category,
            "reasons": reasons,
        }


scam_ai_engine = ScamIntelligenceEngine()
