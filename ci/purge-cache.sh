#!/usr/bin/env bash
set -euo pipefail

zone_id=${1:?Thiếu zone ID Cloudflare.}
: "${CF_PURGE_TOKEN:?Thiếu biến CF_PURGE_TOKEN.}"

umask 077
header_file=$(mktemp)
trap 'rm -f "$header_file"' EXIT
printf 'Authorization: Bearer %s\n' "$CF_PURGE_TOKEN" > "$header_file"

if ! curl -q -sS --fail-with-body --max-time 30 \
  -H @"$header_file" -H 'Content-Type: application/json' \
  -d '{"purge_everything":true}' \
  "https://api.cloudflare.com/client/v4/zones/$zone_id/purge_cache" \
  | jq -e '.success == true' >/dev/null; then
  printf '%s\n' 'Không xoá được cache Cloudflare.' >&2
  exit 1
fi
