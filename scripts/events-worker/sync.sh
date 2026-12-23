#!/usr/bin/env bash
set -euo pipefail

repo_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd -P)
staging_dir=${EVENTS_STAGING_DIR:-"$HOME/.local/share/thehot-events"}
destination=${EVENTS_SYNC_REMOTE_DIR:?Set EVENTS_SYNC_REMOTE_DIR}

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

EVENTS_STAGING_DIR="$staging_dir" EVENTS_DATA_DIR="$run_dir" EVENTS_EMPTY_STREAK_FILE="$staging_dir/empty-streak" \
  "${EVENTS_NODE:-node}" "$repo_dir/scripts/events-worker/run.ts"

if [[ -z ${EVENTS_SYNC_HOST:-} ]]; then
  mkdir -p -- "$destination"
  destination="$(realpath -- "$destination")/"
fi

rsync "${rsync_args[@]}" -- "$run_dir/images/" "${destination}images/"
rsync "${rsync_args[@]}" --ignore-times -- "$run_dir/events.json" "$destination"
rsync "${rsync_args[@]}" --delete --existing --ignore-existing --include='/*.jpg' --exclude='*' -- "$run_dir/images/" "${destination}images/"

if [[ -d "$staging_dir/archive" ]]; then
  rsync "${rsync_args[@]}" --size-only --include='*/' --include='*.jpg' --exclude='*' -- "$staging_dir/archive/" "${destination}archive/"
  rsync "${rsync_args[@]}" --ignore-times --include='*/' --include='events.json' --exclude='*' -- "$staging_dir/archive/" "${destination}archive/"
fi
