#!/usr/bin/env bash
# Install, inspect or remove the daily fidelity-loop timer.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
UNIT_DIR="${UNIT_DIR:-/etc/systemd/system}"
ACTION="${1:-install}"

case "$ACTION" in
  install)
    for name in team-harness-fidelity.service team-harness-fidelity.timer; do
      sed "s#__ROOT__#$ROOT#g" "$ROOT/scripts/loop/systemd/$name" >"$UNIT_DIR/$name"
    done
    systemctl daemon-reload
    systemctl enable --now team-harness-fidelity.timer
    systemctl list-timers team-harness-fidelity.timer --no-pager
    ;;
  remove)
    systemctl disable --now team-harness-fidelity.timer || true
    rm -f "$UNIT_DIR/team-harness-fidelity.service" "$UNIT_DIR/team-harness-fidelity.timer"
    systemctl daemon-reload
    ;;
  now)
    systemctl start team-harness-fidelity.service
    journalctl -u team-harness-fidelity.service -n 40 --no-pager
    ;;
  *)
    echo "usage: $0 [install|remove|now]" >&2; exit 2 ;;
esac
