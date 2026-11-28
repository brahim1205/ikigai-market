#!/usr/bin/env bash
set -euo pipefail

ENV_FILE="${1:-.env}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "ERROR: fichier $ENV_FILE introuvable"
  exit 1
fi

gen_hex() {
  local bytes="$1"
  openssl rand -hex "$bytes"
}

replace_env() {
  local key="$1"
  local value="$2"

  if grep -qE "^${key}=" "$ENV_FILE"; then
    sed -i "s|^${key}=.*|${key}=\"${value}\"|g" "$ENV_FILE"
  else
    echo "${key}=\"${value}\"" >> "$ENV_FILE"
  fi
}

echo "Rotating secrets in $ENV_FILE ..."

# 512-bit (128 hex chars) for JWT secrets
replace_env "JWT_ACCESS_SECRET" "$(gen_hex 64)"
replace_env "JWT_REFRESH_SECRET" "$(gen_hex 64)"

# Encryption key/salt
replace_env "ENCRYPTION_KEY" "$(gen_hex 32)"
replace_env "ENCRYPTION_SALT" "$(gen_hex 16)"

# CSRF secret
replace_env "CSRF_SECRET" "$(gen_hex 32)"

# Seed admin password (random strong password)
replace_env "ADMIN_SEED_PASSWORD" "$(gen_hex 24)"

echo "✅ Rotation terminée pour JWT/ENCRYPTION/CSRF/ADMIN_SEED_PASSWORD"
echo "⚠️ Pense à redémarrer le backend avec --update-env"
