#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${1:-.env}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "ERROR: fichier $ENV_FILE introuvable"
  exit 1
fi

required_keys=(
  VITE_API_BASE_URL
  VITE_SITE_URL
)

fail=0

for key in "${required_keys[@]}"; do
  if ! grep -Eq "^${key}=" "$ENV_FILE"; then
    echo "MISSING_KEY: $key"
    fail=1
    continue
  fi
  value="$(grep -E "^${key}=" "$ENV_FILE" | tail -n1 | cut -d= -f2-)"
  value="${value%\"}"
  value="${value#\"}"
  if [[ -z "$value" ]]; then
    echo "MISSING_VALUE: $key"
    fail=1
  fi
done

api_url="$(grep -E '^VITE_API_BASE_URL=' "$ENV_FILE" | tail -n1 | cut -d= -f2- || true)"
api_url="${api_url%\"}"
api_url="${api_url#\"}"
if [[ "$api_url" != https://* ]]; then
  echo "INVALID: VITE_API_BASE_URL doit être en https (actuel: $api_url)"
  fail=1
fi
if [[ "$api_url" == *"onrender.com"* ]]; then
  echo "INVALID: VITE_API_BASE_URL doit utiliser votre domaine API final (pas onrender.com)"
  fail=1
fi

site_url="$(grep -E '^VITE_SITE_URL=' "$ENV_FILE" | tail -n1 | cut -d= -f2- || true)"
site_url="${site_url%\"}"
site_url="${site_url#\"}"
if [[ "$site_url" != https://* ]]; then
  echo "INVALID: VITE_SITE_URL doit être en https (actuel: $site_url)"
  fail=1
fi
if [[ "$site_url" == *"localhost"* ]]; then
  echo "INVALID: VITE_SITE_URL ne peut pas être localhost en production"
  fail=1
fi

if [[ "$fail" -ne 0 ]]; then
  echo "FAIL: validation env production frontend KO"
  exit 1
fi

echo "OK: validation env production frontend réussie"
