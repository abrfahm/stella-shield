from pathlib import Path
import os

BASE_DIR = Path(__file__).resolve().parent.parent
if os.environ.get("VERCEL"):
    DATA_DIR = Path("/tmp/stella_data")
else:
    DATA_DIR = BASE_DIR / "data"

EVIDENCE_DIR = DATA_DIR / "evidence"
DB_PATH = Path(os.environ.get("STELLA_DB_PATH", str(DATA_DIR / "stella_shield.db")))

DATA_DIR.mkdir(parents=True, exist_ok=True)
EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)

# Keyed HMAC secret for exact-match blind indexing (prevents rainbow-table reversal)
HMAC_SECRET_KEY = os.environ.get(
    "STELLA_HMAC_SECRET",
    "stella-shield-v2-wortec2027-blind-index-hmac-key-bd-synthetic",
)
TOKEN_SECRET_KEY = os.environ.get(
    "STELLA_TOKEN_SECRET",
    "stella-shield-v2-session-signing-secret-2027",
)

# Recycled-SIM exponential time-decay half-life (BTRC dormant SIM recycling safeguard)
DECAY_HALF_LIFE_DAYS = 180.0

# Coordinated Brigading / Sybil burst detection parameters
BRIGADING_WINDOW_MINUTES = 60
BRIGADING_BURST_THRESHOLD = 3
DHASH_HAMMING_THRESHOLD = 4

SYNTHETIC_LABEL = "SYNTHETIC TEST DATA"
