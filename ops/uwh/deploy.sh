#!/usr/bin/env bash
# Deploy the latest main on uwh: pull, install, migrate, build, restart, smoke-check.
# Usage (from the Mac): ssh uwh '~/code/lesson-notes/ops/uwh/deploy.sh'
set -euo pipefail

APP_DIR="$HOME/code/lesson-notes"
ENV_FILE="$HOME/.config/lesson-notes/app.env"
PORT=64431

cd "$APP_DIR"
git pull --ff-only
npm ci --no-audit --no-fund
set -a; . "$ENV_FILE"; set +a
npx drizzle-kit migrate
npx next build
systemctl --user restart lesson-notes.service

for _ in $(seq 1 30); do
  curl -fsS -o /dev/null "http://127.0.0.1:$PORT/teacher/login" && break
  sleep 1
done
status=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/u/not-a-real-token")
[ "$status" = "404" ] || { echo "Smoke check failed: unknown link returned $status"; exit 1; }
echo "Deployed $(git rev-parse --short HEAD) on :$PORT"
# Search engines hearing about fresh pages is a bonus: a failure here must not fail the deploy.
node scripts/indexnow.mjs || echo "IndexNow failed; the deploy itself is fine"
