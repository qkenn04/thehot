#!/usr/bin/env bash
# Tells search engines which pages of the site changed, after a deploy (docs/adr/0009-notify-search-engines-after-deploy.md):
#   Google    re-submits the sitemap through the Search Console API (sitemaps.submit); Google then reads the new
#             <lastmod> dates. Its per-URL Indexing API is only allowed for job postings and livestreams, so it is
#             never called.
#   IndexNow  posts the changed page URLs to api.indexnow.org, which passes them on to Bing, Yandex, Seznam, Naver
#             and the other IndexNow engines. The key is the public file public/<32 hex characters>.txt.
#
#   bash ci/notify-search.sh snapshot [site-url]  before the deploy: print the live sitemap's pages as JSON
#                                                 {"<page url>": "<lastmod>"} on stdout; prints nothing if that fails
#   bash ci/notify-search.sh notify [site-url]    after the deploy: compare with the snapshot, notify the changed pages
#   bash ci/notify-search.sh status [site-url]    read only: Google's index status of every sitemap page (URL Inspection
#                                                 API), for manual checks; needs GSC_KEY_FILE
#   bash ci/notify-search.sh report [site-url]    read only: sitemap indexing report; needs GSC_KEY_FILE
#   bash ci/notify-search.sh keywords [site-url]  read only: 28-day keyword report; needs GSC_KEY_FILE and Python 3.9+
#                                                 with optional SERPER_API_KEY and KEYWORD_STATE_DIR
#
# site-url defaults to https://thehot.vn. notify reads these environment variables:
#   SITEMAP_BEFORE    output of `snapshot` from before the deploy. Empty or not valid: every page counts as changed.
#   GSC_KEY_FILE      Google service-account key (JSON) that is a Full user of the Search Console property. Unset or
#                     empty: Google is skipped, with a warning.
#   GSC_SITE          Search Console property, default sc-domain:<host of site-url>.
#   EXPECTED_LASTMOD  the dates this build was made with, default src/generated/sitemap-lastmod.json (written by
#                     ci/sitemap-lastmod.sh). Nothing is sent until the live sitemap shows exactly these dates, that is
#                     until the new version is being served. Set it to "" to skip the check (local dry runs).
#   INDEXNOW_URL      IndexNow endpoint, default https://api.indexnow.org/indexnow (any IndexNow engine's endpoint works).
#   DRY_RUN=1         print what would be sent and send nothing. It still reads the live site and, with a key, asks
#                     Google for a token and reads the sitemap's status in Search Console, which changes nothing.
#
# Exit status of notify and status: 0 when everything worked or nothing changed, 1 when something failed or was
# skipped. The Jenkinsfile then marks only its stage UNSTABLE: notifying search engines never fails a deploy.
# snapshot always exits 0. Needs bash, curl, jq, awk and (for Google) openssl. Never prints the key or a token.
set -uo pipefail
# No `set -e`: each step checks its own result, so a failure at one engine never stops the other.

mode=${1:-}
site_url=$(printf '%s' "${2:-https://thehot.vn}" | sed 's#/*$##')
dry_run=false
case "${DRY_RUN:-}" in 1 | true | yes) dry_run=true ;; esac
status=0

log() { printf 'notify-search: %s\n' "$*" >&2; }
warn() {
  printf 'notify-search: WARNING: %s\n' "$*" >&2
  status=1
}
die() {
  if [ "$mode" = keywords ]; then
    printf 'Không lấy được số từ khoá: %s\n' "$*"
    exit 1
  fi
  if [ "$mode" = report ]; then
    printf 'Không kiểm tra được Google: %s\n' "$*"
  fi
  printf 'notify-search: %s\n' "$*" >&2
  exit 1
}

