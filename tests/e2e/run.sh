#!/usr/bin/env bash
# End-to-end tests: fresh tasca_e2e database + separate API on :8001 + Cypress.
#
#   npm run test:e2e:full                # headless
#   npm run test:e2e:full -- --headed    # watch it run (extra args go to Cypress)
#   npm run test:e2e:full -- --mode development   # dev build (Vue warnings)
#   E2E_KEEP_DB=1 npm run test:e2e:full  # reuse the existing tasca_e2e (skip reset)
#
# Requires the tasca.lumen docker-compose stack (db + php) to be running.
# Your dev database (tasca) is never touched.
set -euo pipefail

VUE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
LUMEN_DIR="${TASCA_LUMEN_DIR:-$VUE_DIR/../tasca.lumen}"
E2E_DB=tasca_e2e
E2E_PORT="${E2E_API_PORT:-8001}"
API_CONTAINER=tasca-e2e-api
WEB_PORT="${E2E_WEB_PORT:-8080}"
SERVE_LOG="$(mktemp)"
SERVE_PID=

# (filters docker compose's noisy "version is obsolete" warning, keeps exit codes)
compose() { docker compose -f "$LUMEN_DIR/docker-compose.yml" "$@" 2> >(grep -v 'is obsolete' >&2); }

cleanup() {
  docker rm -f "$API_CONTAINER" >/dev/null 2>&1 || true
  if [ -n "$SERVE_PID" ]; then
    kill -- "-$SERVE_PID" 2>/dev/null || true
  fi
  rm -f "$SERVE_LOG"
}
trap cleanup EXIT

if [ -z "${E2E_KEEP_DB:-}" ]; then
  echo "==> Recreating $E2E_DB database"
  compose exec -T db psql -U tasca -d postgres -q \
    -c "DROP DATABASE IF EXISTS $E2E_DB" -c "CREATE DATABASE $E2E_DB OWNER tasca"

  echo "==> Migrating $E2E_DB"
  compose exec -T -e DB_DATABASE=$E2E_DB php php artisan migrate --force | tail -1

  echo "==> Seeding $E2E_DB"
  # database/seeders/E2eSeeder.php in tasca.lumen
  compose exec -T -e DB_DATABASE=$E2E_DB php php artisan db:seed --class=E2eSeeder --force
fi

echo "==> Starting e2e API on :$E2E_PORT"
cleanup
compose run -d --rm --no-deps --name "$API_CONTAINER" -p "127.0.0.1:$E2E_PORT:8001" \
  -e DB_DATABASE=$E2E_DB php php -S 0.0.0.0:8001 -t public public/index.php >/dev/null
for _ in $(seq 1 30); do
  curl -sf "http://localhost:$E2E_PORT/settings" >/dev/null && break
  sleep 1
done
curl -sf "http://localhost:$E2E_PORT/settings" >/dev/null || { echo "e2e API did not start"; docker logs "$API_CONTAINER"; exit 1; }

# The app: a production build served by `vite preview`, or with --mode development
# the Vite dev server (Vue warnings, el.__vueParentComponent).
MODE=production
CY_ARGS=()
while [ $# -gt 0 ]; do
  case "$1" in
    --mode) MODE="$2"; shift 2 ;;
    --mode=*) MODE="${1#--mode=}"; shift ;;
    --headless) shift ;;  # cypress run is headless by default
    *) CY_ARGS+=("$1"); shift ;;
  esac
done

cd "$VUE_DIR"
# The dev server would quietly take the next free port; don't test someone else's.
if curl -s -o /dev/null "http://localhost:$WEB_PORT/"; then
  echo "Port $WEB_PORT is in use (another e2e run?); set E2E_WEB_PORT to use another."; exit 1
fi
export TASCA_API_URL="http://localhost:$E2E_PORT/"
if [ "$MODE" = development ]; then
  SERVE=(npx vite --mode development --port "$WEB_PORT")
else
  echo "==> Building the app ($MODE)"
  npx vite build --mode "$MODE" --logLevel warn
  SERVE=(npx vite preview --mode "$MODE" --port "$WEB_PORT")
fi
echo "==> Starting the app on :$WEB_PORT ($MODE)"
# Its own process group (setsid), so cleanup can stop npx and the server under it.
setsid "${SERVE[@]}" > "$SERVE_LOG" 2>&1 &
SERVE_PID=$!
for _ in $(seq 1 300); do
  curl -sf "http://localhost:$WEB_PORT/" >/dev/null && break
  kill -0 "$SERVE_PID" 2>/dev/null || { cat "$SERVE_LOG"; echo "dev server exited"; exit 1; }
  sleep 1
done
curl -sf "http://localhost:$WEB_PORT/" >/dev/null || { cat "$SERVE_LOG"; echo "dev server did not start"; exit 1; }

echo "==> Running Cypress"
# VS Code terminals set this, which makes Cypress's Electron run as plain Node.
unset ELECTRON_RUN_AS_NODE
# Extra args (e.g. --headed, --spec ...) are passed to `cypress run`.
npx cypress run --config "baseUrl=http://localhost:$WEB_PORT/" ${CY_ARGS[@]+"${CY_ARGS[@]}"}
