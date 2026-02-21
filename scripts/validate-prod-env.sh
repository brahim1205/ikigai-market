#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${1:-.env}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "ERROR: fichier $ENV_FILE introuvable"
  exit 1
fi

required_keys=(
  NODE_ENV
  PORT
  DATABASE_URL
  JWT_ACCESS_SECRET
  JWT_REFRESH_SECRET
  ENCRYPTION_KEY
  FRONTEND_URL
  CORS_ORIGINS
  TRUST_PROXY
)

strict_prod_keys=(
  CLOUDINARY_CLOUD_NAME
  CLOUDINARY_API_KEY
  CLOUDINARY_API_SECRET
  PAYTECH_API_KEY
  PAYTECH_SECRET_KEY
  PAYTECH_WEBHOOK_SECRET
)

placeholder_patterns=(
  "your_"
  "change-me"
  "changeme"
  "default"
  "test"
)

get_value() {
  local key="$1"
  local raw
  raw="$(grep -E "^${key}=" "$ENV_FILE" | tail -n1 | cut -d= -f2- || true)"
  raw="${raw%\"}"
  raw="${raw#\"}"
  echo "$raw"
}

fail=0

for key in "${required_keys[@]}"; do
  if ! grep -Eq "^${key}=" "$ENV_FILE"; then
    echo "MISSING_KEY: $key"
    fail=1
    continue
  fi

  value="$(get_value "$key")"
  if [[ -z "$value" ]]; then
    echo "MISSING_VALUE: $key"
    fail=1
  fi
done

for key in "${strict_prod_keys[@]}"; do
  if ! grep -Eq "^${key}=" "$ENV_FILE"; then
    echo "MISSING_KEY: $key"
    fail=1
    continue
  fi

  value="$(get_value "$key")"
  if [[ -z "$value" ]]; then
    echo "MISSING_VALUE: $key"
    fail=1
  fi
done

node_env="$(get_value NODE_ENV || true)"
if [[ "$node_env" != "production" ]]; then
  echo "INVALID: NODE_ENV doit être 'production' (actuel: $node_env)"
  fail=1
fi

frontend_url="$(get_value FRONTEND_URL || true)"
if [[ "$frontend_url" != https://* ]]; then
  echo "INVALID: FRONTEND_URL doit être en https (actuel: $frontend_url)"
  fail=1
fi

for key in JWT_ACCESS_SECRET JWT_REFRESH_SECRET ENCRYPTION_KEY "${strict_prod_keys[@]}"; do
  value="$(get_value "$key" || true)"
  for p in "${placeholder_patterns[@]}"; do
    if [[ "${value,,}" == *"$p"* ]]; then
      echo "WEAK_OR_PLACEHOLDER: $key contient '$p'"
      fail=1
    fi
  done
done

if [[ "$fail" -ne 0 ]]; then
  echo "FAIL: validation env production KO"
  exit 1
fi

echo "OK: validation env production backend réussie"
