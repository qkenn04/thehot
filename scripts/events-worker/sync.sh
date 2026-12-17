#!/usr/bin/env bash
set -euo pipefail

repo_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd -P)
staging_dir=${EVENTS_STAGING_DIR:-"$HOME/.local/share/thehot-events"}
destination=${EVENTS_SYNC_REMOTE_DIR:?Set EVENTS_SYNC_REMOTE_DIR}
image=mcr.microsoft.com/playwright:v1.66.0-noble@sha256:34fd38488e4367bb217f88795119f8f07eb2822ee8684d7f24d3430945319bbe

rsync_args=(--recursive --perms '--chmod=D755,F644' --itemize-changes)
if [[ -n ${EVENTS_SYNC_HOST:-} ]]; then
  ssh_key=${EVENTS_SYNC_SSH_KEY:?Set EVENTS_SYNC_SSH_KEY}
  escaped_key=${ssh_key//\'/\'\'}
  rsync_args+=(-e "ssh -i '$escaped_key' -o BatchMode=yes -o IdentitiesOnly=yes")
  destination="$EVENTS_SYNC_HOST:${destination%/}/"
fi

mkdir -p -- "$staging_dir"
exec {lock_fd}<"$staging_dir"
flock -n "$lock_fd"
run_dir=$(mktemp -d "$(realpath -- "$staging_dir")/run.XXXXXXXX")
trap 'rm -rf -- "$run_dir"' EXIT

fixture_args=()
if [[ -n ${EVENTS_FIXTURE_DIR:-} ]]; then
  fixture_dir=$(realpath -e -- "$EVENTS_FIXTURE_DIR")
  fixture_args+=(--mount "type=bind,source=$fixture_dir,target=/fixtures,readonly" -e EVENTS_FIXTURE_DIR=/fixtures)
fi

docker run --rm --init --network host --memory 768m --ipc=host \
  --user "$(id -u):$(id -g)" -e HOME=/tmp -e EVENTS_DATA_DIR=/events-data \
  --mount "type=bind,source=$repo_dir,target=/repo,readonly" \
  --mount "type=bind,source=$run_dir,target=/events-data" \
  "${fixture_args[@]}" "$image" bash -euc '
    cd "$(mktemp -d)"
    mkdir -p scripts/events-worker src/lib/events
    cp /repo/scripts/events-worker/package*.json .
    cp /repo/scripts/events-worker/{run,scrape}.ts scripts/events-worker/
    cp /repo/src/lib/events/{config,parse,schema}.ts src/lib/events/
    npm ci --omit=dev --no-audit --no-fund
    exec node scripts/events-worker/run.ts
  '

if [[ -z ${EVENTS_SYNC_HOST:-} ]]; then
  mkdir -p -- "$destination"
  destination="$(realpath -- "$destination")/"
fi

rsync "${rsync_args[@]}" -- "$run_dir/images/" "${destination}images/"
rsync "${rsync_args[@]}" --ignore-times -- "$run_dir/events.json" "$destination"
rsync "${rsync_args[@]}" --delete --existing --ignore-existing --include='/*.jpg' --exclude='*' -- "$run_dir/images/" "${destination}images/"
