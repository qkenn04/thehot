#!/usr/bin/env bash
# Writes src/generated/sitemap-lastmod.json: for every page in seo/sitemap-pages.json, the date of
# the last commit that touched one of its "sources" or a "shared" file, or changed one of the
# message keys it declares, e.g.
#   { "/": "2026-10-14T09:39:54+07:00", "/about": "2026-10-12T15:02:11+07:00", ... }
# src/app/sitemap.ts reads it at build time for <lastmod>; without the file it omits <lastmod>.
#
# Runs on the Jenkins agent before the Docker build, because .dockerignore keeps .git out of the
# build context (the generated file goes in with the rest of it). Locally, from any directory:
#   bash ci/sitemap-lastmod.sh
# Only committed changes count; uncommitted edits do not move a date.
set -euo pipefail
shopt -s inherit_errexit # a failing command inside $(...) stops the script too

config=seo/sitemap-pages.json
out=src/generated/sitemap-lastmod.json

die() {
  echo "sitemap-lastmod: $*" >&2
  exit 1
}
trap 'echo "sitemap-lastmod: failed at line $LINENO: $BASH_COMMAND" >&2' ERR

for tool in git jq; do
  command -v "$tool" >/dev/null || die "'$tool' is not installed; it is required to compute the sitemap dates."
done

cd "$(dirname "${BASH_SOURCE[0]}")/.."
[ "$(git rev-parse --is-inside-work-tree 2>/dev/null)" = true ] || die "$PWD is not a git checkout."
# Never leave an old file behind if this run fails.
rm -f "$out"

# A shallow clone has lost the commits that dated each page, so every page would get the date of
# the newest fetched commit. Stop instead of publishing wrong dates.
shallow=$(git rev-parse --is-shallow-repository)
[ "$shallow" = false ] ||
  die "the repository is a shallow clone; fetch the full history (git fetch --unshallow) or turn off shallow clone in the Jenkins job."

jq -e '
  def message_map:
    type == "object" and all(to_entries[];
      (.key == "vi" or .key == "en") and
      (.value | type == "array" and all(.[]; type == "string" and test("^[^.]+(\\.[^.]+)*$"))));
  (.pages | type == "array" and length > 0)
  and all(.pages[]; (.path | type == "string")
    and (.sources | type == "array" and length > 0 and all(.[]; type == "string"))
    and (.messages | message_map))
  and (.sharedMessages | message_map)
  and ((.shared // []) | type == "array" and all(.[]; type == "string"))
' "$config" >/dev/null || die "$config has invalid page, source or message declarations."

# Paths in the config are plain paths, never globs.
export GIT_LITERAL_PATHSPECS=1

# --first-parent follows only the checked-out branch's own line of history; on main that is the
# direct commits plus one merge commit per merged PR, and each merge is compared with its first
# parent only, so it counts as touching every file the PR changed. A page changed through a PR
# therefore gets the date the PR landed on main (the merge commit), which is when the change went
# live, instead of the date the feature commit was made on its branch, possibly days earlier.
# %cI is the committer date in strict ISO 8601 with the UTC offset.
last_commit() {
  git log -1 --first-parent --format="$1" -- "${@:2}"
}

# Every listed path must have at least one commit; otherwise it is a typo or a file that was never
# committed, and the page's date would silently ignore it.
unknown=()
all_paths=$(jq -r '[(.shared // [])[], .pages[].sources[]] | unique | .[]' "$config")
while IFS= read -r path; do
  commit=$(last_commit %H "$path")
  [ -n "$commit" ] || unknown+=("$path")
done <<<"$all_paths"
if [ "${#unknown[@]}" -gt 0 ]; then
  die "no commit touches these paths in $config (typo, or not committed yet?): ${unknown[*]}"
fi

shared=()
shared_list=$(jq -r '(.shared // [])[]' "$config")
[ -z "$shared_list" ] || mapfile -t shared <<<"$shared_list"

declare -A message_dates=()
for locale in vi en; do
  keys=$(jq -c --arg locale "$locale" '
    [(.sharedMessages[$locale] // [])[], (.pages[].messages[$locale] // [])[]] | unique
  ' "$config")
  [ "$keys" != '[]' ] || continue
  file=messages/$locale.json
  history=$(git log --first-parent --format='%H %ct %cI' -- "$file")
  [ -n "$history" ] || die "no commit touches $file."
  newer='{}'
  newer_date=''
  while read -r commit epoch iso; do
    snapshot='{}'
    if git cat-file -e "$commit:$file" 2>/dev/null; then
      snapshot=$(git show "$commit:$file")
    fi
    projection=$(jq -c --argjson keys "$keys" '
      def value_at($parts):
        if ($parts | length) == 0 then [.]
        elif type == "object" and has($parts[0]) then .[$parts[0]] | value_at($parts[1:])
        else [] end;
      . as $catalog | reduce $keys[] as $key ({}; .[$key] = ($catalog | value_at($key | split("."))))
    ' <<<"$snapshot")
    if [ -n "$newer_date" ]; then
      changed=$(jq -r --argjson older "$projection" '
        to_entries[] | select(.value != $older[.key]) | .key
      ' <<<"$newer")
      while IFS= read -r key; do
        [ -n "$key" ] || continue
        id="$locale:$key"
        message_dates[$id]=${message_dates[$id]:-$newer_date}
      done <<<"$changed"
    fi
    newer=$projection
    newer_date="$epoch $iso"
  done <<<"$history"
  present=$(jq -r 'to_entries[] | select(.value | length > 0) | .key' <<<"$newer")
  while IFS= read -r key; do
    [ -n "$key" ] || continue
    id="$locale:$key"
    message_dates[$id]=${message_dates[$id]:-$newer_date}
  done <<<"$present"
done

# Loops read from here-strings, not pipes or <(...), so they run in this shell and die() ends the script.
entries=()
pages=$(jq -c '.pages[]' "$config")
while IFS= read -r page; do
  page_path=$(jq -r '.path' <<<"$page")
  sources_list=$(jq -r '.sources[]' <<<"$page")
  mapfile -t sources <<<"$sources_list"
  file_date=$(last_commit '%ct %cI' "${sources[@]}" "${shared[@]}")
  [ -n "$file_date" ] || die "$page_path: no commit touches its sources or the shared files."
  read -r latest date <<<"$file_date"
  message_ids=$(jq -r --argjson page "$page" '
    (if $page.path | test("^/en(/|$)") then "en" else "vi" end) as $routeLocale |
    ["vi", "en"][] as $locale |
    [(if $locale == $routeLocale then (.sharedMessages[$locale] // [])[] else empty end),
      ($page.messages[$locale] // [])[]] |
    unique[] | "\($locale):\(.)"
  ' "$config")
  while IFS= read -r id; do
    [ -n "$id" ] || continue
    [ -n "${message_dates[$id]:-}" ] || die "$page_path: no committed value for $id."
    read -r epoch iso <<<"${message_dates[$id]}"
    if (( epoch > latest )); then
      latest=$epoch
      date=$iso
    fi
  done <<<"$message_ids"
  entries+=("$page_path"$'\t'"$date")
done <<<"$pages"

json=$(printf '%s\n' "${entries[@]}" | jq -Rn '[inputs | split("\t") | {(.[0]): .[1]}] | add')
mkdir -p "$(dirname "$out")"
printf '%s\n' "$json" >"$out"
echo "sitemap-lastmod: wrote $out (${#entries[@]} pages)"
printf '%s\n' "$json"
