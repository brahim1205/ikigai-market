#!/usr/bin/env bash
set -euo pipefail

API_BASE_URL="${API_BASE_URL:-http://127.0.0.1:3000}"
FRONTEND_URL="${FRONTEND_URL:-http://127.0.0.1:3000}"

ok() { printf "\033[0;32m%s\033[0m\n" "$1"; }
warn() { printf "\033[1;33m%s\033[0m\n" "$1"; }
err() { printf "\033[0;31m%s\033[0m\n" "$1"; }

check_http() {
  local url="$1"
  local label="$2"
  local code
  code=$(curl -sS -o /tmp/ikigai_health_body.txt -w "%{http_code}" "$url" || true)
  if [[ "$code" =~ ^2[0-9][0-9]$ ]]; then
    ok "✅ $label ($url) -> HTTP $code"
  else
    err "❌ $label ($url) -> HTTP $code"
    if [[ -s /tmp/ikigai_health_body.txt ]]; then
      warn "Response:"
      cat /tmp/ikigai_health_body.txt
      echo
    fi
    return 1
  fi
}

main() {
  echo "Running IKIGAI post-deploy healthcheck"
  echo "API_BASE_URL=$API_BASE_URL"
  echo "FRONTEND_URL=$FRONTEND_URL"

  check_http "$API_BASE_URL/health" "Backend health"
  check_http "$API_BASE_URL/api/v1/campaigns/public/home?limit=1" "Public marketing endpoint"
  check_http "$FRONTEND_URL" "Frontend homepage"

  ok "🎉 Healthcheck completed successfully"
}

main "$@"
