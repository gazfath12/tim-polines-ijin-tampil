#!/usr/bin/env bash
# Login MAGMA OPEN API v2 dan simpan Bearer token ke apps/api/.env (atau Redis) tanpa mencetak secret.
# Batas MAGMA: maks 1 login sukses/jam, 10 gagal/jam per app_id.
set -euo pipefail
command -v jq >/dev/null || { echo "jq belum terpasang"; exit 1; }

read -rsp "MAGMA App ID: " APP_ID; echo
read -rsp "MAGMA Secret Key: " SECRET_KEY; echo

tmp=$(mktemp); trap 'rm -f "$tmp"' EXIT
code=$(curl -sS -o "$tmp" -w '%{http_code}' -X POST -G \
  --data-urlencode "app_id=${APP_ID}" --data-urlencode "secret_key=${SECRET_KEY}" \
  "https://vsi.esdm.go.id/data/api/login/stakeholder")
unset APP_ID SECRET_KEY

if [ "$code" != "200" ]; then
  echo "Login gagal (HTTP $code). Jangan ulangi berkali-kali: batas 10 gagal/jam."
  jq -r '.message // empty' "$tmp" 2>/dev/null || true
  exit 1
fi

TOKEN=$(jq -r '.token' "$tmp")
ENV_FILE="apps/api/.env"

if [ -f "$ENV_FILE" ]; then
  if grep -q '^MAGMA_TOKEN=' "$ENV_FILE"; then
    sed -i.bak "s|^MAGMA_TOKEN=.*|MAGMA_TOKEN=${TOKEN}|" "$ENV_FILE" && rm -f "${ENV_FILE}.bak"
  else
    printf '\nMAGMA_TOKEN=%s\n' "$TOKEN" >> "$ENV_FILE"
  fi
  echo "MAGMA_TOKEN diperbarui di ${ENV_FILE} (tidak dicetak ke layar)."
else
  echo "apps/api/.env belum ada. Jalankan dari root repo setelah membuat apps/api/.env dari .env.example."
fi
unset TOKEN

echo "days_remaining: $(jq -r '.days_remaining' "$tmp") · expired_at: $(jq -r '.expired_at' "$tmp")"
