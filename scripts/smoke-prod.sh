#!/usr/bin/env bash
set -euo pipefail

API_BASE_URL="${API_BASE_URL:-https://api.ikigaimarketsn.com}"
SITE_URL="${SITE_URL:-https://ikigaimarketsn.com}"

ok() { printf "\033[0;32m%s\033[0m\n" "$1"; }
warn() { printf "\033[1;33m%s\033[0m\n" "$1"; }
err() { printf "\033[0;31m%s\033[0m\n" "$1"; }

check_http_2xx() {
  local url="$1"
  local label="$2"
  local code
  code=$(curl -sS -o /tmp/ikigai_smoke_body.txt -w "%{http_code}" "$url" || true)
  if [[ "$code" =~ ^2[0-9][0-9]$ ]]; then
    ok "✅ $label -> HTTP $code"
  else
    err "❌ $label -> HTTP $code ($url)"
    [[ -s /tmp/ikigai_smoke_body.txt ]] && cat /tmp/ikigai_smoke_body.txt && echo
    return 1
  fi
}

check_non_empty_campaigns() {
  local url="${API_BASE_URL}/api/v1/campaigns/public/home?limit=6"
  local body
  body="$(curl -sS "$url" || true)"
  if echo "$body" | grep -Eq '"campaigns":[[:space:]]*\[[^]]'; then
    ok "✅ Campagnes marketing publiques non vides"
  else
    warn "⚠️ Campagnes marketing vides: $url"
    echo "$body"
  fi
}

check_non_empty_promos() {
  local url="${API_BASE_URL}/api/v1/promo-codes/public/active?limit=6"
  local body
  body="$(curl -sS "$url" || true)"
  if echo "$body" | grep -Eq '"promoCodes":[[:space:]]*\[[^]]'; then
    ok "✅ Codes promo publics non vides"
  else
    warn "⚠️ Codes promo publics vides: $url"
    echo "$body"
  fi
}

echo "== IKIGAI Production Smoke Test =="
echo "API_BASE_URL=$API_BASE_URL"
echo "SITE_URL=$SITE_URL"

check_http_2xx "${API_BASE_URL}/health" "Backend health"
check_http_2xx "${API_BASE_URL}/api/v1/campaigns/public/home?limit=1" "Marketing endpoint"
check_http_2xx "${SITE_URL}" "Frontend homepage"
check_non_empty_campaigns
check_non_empty_promos

ok "🎉 Smoke test terminé"
