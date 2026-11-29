#!/usr/bin/env bash
# Times the T3 example from a clean checkout to a working Captain chat, the way a person would set it up:
# install, add the Captain from the shadcn registry, start the dev server, send a brief, approve in the sidebar.
#   CAPTAIN_REGISTRY_URL  where `shadcn add` installs from (default https://captain-sidebar.vercel.app)
#   MODE          dev (default, `npm run dev`) or prod (`next build` then `next start`)
# The browser check (scripts/t3-check.mjs) needs the repo's own dev dependencies; that setup is not timed.
set -euo pipefail
REG=${CAPTAIN_REGISTRY_URL:-https://captain-sidebar.vercel.app}
MODE=${MODE:-dev}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
APP="$ROOT/examples/t3"
OUT="$APP/timing.txt"
LOG=$(mktemp -d)
t0=$(date +%s)
lap() { printf '%4ss  %s\n' "$(( $(date +%s) - t0 ))" "$1" | tee -a "$OUT"; }
: > "$OUT"
echo "Clean checkout to a working Captain chat ($MODE, registry $REG)" | tee -a "$OUT"

cd "$APP"
rm -rf ./node_modules ./.next ./src/components/captain
npm ci --no-audit --no-fund --loglevel=error > "$LOG/install.log" 2>&1 || { cat "$LOG/install.log"; exit 1; }
lap "npm ci"
npx --yes shadcn@latest add "$REG/r/captain-ai-sdk.json" --yes --overwrite > "$LOG/shadcn.log" 2>&1 || { cat "$LOG/shadcn.log"; exit 1; }
test -f src/components/captain/captain-sidebar.js
lap "npx shadcn add (7 files in src/components/captain)"
npx tsc --noEmit
lap "typecheck (checkJs on)"
if [ "$MODE" = prod ]; then
  npm run build > "$LOG/build.log" 2>&1 || { tail -40 "$LOG/build.log"; exit 1; }
  lap "next build"
  (npx next start -p 3000 > "$LOG/server.log" 2>&1 &)
else
  (npx next dev -p 3000 > "$LOG/server.log" 2>&1 &)
fi
for _ in $(seq 1 120); do curl -s -o /dev/null http://localhost:3000/api/chat -X OPTIONS && break; sleep 1; done
lap "server listening"
node "$ROOT/scripts/t3-check.mjs" http://localhost:3000 "$APP/t3.png" | sed 's/^/        check /' | tee -a "$OUT"
lap "working chat: brief, swarm, approval in the sidebar, shipped"
