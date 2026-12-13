#!/usr/bin/env bash
# One-off: fetch all Indonesian volcanoes (name + coordinates) from MAGMA and
# upsert them into the public.volcanoes table via Supabase PostgREST.
#
# This is operational tooling, NOT runtime. It is the documented exception to
# the "worker-only MAGMA egress" rule (see docs/DECISIONS.md ADR-012).
#
# Requirements: curl, jq.
#
# Usage:
#   export MAGMA_APP_ID=...            # or export MAGMA_TOKEN=...
#   export MAGMA_SECRET_KEY=...
#   export SUPABASE_URL=https://<ref>.supabase.co
#   export SUPABASE_SERVICE_ROLE_KEY=...
#   ./scripts/inject-volcanoes.sh --dry-run
#   ./scripts/inject-volcanoes.sh
#
# The MAGMA bearer token is cached (default ~/.cache/phandu/magma-token, 0600)
# and reused across runs, because login is limited to 1 success/hour. Override
# the cache path with MAGMA_TOKEN_FILE, or set MAGMA_TOKEN to skip login.
#
# Flags:
#   --dry-run                 Fetch + normalise, print a summary, do not write to DB.
#   --limit N                 Only process the first N volcanoes.
#   --chunk N                 Upsert batch size (default 100).
#   --write-dev-vars PATH     Update MAGMA_TOKEN in PATH (e.g. apps/worker/.dev.vars)
#                             without printing the token.
#
# Security: the bearer token is never echoed. Only its length and a SHA-256
# fingerprint are printed; the token itself is cached 0600 and optionally
# written to .dev.vars.
set -euo pipefail
umask 077

MAGMA_BASE="${MAGMA_API_BASE_URL:-https://vsi.esdm.go.id/data}"
DRY_RUN=0
LIMIT=0
CHUNK=100
DEV_VARS=""
TOKEN_CACHE="${MAGMA_TOKEN_FILE:-${XDG_CACHE_HOME:-$HOME/.cache}/phandu/magma-token}"

usage() {
	awk 'NR > 1 && /^set -euo pipefail/ { exit } NR > 1 { sub(/^# ?/, ""); print }' "$0"
}

while [[ $# -gt 0 ]]; do
	case "$1" in
	--dry-run)
		DRY_RUN=1
		shift
		;;
	--limit)
		LIMIT="${2:?--limit needs a number}"
		shift 2
		;;
	--chunk)
		CHUNK="${2:?--chunk needs a number}"
		shift 2
		;;
	--write-dev-vars)
		DEV_VARS="${2:?--write-dev-vars needs a path}"
		shift 2
		;;
	-h | --help)
		usage
		exit 0
		;;
	*)
		echo "Unknown argument: $1" >&2
		exit 2
		;;
	esac
done

command -v curl >/dev/null || {
	echo "curl is required" >&2
	exit 1
}
command -v jq >/dev/null || {
	echo "jq is required" >&2
	exit 1
}

token_fingerprint() {
	local value="$1"
	if command -v sha256sum >/dev/null 2>&1; then
		printf '%s' "$value" | sha256sum | cut -c1-12
	elif command -v shasum >/dev/null 2>&1; then
		printf '%s' "$value" | shasum -a 256 | cut -c1-12
	elif command -v openssl >/dev/null 2>&1; then
		printf '%s' "$value" | openssl dgst -sha256 | awk '{print $NF}' | cut -c1-12
	fi
}

describe_token() {
	local value="$1" fingerprint
	fingerprint=$(token_fingerprint "$value")
	if [[ -n "$fingerprint" ]]; then
		printf '%s chars, sha256:%s' "${#value}" "$fingerprint"
	else
		printf '%s chars' "${#value}"
	fi
}

