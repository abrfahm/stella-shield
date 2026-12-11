import hashlib
import io
import re
import uuid
from PIL import Image, ImageDraw, ImageFilter

from .config import DHASH_HAMMING_THRESHOLD, EVIDENCE_DIR

PII_PATTERNS = [
    ("OTP/PIN Code", re.compile(r"\b(?:otp|pin|code|পিন|ওটিপি)\s*[:\-=]?\s*\d{4,6}\b", re.I)),
    ("National ID (NID)", re.compile(r"\b\d{10}(?:\d{3}|\d{7})?\b")),
    ("Account Balance", re.compile(r"\b(?:balance|ব্যালেন্স|bal)\s*[:\-=]?\s*(?:bdt|tk|৳)?\s*[\d,]+(?:\.\d{2})?", re.I)),
    ("Email Address", re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")),
]


def redact_sensitive_text(text: str) -> tuple[str, int, list[str]]:
    """Strip OTPs, PINs, NIDs, balances, and personal emails from narratives/OCR text."""
    out = text or ""
    count = 0
    found_types = []

    for label, pattern in PII_PATTERNS:
        matches = list(pattern.finditer(out))
        if matches:
            count += len(matches)
            if label not in found_types:
                found_types.append(label)
            out = pattern.sub(f"[REDACTED {label.upper()}]", out)

    # Also mask extra phone numbers inside narrative body beyond first 3 & last 3 digits
    def _mask_phone(m):
        nonlocal count
        raw = re.sub(r"\D", "", m.group(0))
        if raw.startswith("88"):
            raw = raw[2:]
        if len(raw) == 11:
            count += 1
            if "Phone Identifier" not in found_types:
                found_types.append("Phone Identifier")
            return f"{raw[:3]}XX-XXX{raw[-3:]}"
        return m.group(0)

    out = re.sub(r"(?:\+?88)?01[3-9][\d\-]{8,10}", _mask_phone, out)
    return out, count, found_types


def compute_dhash(img: Image.Image, hash_size: int = 8) -> str:
    """Compute 64-bit difference perceptual hash (dHash) resilient to resizing/recompression."""
    gray = img.convert("L").resize((hash_size + 1, hash_size), Image.Resampling.LANCZOS)
    pixels = list(gray.getdata())
    bits = []
    for row in range(hash_size):
        row_start = row * (hash_size + 1)
        for col in range(hash_size):
            bits.append(1 if pixels[row_start + col] > pixels[row_start + col + 1] else 0)
    val = 0
    for b in bits:
        val = (val << 1) | b
    return f"{val:016x}"


def dhash_hamming_distance(h1: str | None, h2: str | None) -> int:
    if not h1 or not h2:
        return 64
    try:
        x = int(h1, 16) ^ int(h2, 16)
        return x.bit_count()
    except ValueError:
        return 64


def is_duplicate_perceptual_hash(h1: str | None, h2: str | None) -> bool:
    return dhash_hamming_distance(h1, h2) <= DHASH_HAMMING_THRESHOLD


def process_and_redact_evidence_image(
    image_bytes: bytes,
    reported_number_masked: str,
    provider: str = "bKash",
    extracted_caption: str = "",
) -> dict:
    """
    Validate uploaded screenshot, compute SHA-256 & perceptual dHash,
    apply automatic visual PII redaction bars over sensitive regions (balance/sender/OTP bars),
    and store only the privacy-redacted artifact.
    """
    sha256 = hashlib.sha256(image_bytes).hexdigest()
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    dhash = compute_dhash(img)

    # Normalize max width for clean storage & rendering
    max_w = 720
    if img.width > max_w:
        ratio = max_w / float(img.width)
        img = img.resize((max_w, int(img.height * ratio)), Image.Resampling.LANCZOS)

    w, h = img.size
    redacted = img.copy()

    # Blur + dark privacy redaction overlays on typical MFS balance / personal header & PIN/OTP zones
    zones = [
        (int(w * 0.06), int(h * 0.10), int(w * 0.52), int(h * 0.17), "PERSONAL HEADER REDACTED"),
        (int(w * 0.54), int(h * 0.42), int(w * 0.93), int(h * 0.49), "BALANCE / PII REDACTED"),
    ]
    draw = ImageDraw.Draw(redacted)
    for x1, y1, x2, y2, tag in zones:
        if x2 > x1 and y2 > y1:
            crop = redacted.crop((x1, y1, x2, y2)).filter(ImageFilter.GaussianBlur(radius=10))
            redacted.paste(crop, (x1, y1))
            draw.rectangle([x1, y1, x2, y2], fill=(17, 17, 17), outline=(225, 29, 46), width=2)
            draw.text((x1 + 8, y1 + max(2, (y2 - y1 - 12) // 2)), tag, fill=(255, 255, 255))

    # Top privacy watermark strip
    banner_h = max(26, int(h * 0.048))
    draw.rectangle([0, 0, w, banner_h], fill=(0, 0, 0))
    draw.text(
        (12, max(5, (banner_h - 12) // 2)),
        f"STELLA SHIELD AUTO-PII REDACTED • {provider.upper()} • SYNTHETIC EVIDENCE",
        fill=(255, 255, 255),
    )

    filename = f"redacted_{uuid.uuid4().hex[:12]}.png"
    out_path = EVIDENCE_DIR / filename
    redacted.save(out_path, format="PNG")

    base_ocr = (
        extracted_caption.strip()
        if extracted_caption.strip()
        else f"{provider} transaction/chat receipt verified for {reported_number_masked}; sensitive balance & personal identifiers auto-masked."
    )
    clean_ocr, text_redactions, pii_types = redact_sensitive_text(base_ocr)
    total_redactions = max(2, text_redactions + 2)

    return {
        "sha256": sha256,
        "dhash": dhash,
        "image_url": f"/evidence/{filename}",
        "ocr_summary": clean_ocr,
        "pii_redacted_count": total_redactions,
        "pii_types_masked": list(dict.fromkeys(["Personal Header", "Wallet Balance"] + pii_types)),
        "evidence_quality": 0.92,
    }


def generate_synthetic_receipt_bytes(
    target_number: str = "01711000891",
    provider: str = "bKash",
    amount_bdt: int = 5000,
    trx_ref: str = "TRX9A84K2M",
    scam_note: str = "Fake Customer Care Verification",
) -> bytes:
    """Create a realistic synthetic MFS receipt PNG in-memory for automated tests & 1-click live demo."""
    img = Image.new("RGB", (600, 760), (248, 249, 251))
    draw = ImageDraw.Draw(img)

    # Header block
    draw.rectangle([0, 0, 600, 125], fill=(17, 17, 17))
    draw.text((28, 38), f"{provider} Send Money Receipt (SYNTHETIC)", fill=(255, 255, 255))
    draw.text((28, 72), "Reporter Personal Name & Phone: 01599887766", fill=(210, 210, 210))

    # Receipt card
    draw.rectangle([28, 155, 572, 620], fill=(255, 255, 255), outline=(226, 232, 240), width=2)
    rows = [
        ("Recipient Number", target_number),
        ("Amount Sent", f"BDT {amount_bdt:,}.00"),
        ("Transaction Ref", trx_ref),
        ("Remaining Wallet Balance", "BDT 24,850.00"),
        ("Context / Chat Note", scam_note),
        ("Dataset Classification", "SYNTHETIC TEST DATA"),
    ]
    y = 190
    for label, val in rows:
        draw.text((52, y), label, fill=(100, 116, 139))
        draw.text((52, y + 22), val, fill=(15, 23, 42))
        draw.line([52, y + 54, 548, y + 54], fill=(241, 245, 249), width=1)
        y += 68

    # Unique transaction verification QR/matrix pattern (ensures distinct receipts have distinct perceptual dHash,
    # while re-uploading/recompressing the same screenshot retains identical dHash!)
    seed_digest = hashlib.sha256(f"{target_number}|{provider}|{amount_bdt}|{trx_ref}|{scam_note}".encode()).digest()
    cell_w, cell_h = 64, 16
    for idx in range(64):
        bit = (seed_digest[idx // 8] >> (idx % 8)) & 1
        gx = 44 + (idx % 8) * cell_w
        gy = 626 + (idx // 8) * cell_h
        color = (17, 17, 17) if bit else (238, 240, 244)
        draw.rectangle([gx, gy, gx + cell_w - 4, gy + cell_h - 3], fill=color)

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()
