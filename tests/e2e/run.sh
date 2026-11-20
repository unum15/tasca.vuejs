#!/usr/bin/env bash
# End-to-end tests: fresh tasca_e2e database + separate API on :8001 + Cypress.
#
#   npm run test:e2e:full                # headless
#   npm run test:e2e:full -- --headed    # watch it run (extra args go to Cypress)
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

# (filters docker compose's noisy "version is obsolete" warning, keeps exit codes)
compose() { docker compose -f "$LUMEN_DIR/docker-compose.yml" "$@" 2> >(grep -v 'is obsolete' >&2); }

cleanup() { docker rm -f "$API_CONTAINER" >/dev/null 2>&1 || true; }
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

echo "==> Running Cypress"
cd "$VUE_DIR"
# VS Code terminals set this, which makes Cypress's Electron run as plain Node.
unset ELECTRON_RUN_AS_NODE
# --headless = `cypress run`; extra args (e.g. --headed, --spec ...) are passed through
TASCA_API_URL="http://localhost:$E2E_PORT/" npx vue-cli-service test:e2e --headless "$@"