write_dev_vars() {
	local file="$1" token_value="$2" tmp
	mkdir -p "$(dirname "$file")"
	touch "$file"
	chmod 600 "$file"
	if [[ -s "$file" ]] && [[ "$(tail -c 1 "$file" | wc -l)" -eq 0 ]]; then
		printf '\n' >>"$file"
	fi
	tmp=$(mktemp)
	if grep -q '^MAGMA_TOKEN=' "$file"; then
		while IFS= read -r line; do
			if [[ "$line" == MAGMA_TOKEN=* ]]; then
				printf 'MAGMA_TOKEN=%s\n' "$token_value"
			else
				printf '%s\n' "$line"
			fi
		done <"$file" >"$tmp"
		mv "$tmp" "$file"
	else
		printf '\nMAGMA_TOKEN=%s\n' "$token_value" >>"$file"
	fi
	chmod 600 "$file"
	echo "MAGMA_TOKEN written to ${file} (not printed)."
}

: "${SUPABASE_URL:?Set SUPABASE_URL (https://<ref>.supabase.co)}"
: "${SUPABASE_SERVICE_ROLE_KEY:?Set SUPABASE_SERVICE_ROLE_KEY (server-side only)}"

payload=""
login_tmp=""
login_headers=""
resp=""
cleanup() {
	rm -f "${payload:-}" "${login_tmp:-}" "${login_headers:-}" "${resp:-}"
}
trap cleanup EXIT

# ---------------------------------------------------------------------------
# 1. Bearer token: env override → cached token → one login (never loop)
# ---------------------------------------------------------------------------
token=""
if [[ -n "${MAGMA_TOKEN:-}" ]]; then
	token="$MAGMA_TOKEN"
elif [[ -s "$TOKEN_CACHE" ]]; then
	token=$(tr -d '[:space:]' <"$TOKEN_CACHE")
	echo "Using cached MAGMA token (${TOKEN_CACHE}; $(describe_token "$token"))."
else
	: "${MAGMA_APP_ID:?Set MAGMA_APP_ID (or MAGMA_TOKEN)}"
	: "${MAGMA_SECRET_KEY:?Set MAGMA_SECRET_KEY (or MAGMA_TOKEN)}"

	login_tmp=$(mktemp)
	login_headers=$(mktemp)
	login_code=$(curl -sS -D "$login_headers" -o "$login_tmp" \
		-w '%{http_code}' -X POST -G \
		--data-urlencode "app_id=${MAGMA_APP_ID}" \
		--data-urlencode "secret_key=${MAGMA_SECRET_KEY}" \
		"${MAGMA_BASE}/api/login/stakeholder" || true)

	if [[ "$login_code" != "200" ]]; then
		retry_after=$(awk 'BEGIN{IGNORECASE=1} /^retry-after:/{gsub("\r","",$2); print $2}' \
			"$login_headers" | tail -n1)
		if [[ "$retry_after" =~ ^[0-9]+$ ]]; then
			echo "MAGMA login rate limited (HTTP ${login_code}); retry after ${retry_after}s (~$(((retry_after + 59) / 60)) min). Not retrying." >&2
		elif [[ -n "$retry_after" ]]; then
			echo "MAGMA login rate limited (HTTP ${login_code}); retry after ${retry_after}. Not retrying." >&2
		else
			echo "MAGMA login failed (HTTP ${login_code}). Not retrying: max 10 failed logins/hour." >&2
		fi
		exit 1
	fi

	token=$(jq -r '.token // empty' "$login_tmp")
	rm -f "$login_tmp" "$login_headers"
	login_tmp=""
	login_headers=""
	if [[ -z "$token" ]]; then
		echo "MAGMA login response did not contain a token." >&2
		exit 1
	fi

	mkdir -p "$(dirname "$TOKEN_CACHE")"
	printf '%s' "$token" >"$TOKEN_CACHE"
	chmod 600 "$TOKEN_CACHE"
	echo "MAGMA login OK; token cached at ${TOKEN_CACHE} ($(describe_token "$token"))."
fi

