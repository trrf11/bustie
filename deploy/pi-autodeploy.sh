#!/bin/bash
# Pi auto-deploy: polls GitHub origin/main and deploys if new commits detected.
# Installed as a cron job by setup-pi-cron.sh — runs every 5 minutes.
#
# The last successfully built commit is recorded in STATE_FILE, so a failed
# build is retried on the next run instead of being skipped (git HEAD alone
# would already point at the new commit after the reset).

set -euo pipefail

export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

DEPLOY_DIR="/root/bus80"
LOG_FILE="/var/log/bus80-deploy.log"
STATE_FILE="/var/lib/bus80/deployed-commit"
LOCK_FILE="/var/lock/bus80-deploy.lock"

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG_FILE"
}

# Everything runs inside main() so bash has parsed the whole script before
# `git reset` can replace this file mid-run.
main() {
  # A build on the Pi can outlast the 5-minute cron interval: never overlap
  exec 9>"$LOCK_FILE"
  if ! flock -n 9; then
    exit 0
  fi

  # Ensure deploy directory exists and is a git clone
  if [ ! -d "$DEPLOY_DIR/.git" ]; then
    log "ERROR: $DEPLOY_DIR is not a git repository. Run setup-pi-cron.sh first."
    exit 1
  fi

  cd "$DEPLOY_DIR"

  # Fetch latest from origin
  if ! git fetch origin main --quiet 2>> "$LOG_FILE"; then
    log "ERROR: git fetch failed, will retry next run"
    exit 1
  fi

  REMOTE=$(git rev-parse origin/main)

  # First run with state tracking: the current checkout was deployed by the
  # previous version of this script, so take it as the baseline.
  mkdir -p "$(dirname "$STATE_FILE")"
  if [ ! -s "$STATE_FILE" ]; then
    git rev-parse HEAD > "$STATE_FILE"
  fi
  DEPLOYED=$(cat "$STATE_FILE")

  if [ "$DEPLOYED" = "$REMOTE" ]; then
    # Latest commit is already built and running
    exit 0
  fi

  log "Deploying: $DEPLOYED -> $REMOTE"

  # Pull latest changes
  git reset --hard origin/main >> "$LOG_FILE" 2>&1

  # Rebuild and restart containers
  if ! docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d >> "$LOG_FILE" 2>&1; then
    log "ERROR: build/restart failed for $(git rev-parse --short HEAD), will retry next run"
    exit 1
  fi

  echo "$REMOTE" > "$STATE_FILE"

  # Clean up old images (failure here should not trigger a redeploy)
  docker image prune -f >> "$LOG_FILE" 2>&1 || log "WARN: image prune failed"

  log "Deploy complete! Now at $(git rev-parse --short HEAD)"
}

main "$@"
exit
