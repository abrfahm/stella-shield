import base64
import hashlib
import hmac
import json
import re
import time
from urllib.parse import urlparse

from .config import HMAC_SECRET_KEY, TOKEN_SECRET_KEY


def normalize_identifier(raw: str, hint_type: str | None = None) -> tuple[str, str]:
    """
    Normalize phone/MFS numbers, bank accounts, or URLs into canonical form
    and return (canonical_value, detected_entity_type).
    """
    cleaned = (raw or "").strip()
    if not cleaned:
        raise ValueError("Identifier cannot be empty")

    # Detect URL or domain
    is_url = (
        hint_type == "URL"
        or "://" in cleaned
        or re.search(r"[a-zA-Z0-9-]+\.(xyz|com|net|org|bd|top|click|info|io|online|site|tk|my)\b", cleaned, re.I)
    )
    if is_url:
        candidate = cleaned if "://" in cleaned else f"http://{cleaned}"
        parsed = urlparse(candidate)
        host = (parsed.netloc or parsed.path.split("/")[0]).lower().strip()
        host = host.split(":")[0]
        if host.startswith("www."):
            host = host[4:]
        return host, "URL"

    # Strip spaces, hyphens, parentheses
    digits_plus = re.sub(r"[\s\-\(\)\.]", "", cleaned)

    # Normalize Bangladesh mobile / MFS numbers (+8801XXXXXXXXX or 8801XXXXXXXXX -> 01XXXXXXXXX)
    if digits_plus.startswith("+8801") and len(digits_plus) == 14:
        digits_plus = digits_plus[3:]
    elif digits_plus.startswith("8801") and len(digits_plus) == 13:
        digits_plus = digits_plus[2:]

    if re.fullmatch(r"01[3-9]\d{8}", digits_plus):
        return digits_plus, "PHONE_MFS"

    if hint_type == "BANK" or (digits_plus.isdigit() and len(digits_plus) >= 9):
        return digits_plus, "BANK" if hint_type == "BANK" or len(digits_plus) >= 12 else "PHONE_MFS"

    return digits_plus.lower(), hint_type or "PHONE_MFS"


def compute_blind_index(canonical: str) -> str:
    """Compute keyed HMAC-SHA256 blind index for exact-match lookup without storing raw PII."""
    return hmac.new(
        HMAC_SECRET_KEY.encode("utf-8"),
        canonical.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def mask_identifier(canonical: str, entity_type: str) -> str:
    """Create privacy-preserving masked display string (e.g., 017XX-XXX891)."""
    if entity_type == "URL":
        return canonical
    if re.fullmatch(r"01[3-9]\d{8}", canonical):
        return f"{canonical[:3]}XX-XXX{canonical[-3:]}"
    if len(canonical) >= 8:
        return f"{canonical[:3]}XX-XXX{canonical[-3:]}"
    return f"ID-XX{canonical[-2:]}"


def hash_password(password: str, salt: str = "stella-v2-salt") -> str:
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 100_000)
    return dk.hex()


def create_token(user_id: int, role: str, name: str, expires_in: int = 86400 * 7) -> str:
    payload = {
        "uid": user_id,
        "role": role,
        "name": name,
        "exp": int(time.time()) + expires_in,
    }
    raw = base64.urlsafe_b64encode(json.dumps(payload).encode("utf-8")).decode("utf-8")
    sig = hmac.new(TOKEN_SECRET_KEY.encode("utf-8"), raw.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{raw}.{sig}"


def verify_token(token: str) -> dict | None:
    if not token or "." not in token:
        return None
    raw, sig = token.rsplit(".", 1)
    expected = hmac.new(TOKEN_SECRET_KEY.encode("utf-8"), raw.encode("utf-8"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        return None
    try:
        payload = json.loads(base64.urlsafe_b64decode(raw.encode("utf-8")).decode("utf-8"))
        if payload.get("exp", 0) < int(time.time()):
            return None
        return payload
    except Exception:
        return None