# ---------------------------------------------------------------------------
# 2. Fetch /api/v2/volcano/list (one request)
# ---------------------------------------------------------------------------
payload=$(mktemp)
code=$(curl -sS -o "$payload" -w '%{http_code}' \
	-H "Authorization: Bearer ${token}" \
	"${MAGMA_BASE}/api/v2/volcano/list" || true)

case "$code" in
200) ;;
401 | 403)
	rm -f "$TOKEN_CACHE"
	echo "MAGMA auth error (HTTP ${code}); cached token removed. Wait for the" >&2
	echo "1-hour login window before re-running (do not retry in a loop)." >&2
	exit 1
	;;
429)
	echo "MAGMA rate limited (HTTP 429). Wait Retry-After before retrying." >&2
	exit 1
	;;
*)
	echo "MAGMA fetch failed (HTTP ${code})." >&2
	exit 1
	;;
esac

if [[ -n "$DEV_VARS" ]]; then
	write_dev_vars "$DEV_VARS" "$token"
fi
unset token

# ---------------------------------------------------------------------------
# 3. Normalise (plain array or { data: [] })
# ---------------------------------------------------------------------------
rows=$(jq -c '
  def num: if . == null then null else (try tonumber catch null) end;
  def int: if . == null then null else (try (tonumber | round) catch null) end;
  (if type == "array" then . else (.data // []) end)
  | map(select(.ga_code != null and .ga_lat_gapi != null and .ga_lon_gapi != null))
  | map({
      ga_code: .ga_code,
      name: (.ga_nama_gapi // ""),
      province_name: .ga_prov_gapi,
      regency_name: .ga_kab_gapi,
      district_name: .ga_koter_gapi,
      elevation_m: (.ga_elev_gapi | int),
      latitude: (.ga_lat_gapi | num),
      longitude: (.ga_lon_gapi | num),
      current_level: (.ga_status | int),
      has_vona: (.has_vona // false),
      level_since: (.since.date // null)
    })
' "$payload")

if [[ "$LIMIT" -gt 0 ]]; then
	rows=$(jq -c --argjson n "$LIMIT" '.[0:$n]' <<<"$rows")
fi

count=$(jq 'length' <<<"$rows")
echo "Fetched ${count} volcanoes with coordinates."

if [[ "$count" -eq 0 ]]; then
	echo "Nothing to insert." >&2
	exit 0
fi

if [[ "$DRY_RUN" -eq 1 ]]; then
	echo "DRY RUN — first 3 normalised rows:"
	jq '.[0:3]' <<<"$rows"
	exit 0
fi

# ---------------------------------------------------------------------------
# 4. Upsert via PostgREST (idempotent on ga_code)
# ---------------------------------------------------------------------------
: "${SUPABASE_SERVICE_ROLE_KEY:?missing service role key}"
endpoint="${SUPABASE_URL%/}/rest/v1/volcanoes?on_conflict=ga_code"
total=0
resp=$(mktemp)

while IFS= read -r chunk; do
	code=$(curl -sS -o "$resp" -w '%{http_code}' -X POST "$endpoint" \
		-H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
		-H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
		-H "Content-Type: application/json" \
		-H "Prefer: resolution=merge-duplicates,return=minimal" \
		--data-binary "$chunk" || true)

	case "$code" in
	200 | 201 | 204) ;;
	404)
		echo "Supabase returned 404. Ensure migration 0002 was pushed and the" >&2
		echo "PostgREST schema cache was reloaded (NOTIFY pgrst, 'reload schema')." >&2
		cat "$resp" >&2
		exit 1
		;;
	*)
		echo "Supabase upsert failed (HTTP ${code})." >&2
		cat "$resp" >&2
		exit 1
		;;
	esac

	n=$(jq 'length' <<<"$chunk")
	total=$((total + n))
	echo "  upserted ${total}/${count}"
done < <(jq -c --argjson n "$CHUNK" 'range(0; length; $n) as $i | .[$i:$i+$n]' <<<"$rows")

echo "Done. Upserted ${total} volcanoes into public.volcanoes."
