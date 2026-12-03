#!/bin/bash
# react-drm Touch Bar watchdog — auto-detects a frozen bar and restarts the service
REPO="/home/misango/codechest/react-drm-for-touchbar"
LOG="$REPO/logs/watchdog.log"
mkdir -p "$(dirname "$LOG")"

log() { echo "[$(date '+%F %T')] $1" >> "$LOG"; }

while true; do
  sleep 30

  if ! systemctl --user is-active --quiet react-drm.service 2>/dev/null; then
    continue
  fi

  CARD="/sys/class/drm/card0/device/uevent"
  if [ -r "$CARD" ]; then
    DRIVER=$(grep 'DRIVER=' "$CARD" 2>/dev/null | cut -d= -f2)
    if [ "$DRIVER" != "appletbdrm" ]; then
      log "DRM card driver is $DRIVER (expected appletbdrm) — bar may be frozen, restarting service"
      systemctl --user restart react-drm.service >> "$LOG" 2>&1
    fi
  fi
done
