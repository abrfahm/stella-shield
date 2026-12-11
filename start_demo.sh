#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Starting STELLA SHIELD v2 Backend (FastAPI on http://127.0.0.1:8000)..."
(
  cd "$ROOT_DIR/backend"
  ./.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000
) &
BACKEND_PID=$!

echo "Starting STELLA SHIELD v2 Frontend (Vite React on http://127.0.0.1:5173)..."
(
  cd "$ROOT_DIR/frontend"
  npm run dev -- --host 0.0.0.0 --port 5173
) &
FRONTEND_PID=$!

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true" EXIT
wait