usage="usage: bash ci/notify-search.sh snapshot|notify|status|report|keywords [site-url]"
case "$mode" in snapshot | notify | status | report | keywords) ;; *) die "$usage" ;; esac
if [[ ! $site_url =~ ^https?://[^/]+$ ]]; then
  case "$mode" in report | keywords) die "địa chỉ website không hợp lệ" ;; esac
  die "site URL must be an origin like https://thehot.vn (got '$site_url')."
fi
host=${site_url#*://}
gsc_site=${GSC_SITE:-sc-domain:$host}
indexnow_url=${INDEXNOW_URL:-https://api.indexnow.org/indexnow}
sitemap_url="$site_url/sitemap.xml"
if [ "$mode" != report ]; then
  if ! cd "$(dirname "${BASH_SOURCE[0]}")/.."; then
    [ "$mode" != keywords ] || die "không mở được thư mục dự án"
    die "cannot cd to the repository root."
  fi
fi

for tool in curl jq awk; do
  if ! command -v "$tool" >/dev/null; then
    [ "$mode" != keywords ] || die "thiếu công cụ $tool"
    die "'$tool' is not installed."
  fi
done

# --- Sitemap -----------------------------------------------------------------------------------------------------

# Live sitemap → {"<page url>": "<lastmod>"} on stdout. Only <loc> counts; <image:loc> entries are not pages.
# Fails on an HTTP error, or when the body has no page on this site.
live_pages() {
  local xml pages
  xml=$(curl -fsS --max-time 30 --retry 2 --retry-delay 3 -H 'Cache-Control: no-cache' "$sitemap_url") || return 1
  # One record per </url>; mawk and gawk both take a regular expression as RS.
  pages=$(printf '%s' "$xml" | tr -d '\r\n' | awk '
    BEGIN { RS = "</url>" }
    match($0, /<loc>[^<]*<\/loc>/) {
      loc = substr($0, RSTART + 5, RLENGTH - 11)
      lastmod = ""
      if (match($0, /<lastmod>[^<]*<\/lastmod>/)) lastmod = substr($0, RSTART + 9, RLENGTH - 19)
      print loc "\t" lastmod
    }' | jq -Rn '[inputs | split("\t") | {key: (.[0] | gsub("&amp;"; "&") | gsub("^\\s+|\\s+$"; "")),
                                         value: (.[1] // "" | gsub("^\\s+|\\s+$"; ""))}] | from_entries') || return 1
  jq -e --arg origin "$site_url" 'length > 0 and all(keys[]; . == $origin or startswith($origin + "/"))' \
    <<<"$pages" >/dev/null || {
    log "$sitemap_url has no page URL on $site_url."
    return 1
  }
  printf '%s\n' "$pages"
}

# {"<page url>": date} → {"<path>": date}, the shape of src/generated/sitemap-lastmod.json ("https://thehot.vn" → "/").
by_path() {
  jq -c 'with_entries(.key |= (sub("^https?://[^/]+"; "") | if . == "" then "/" else . end))'
}

# --- Google ------------------------------------------------------------------------------------------------------

token=""

# Service-account JWT (RS256) → OAuth access token in $token. $1 = scope.
google_token() {
  local scope=$1 now header claims signature response code body curl_status=0
  command -v openssl >/dev/null || {
    log "'openssl' is not installed; it signs the token request."
    return 1
  }
  b64url() { openssl base64 -A | tr '+/' '-_' | tr -d '='; }
  now=$(date +%s)
  header=$(printf '{"alg":"RS256","typ":"JWT"}' | b64url)
  claims=$(jq -cn --arg iss "$(jq -r .client_email "$GSC_KEY_FILE")" --arg scope "$scope" --argjson iat "$now" \
    '{iss: $iss, scope: $scope, aud: "https://oauth2.googleapis.com/token", iat: $iat, exp: ($iat + 600)}' | b64url) || return 1
  # The private key goes to openssl through a pipe, never through a file or an argument.
  signature=$(printf '%s.%s' "$header" "$claims" |
    openssl dgst -sha256 -sign <(jq -r .private_key "$GSC_KEY_FILE") 2>/dev/null | b64url) || {
    log "cannot sign the token request with the key (is it a valid service-account key?)."
    return 1
  }
  response=$(printf '%s' "$header.$claims.$signature" |
    curl -sS --max-time 30 -w '\n%{http_code}' https://oauth2.googleapis.com/token \
      --data-urlencode grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer \
      --data-urlencode assertion@-) || curl_status=$?
  code=${response##*$'\n'}
  body=${response%$'\n'*}
  if [[ $mode == report || $mode == keywords ]]; then
    [ "$curl_status" -eq 0 ] && [ "$code" = 200 ] || return 1
    token=$(jq -ers 'select(length == 1) | .[0].access_token | strings | select(test("^[A-Za-z0-9._~+/-]+=*\\z"))' <<<"$body")
    return $?
  fi
  token=$(jq -er '.access_token // empty' <<<"$body" 2>/dev/null) || {
    log "Google token request failed: HTTP ${code:-none} $(jq -r '[.error, .error_description] | map(select(.)) | join(": ")' <<<"$body" 2>/dev/null)"
    return 1
  }
}

# Calls a Google API with the token in an Authorization header that curl reads from stdin (not visible in `ps`).
# $1 = method, $2 = URL, $3 = JSON body (optional). Sets api_code and api_body.
api_code=""
api_body=""
google_api() {
  local response curl_status=0
  local args=(-sS --max-time 30 -K - -X "$1" -w '\n%{http_code}')
  if [ -n "${3:-}" ]; then
    args+=(-H 'Content-Type: application/json' --data-binary "$3")
  else
    args+=(-H 'Content-Length: 0')
  fi
  if [ "$mode" = keywords ]; then
    response=$(printf 'header = "Authorization: Bearer %s"\n' "$token" |
      curl -q "${args[@]}" "$2" | tr '\000' '\001') || curl_status=$?
  else
    response=$(printf 'header = "Authorization: Bearer %s"\n' "$token" | curl "${args[@]}" "$2") || curl_status=$?
  fi
  api_code=${response##*$'\n'}
  api_body=${response%$'\n'*}
  return "$curl_status"
}

google_error() {
  jq -r '.error | "\(.status // "") \(.message // "")"' <<<"$api_body" 2>/dev/null | head -c 300
}

# Checks GSC_KEY_FILE without printing any of it.
have_google_key() {
  if [ -z "${GSC_KEY_FILE:-}" ] || [ ! -s "$GSC_KEY_FILE" ]; then
    log "no Google service-account key (GSC_KEY_FILE unset or empty file)."
    return 1
  fi
  jq -e '.type == "service_account" and (.client_email | type) == "string" and (.private_key | type) == "string"' \
    "$GSC_KEY_FILE" >/dev/null 2>&1 || {
    log "GSC_KEY_FILE is not a Google service-account key (JSON with type, client_email, private_key)."
    return 1
  }
}

notify_google() {
  local api
  api="https://www.googleapis.com/webmasters/v3/sites/$(jq -rn --arg s "$gsc_site" '$s | @uri')/sitemaps/$(jq -rn --arg s "$sitemap_url" '$s | @uri')"
  google_token https://www.googleapis.com/auth/webmasters || return 1
  if $dry_run; then
    log "Google (dry run): would PUT sitemaps.submit for $sitemap_url on $gsc_site."
  else
    google_api PUT "$api"
    case "$api_code" in
      2??) log "Google: sitemap $sitemap_url re-submitted to $gsc_site (HTTP $api_code)." ;;
      401) log "Google: HTTP 401, the access token was rejected. $(google_error)"; return 1 ;;
      403) log "Google: HTTP 403, the service account is not a Full user of $gsc_site, or the Search Console API is off in its Google Cloud project. $(google_error)"; return 1 ;;
      *) log "Google: sitemaps.submit failed, HTTP ${api_code:-none}. $(google_error)"; return 1 ;;
    esac
  fi
  # Read back what Search Console knows about the sitemap (read only).
  google_api GET "$api"
  if [ "$api_code" = 200 ]; then
    log "Google: Search Console now shows $(jq -r '"last submitted \(.lastSubmitted // "-"), last downloaded \(.lastDownloaded // "-"), pending \(.isPending // false), errors \(.errors // 0), warnings \(.warnings // 0)"' <<<"$api_body")."
  else
    log "Google: could not read the sitemap status back (HTTP ${api_code:-none}); the submit itself worked."
  fi
}

# --- IndexNow ----------------------------------------------------------------------------------------------------

# The key is the name of the one public/<32 lowercase hex>.txt file, and the file holds exactly that key.
indexnow_key() {
  local files=() file key
  for file in public/*.txt; do
    [[ $(basename "$file") =~ ^[0-9a-f]{32}\.txt$ ]] && files+=("$file")
  done
  if [ "${#files[@]}" -ne 1 ]; then
    log "IndexNow: expected exactly one key file public/<32 hex characters>.txt, found ${#files[@]}."
    return 1
  fi
  key=$(basename "${files[0]}" .txt)
  [ "$(cat "${files[0]}")" = "$key" ] || {
    log "IndexNow: ${files[0]} must contain exactly its own name (the key)."
    return 1
  }
  printf '%s\n' "$key"
}

# $1 = JSON array of changed URLs.
notify_indexnow() {
  local urls=$1 key key_url served payload response code body count
  key=$(indexnow_key) || return 1
  key_url="$site_url/$key.txt"
  count=$(jq length <<<"$urls")
  payload=$(jq -cn --arg host "$host" --arg key "$key" --arg loc "$key_url" --argjson urls "$urls" \
    '{host: $host, key: $key, keyLocation: $loc, urlList: $urls}')
  $dry_run && log "IndexNow (dry run): would POST to $indexnow_url: $payload"
  # IndexNow fetches the key file to check the key; without it every submission is refused with 403.
  served=$(curl -fsS --max-time 20 "$key_url" 2>/dev/null)
  if [ "$served" != "$key" ]; then
    log "IndexNow: $key_url does not serve the key (not deployed yet?); not submitting."
    return 1
  fi
  $dry_run && return 0
  response=$(curl -sS --max-time 30 -w '\n%{http_code}' -H 'Content-Type: application/json; charset=utf-8' \
    --data-binary "$payload" "$indexnow_url")
  code=${response##*$'\n'}
  body=$(printf '%s' "${response%$'\n'*}" | tr -s '\r\n' ' ' | head -c 300)
  case "$code" in
    200) log "IndexNow: $count URL(s) submitted (200 OK)." ;;
    202) log "IndexNow: $count URL(s) received (202 Accepted; the key is still being validated)." ;;
    400) log "IndexNow: 400 Bad Request, the request is malformed. $body"; return 1 ;;
    403) log "IndexNow: 403 Forbidden, the key was not accepted ($key_url missing or not matching). $body"; return 1 ;;
    422) log "IndexNow: 422 Unprocessable Entity, a URL is not on $host or the key does not match. $body"; return 1 ;;
    429) log "IndexNow: 429 Too Many Requests, treated as spam; do not resend unchanged URLs. $body"; return 1 ;;
    *) log "IndexNow: unexpected answer HTTP ${code:-none}. $body"; return 1 ;;
  esac
}

# --- Modes -------------------------------------------------------------------------------------------------------

snapshot() {
  local pages
  if pages=$(live_pages); then
    log "snapshot of $sitemap_url: $(jq length <<<"$pages") pages"
    jq -r 'to_entries[] | "  \(.key) \(.value)"' <<<"$pages" >&2
    jq -c . <<<"$pages"
  else
    log "cannot read $sitemap_url before the deploy; every page will count as changed."
  fi
}

# True when the live sitemap ($1, by URL) shows exactly the dates in $expected (by path).
is_this_build() {
  jq -e --argjson want "$expected" '. == $want' <<<"$(by_path <<<"$1")" >/dev/null
}

expected=""

notify() {
  local before=${SITEMAP_BEFORE:-} after="" expected_file=${EXPECTED_LASTMOD-src/generated/sitemap-lastmod.json}
  local tries=6 try mismatch changed removed google=skipped indexnow=skipped
  if $dry_run; then
    tries=1
    log "DRY RUN: nothing will be sent."
  fi

  if [ -z "$expected_file" ]; then
    log "not checking that the live sitemap is this build's (EXPECTED_LASTMOD is empty)."
  elif jq -e 'type == "object" and length > 0' "$expected_file" >/dev/null 2>&1; then
    expected=$(jq -c . "$expected_file")
  else
    warn "$expected_file is missing or not valid; cannot check that the live sitemap is this build's."
  fi

  # Wait until the site serves this build's sitemap, so that crawlers coming right away see the new pages.
  for try in $(seq 1 "$tries"); do
    after=$(live_pages) || after=""
    if [ -n "$after" ] && { [ -z "$expected" ] || is_this_build "$after"; }; then
      break
    fi
    [ "$try" -ge "$tries" ] || sleep 10
  done
  if [ -z "$after" ]; then
    warn "cannot read $sitemap_url after the deploy; nothing sent."
    return
  fi
  if [ -n "$expected" ] && ! is_this_build "$after"; then
    mismatch=$(jq -rn --argjson live "$(by_path <<<"$after")" --argjson want "$expected" \
      '[($want + $live) | keys[] as $p | select($live[$p] != $want[$p])
        | "\($p) live \($live[$p] // "none"), build \($want[$p] // "none")"] | join("; ")')
    if $dry_run; then
      log "note: the live sitemap is not this build's yet ($mismatch); expected in a dry run before the deploy."
    else
      warn "after $tries tries the live sitemap still differs from this build ($mismatch); nothing sent. Is the new version served?"
      return
    fi
  fi

  if [ -n "$before" ] && jq -e 'type == "object" and length > 0' <<<"$before" >/dev/null 2>&1; then
    changed=$(jq -cn --argjson before "$before" --argjson after "$after" \
      '[$after | to_entries[] | select($before[.key] != .value) | .key]')
    removed=$(jq -rn --argjson before "$before" --argjson after "$after" \
      '[$before | keys[] | select($after[.] == null)] | join(" ")')
    [ -z "$removed" ] || log "no longer in the sitemap (not submitted): $removed"
  else
    log "no snapshot from before the deploy; every page counts as changed."
    changed=$(jq -c 'keys' <<<"$after")
  fi

  if [ "$(jq length <<<"$changed")" -eq 0 ]; then
    log "no page changed ($(jq length <<<"$after") pages, same <lastmod> as before the deploy); nothing to send."
    return
  fi
  log "changed pages ($(jq length <<<"$changed")):"
  jq -r --argjson after "$after" '.[] | "  \(.) \($after[.])"' <<<"$changed" >&2

  if ! have_google_key; then
    warn "Google skipped: no usable service-account key."
  elif notify_google; then
    google=ok
  else
    google=failed
    warn "Google was not notified."
  fi
  if notify_indexnow "$changed"; then indexnow=ok; else indexnow=failed; warn "IndexNow was not notified."; fi
  log "done: Google $google, IndexNow $indexnow$($dry_run && printf ' (dry run)')."
}

inspect_url() {
  local payload
  payload=$(jq -cn --arg url "$1" --arg site "$gsc_site" '{inspectionUrl: $url, siteUrl: $site}') || return 1
  google_api POST https://searchconsole.googleapis.com/v1/urlInspection/index:inspect "$payload"
}

# Read only: Google's view of every page in the live sitemap (URL Inspection API, 2000 calls a day per property).
inspect() {
  local pages url verdict coverage crawl canonical row='%-30s %-8s %-36s %-26s %s\n'
  have_google_key || die "status needs GSC_KEY_FILE."
  google_token https://www.googleapis.com/auth/webmasters.readonly || die "cannot get a Google token."
  pages=$(live_pages) || die "cannot read $sitemap_url."
  # shellcheck disable=SC2059 # $row is the format
  printf "$row" URL VERDICT COVERAGE LAST_CRAWL GOOGLE_CANONICAL
  while IFS= read -r url; do
    inspect_url "$url"
    if [ "$api_code" != 200 ]; then
      warn "$url: URL Inspection failed, HTTP ${api_code:-none}. $(google_error)"
      continue
    fi
    IFS=$'\t' read -r verdict coverage crawl canonical < <(jq -r '.inspectionResult.indexStatusResult
      | [.verdict // "-", .coverageState // "-", .lastCrawlTime // "-", .googleCanonical // "-"] | @tsv' <<<"$api_body")
    # shellcheck disable=SC2059
    printf "$row" "$url" "$verdict" "$coverage" "$crawl" "$canonical"
  done < <(jq -r 'keys[]' <<<"$pages")
}

report() {
  local pages urls url reason path total=0 missing_count=0 vi_count=0 en_count=0
  local missing="" indexed_vi="" indexed_en=""
  command -v openssl >/dev/null || die "thiếu openssl"
  have_google_key || die "thiếu khóa Google hoặc khóa không hợp lệ"
  google_token https://www.googleapis.com/auth/webmasters.readonly 2>/dev/null || die "không lấy được token Google"
  pages=$(live_pages 2>/dev/null) || die "không đọc được sitemap"
  urls=$(jq -r 'keys_unsorted[]' <<<"$pages") || die "không đọc được sitemap"

  while IFS= read -r url; do
    inspect_url "$url" 2>/dev/null || die "không kết nối được URL Inspection API"
    if [ "$api_code" != 200 ]; then
      [[ $api_code =~ ^[1-5][0-9]{2}$ ]] || die "Google trả mã HTTP không hợp lệ"
      die "Google trả HTTP $api_code"
    fi
    reason=$(jq -ers 'select(length == 1) | .[0] | select(.error == null)
      | .inspectionResult.indexStatusResult
      | if .verdict == "PASS" then ""
        elif .verdict == "FAIL" or .verdict == "NEUTRAL" then
          .coverageState | strings | select(length > 0 and (test("[\\r\\n]") | not))
        else empty end' \
      <<<"$api_body" 2>/dev/null) || die "Google trả kết quả kiểm tra không hợp lệ"
    ((total += 1))
    path=${url#"$site_url"}
    path=${path:-/}
    if [ -n "$reason" ]; then
      case "$reason" in
        "URL is unknown to Google") reason="Google chưa biết trang này" ;;
        "Discovered - currently not indexed") reason="Google biết nhưng chưa ghé" ;;
        "Crawled - currently not indexed") reason="Google đã ghé nhưng chưa đưa vào" ;;
      esac
      missing+="- $path: $reason"$'\n'
      ((missing_count += 1))
    elif [[ $path == /en || $path == /en/* ]]; then
      indexed_en+="${indexed_en:+, }$path"
      ((en_count += 1))
    else
      indexed_vi+="${indexed_vi:+, }$path"
      ((vi_count += 1))
    fi
  done <<<"$urls"

  local indexed=$((vi_count + en_count))
  printf 'Google đã index %d/%d trang\n' "$indexed" "$total"
  if ((missing_count)); then
    printf 'Chưa index (%d):\n%s' "$missing_count" "$missing"
  fi
  printf 'Đã index (%d):\n' "$indexed"
  if ((vi_count)); then
    printf 'Tiếng Việt (%d): %s\n' "$vi_count" "$indexed_vi"
  fi
  if ((en_count)); then
    printf 'Tiếng Anh (%d): %s\n' "$en_count" "$indexed_en"
  fi
}

keyword_rows() {
  local endpoint=$1 start=$2 end=$3 dimensions=$4 payload
  payload=$(jq -cn --arg from "$start" --arg to "$end" --argjson dims "$dimensions" \
    '{startDate: $from, endDate: $to, type: "web", dimensions: $dims, rowLimit: 25000}') ||
    die "không tạo được truy vấn Google"
  google_api POST "$endpoint" "$payload" 2>/dev/null || die "không kết nối được Google"
  if [ "$api_code" != 200 ]; then
    [[ $api_code =~ ^[1-5][0-9]{2}$ ]] || die "Google trả mã HTTP không hợp lệ"
    die "Google trả HTTP $api_code"
  fi
}

keywords() {
  local google_today current_end current_start previous_end previous_start endpoint current previous
  command -v python3 >/dev/null || die "thiếu Python 3"
  have_google_key 2>/dev/null || die "thiếu khóa Google hoặc khóa không hợp lệ"
  if ! google_today=$(TZ=America/Los_Angeles date +%F) ||
    ! current_end=$(date -ud "$google_today 3 days ago" +%F) ||
    ! current_start=$(date -ud "$google_today 30 days ago" +%F) ||
    ! previous_end=$(date -ud "$google_today 31 days ago" +%F) ||
    ! previous_start=$(date -ud "$google_today 58 days ago" +%F); then
    die "không tính được kỳ báo cáo"
  fi
  endpoint="https://www.googleapis.com/webmasters/v3/sites/$(jq -rn --arg s "$gsc_site" '$s | @uri')/searchAnalytics/query"
  google_token https://www.googleapis.com/auth/webmasters.readonly 2>/dev/null || die "không lấy được token Google"

  keyword_rows "$endpoint" "$current_start" "$current_end" '["query"]'
  current=$api_body
  keyword_rows "$endpoint" "$previous_start" "$previous_end" '["query"]'
  previous=$api_body
  keyword_rows "$endpoint" "$current_start" "$current_end" '["query","page"]'

  local report_day
  report_day=$(TZ=Asia/Ho_Chi_Minh date +%F) || die "không tính được ngày báo cáo"
  printf '%s\0' "$token" "$current" "$previous" "$api_body" | python3 -c "$(cat <<'PYTHON'
import json
import math
import os
import re
import subprocess
import sys
from datetime import date, timedelta
from pathlib import Path
from tempfile import NamedTemporaryFile
from unicodedata import normalize
from urllib.parse import urlsplit


def unexpected_error(*_):
    print("Không lấy được số từ khoá: lỗi khi tạo báo cáo")


sys.excepthook = unexpected_error


def invalid_json(_):
    raise ValueError


def load_json(data):
    return json.loads(data, parse_constant=invalid_json)


def google_rows(data, dimensions):
    result = load_json(data)
    if not isinstance(result, dict) or "error" in result:
        raise ValueError
    rows = result.get("rows", [])
    if not isinstance(rows, list):
        raise ValueError
    for row in rows:
        keys = row["keys"]
        if (not isinstance(keys, list) or len(keys) != dimensions
                or not all(isinstance(key, str) and key for key in keys)):
            raise ValueError
        for metric in ("position", "impressions", "clicks"):
            value = row[metric]
            if type(value) not in (int, float) or not 0 <= value < 2**63:
                raise ValueError
    return rows


def query_key(query):
    return normalize("NFC", query.lower())


def by_query(rows):
    queries = {}
    for row in rows:
        impressions = row["impressions"]
        if not impressions:
            continue
        query = row["keys"][0]
        total = queries.setdefault(query_key(query), [query, 0, 0, 0])
        total[1] += impressions
        total[2] += row["clicks"]
        total[3] += row["position"] * impressions
    return queries


def number(value):
    rounded = value if type(value) is int else math.floor(value + 0.5)
    return f"{rounded:,}".replace(",", ".")


def visible(text, width):
    text = text.encode("utf-8", "replace").decode("utf-8")
    for secret in (token, serper_key):
        if secret:
            text = text.replace(secret, "…")
    text = " ".join(text.split())
    encoded = text.encode("utf-16-le")
    if width and len(encoded) > width * 2:
        return encoded[:(width - 1) * 2].decode("utf-16-le", "ignore") + "…"
    return text


def markdown(text, width):
    text = visible(text, width).replace("@", "@\u200b")
    return re.sub(r"([\\`*_~|\[\]()<>#])", r"\\\1", text)


def serper_api(path, payload=None):
    args = ["curl", "-q", "-sS", "--max-time", "30", "-K", "-", "-w", "\n%{http_code}"]
    if payload is not None:
        args += ["-H", "Content-Type: application/json", "--data-binary", json.dumps(payload)]
    header = json.dumps(f"X-API-KEY: {serper_key}")
    try:
        response = subprocess.run(
            [*args, f"https://google.serper.dev/{path}"],
            input=f"header = {header}\n", capture_output=True, encoding="utf-8", check=True,
        ).stdout
    except (OSError, UnicodeError, subprocess.CalledProcessError):
        raise ValueError("không kết nối được Serper") from None
    body, _, code = response.rpartition("\n")
    if code != "200":
        if re.fullmatch(r"[1-5][0-9]{2}", code):
            raise ValueError(f"Serper trả HTTP {code}")
        raise ValueError("Serper trả mã HTTP không hợp lệ")
    try:
        return load_json(body)
    except (ValueError, RecursionError):
        raise ValueError("Serper trả kết quả không hợp lệ") from None


def first_page(result):
    domains = []
    rank = None
    organic = result["organic"]
    if not isinstance(organic, list):
        raise TypeError
    for position, entry in enumerate(organic, 1):
        url = urlsplit(entry["link"])
        if url.scheme not in ("http", "https") or not url.hostname:
            raise ValueError
        domain = url.hostname.rstrip(".").removeprefix("www.")
        if domain == "thehot.vn" or domain.endswith(".thehot.vn"):
            if rank is None:
                rank = position
        elif domain not in domains and len(domains) < 3:
            domains.append(domain)
    return rank, domains


def search_pages():
    results = serper_api("search", [
        {"q": query, "gl": "vn", "hl": "vi", "location": "Vietnam", "page": 1}
        for query in targets
    ])
    if not isinstance(results, list) or len(results) != len(targets):
        raise ValueError("Serper trả số kết quả không khớp số từ khoá")
    try:
        return [first_page(result) for result in results]
    except (KeyError, TypeError, ValueError, AttributeError):
        raise ValueError("Serper trả kết quả không hợp lệ") from None


serper_key = os.environ.get("SERPER_API_KEY", "")
try:
    token, current_data, previous_data, page_data, _ = sys.stdin.buffer.read().decode("utf-8").split("\0")
    targets = load_json(Path("seo/keywords.json").read_bytes())
    if (not isinstance(targets, list) or len(targets) != 10
            or not all(isinstance(query, str) and query for query in targets)):
        raise ValueError
    if len({query_key(query) for query in targets}) != len(targets):
        raise ValueError
    current = by_query(google_rows(current_data, 1))
    previous = by_query(google_rows(previous_data, 1))
    google_rows(page_data, 2)
except (OSError, KeyError, TypeError, ValueError, OverflowError, RecursionError):
    print("Không lấy được số từ khoá: dữ liệu báo cáo không hợp lệ")
    sys.exit(1)

def read_state(filename, parse):
    try:
        return parse(load_json((state_dir / filename).read_bytes()))
    except (OSError, KeyError, TypeError, ValueError, RecursionError):
        state_warnings.append(filename)
        return {}


def positive_int(value):
    return type(value) is int and 0 < value < 2**63


def parse_day(value):
    day = date.fromisoformat(value)
    if day.isoformat() != value:
        raise ValueError
    return day


def parse_ranks(data):
    if not isinstance(data, dict):
        raise ValueError
    for entry in data.values():
        rank, page, path = (entry[field] for field in ("rank", "page", "path"))
        if (rank, page, path) != (None, None, None) and not (
            positive_int(rank) and positive_int(page) and page <= 10
            and isinstance(path, str) and path.startswith("/")
        ):
            raise ValueError
        parse_day(entry["measuredAt"])
    return data


def parse_page1(data):
    lines = data["lines"]
    parse_day(data["date"])
    if not isinstance(lines, dict) or not all(
        line is None or positive_int(line) for line in lines.values()
    ):
        raise ValueError
    return data


def save_page1():
    temporary_path = None
    try:
        with NamedTemporaryFile(mode="w", dir=state_dir, encoding="utf-8", delete=False) as temporary:
            temporary_path = Path(temporary.name)
            json.dump(
                {"date": today.isoformat(), "lines": {query: rank for query, (rank, _) in search.items()}},
                temporary, ensure_ascii=False,
            )
        temporary_path.chmod(0o660)
        temporary_path.replace(state_dir / "page1.json")
    except OSError:
        state_warnings.append("ghi page1.json")
        if temporary_path is not None:
            try:
                temporary_path.unlink(missing_ok=True)
            except OSError:
                pass


def history(query, rank):
    old_lines = page1.get("lines", {})
    if query not in old_lines or old_lines[query] == rank:
        return ""
    old_day = parse_day(page1["date"])
    day = "hôm qua" if old_day == today - timedelta(days=1) else old_day.strftime("%d/%m")
    old_rank = old_lines[query]
    old_result = f"dòng {old_rank}" if old_rank is not None else "chưa ở trang 1"
    return f" ({day} {old_result})"


def measured_rank(query):
    if query not in ranks:
        return ""
    entry = ranks[query]
    rank = entry["rank"]
    result = f"hạng {rank}, trang {entry['page']}" if rank is not None else "ngoài 10 trang"
    measured = parse_day(entry["measuredAt"]).strftime("%d/%m")
    return f"{result} (đo {measured})"


def outside_sort(query):
    entry = ranks.get(query)
    if entry is None:
        return 2, 0
    rank = entry["rank"]
    return (1, 0) if rank is None else (0, rank)


today = parse_day(sys.argv[1])
state_warnings = []
state_value = os.environ.get("KEYWORD_STATE_DIR", "")
state_dir = Path(state_value) if state_value else None
ranks = {}
page1 = {}
try:
    has_state_dir = state_dir is not None and state_dir.is_dir()
except OSError:
    has_state_dir = False
if has_state_dir:
    ranks = read_state("ranks.json", parse_ranks)
    page1 = read_state("page1.json", parse_page1)
else:
    state_dir = None
    state_warnings.append("thư mục trạng thái")

search = {}
search_error = ""
serper_line = ""
exit_code = 0
if serper_key:
    try:
        if not re.fullmatch(r"[!-~]+", serper_key):
            raise ValueError("khóa Serper không hợp lệ")
        search = dict(zip(targets, search_pages()))
    except ValueError as error:
        search_error = f"Không xem được trang 1 Google: {error}"
        exit_code = 1
    if search:
        if state_dir is not None:
            save_page1()
        try:
            account = serper_api("account")
            if not isinstance(account, dict) or type(account.get("balance")) is not int or not 0 <= account["balance"] < 2**63:
                raise ValueError("Serper trả số credit không hợp lệ")
            serper_line = f"Serper còn {number(account['balance'])} credit"
        except ValueError as error:
            serper_line = f"Không xem được trang 1 Google: {error}"
            exit_code = 1


def render(width):
    sections = [f"Từ khoá Google của The Hot, {today:%d/%m/%Y}"]
    if search_error:
        sections.append(search_error)
    if search:
        on_page = sorted((query for query in search if search[query][0] is not None), key=lambda query: search[query][0])
        outside_page = sorted((query for query in search if search[query][0] is None), key=outside_sort)
        if on_page:
            lines = [f"**Đang ở trang 1 ({len(on_page)} từ)**"]
            for query in on_page:
                rank, _ = search[query]
                lines.append(f"{query}: dòng {rank}{history(query, rank)}")
            sections.append("\n".join(lines))
        if outside_page:
            lines = [f"**Chưa ở trang 1 ({len(outside_page)} từ), ai đang đứng đó**"]
            for query in outside_page:
                _, domains = search[query]
                measured = measured_rank(query)
                competitors = ", ".join(visible(domain, width) for domain in domains)
                if measured and competitors:
                    details = f"{measured}. Trang 1: {competitors}"
                else:
                    details = measured or competitors
                line = query + (f": {details}" if details else "")
                lines.append(line + history(query, None))
            sections.append("\n".join(lines))

    lines = ["**Khách thật thấy The Hot, 28 ngày qua**"]
    visible_targets = sorted(
        (query for query in targets if query_key(query) in current),
        key=lambda query: -current[query_key(query)][1],
    )
    for query in visible_targets:
        key = query_key(query)
        _, impressions, clicks, positions = current[key]
        position = number(positions / impressions)
        if key in previous:
            _, past_impressions, _, past_positions = previous[key]
            position += f" (trước {number(past_positions / past_impressions)})"
        suffix = " (ít dữ liệu)" if impressions < 10 else ""
        lines.append(f"{query}: vị trí {position}, {number(impressions)} lần hiển thị, {number(clicks)} lượt bấm{suffix}")
    if unseen := len(targets) - len(visible_targets):
        lines.append(f"{unseen} từ còn lại: chưa hiển thị lần nào")
    sections.append("\n".join(lines))

    if current:
        top = sorted(current.values(), key=lambda row: -row[1])[:5]
        lines = ["**Khách đang tìm thấy The Hot qua**"]
        for index, (query, impressions, _, _) in enumerate(top):
            unit = " lần hiển thị" if index == 0 else ""
            lines.append(f"{markdown(query, width)} ({number(impressions)}{unit})")
        sections.append("\n".join(lines))
    if serper_line:
        sections.append(serper_line)
    return "\n\n".join(sections)

message = render(0)
for width in (64, 32, 16):
    if len(message.encode("utf-16-le")) // 2 + 1 < 4000:
        break
    message = render(width)
print(message)
if state_warnings:
    print("Cảnh báo trạng thái từ khoá: " + ", ".join(state_warnings), file=sys.stderr)
sys.exit(exit_code)
PYTHON
)" "$report_day"
}

case "$mode" in
  snapshot)
    snapshot
    exit 0
    ;;
  notify) notify ;;
  status) inspect ;;
  report) report ;;
  keywords) keywords; exit $? ;;
esac
exit "$status"
