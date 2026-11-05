#!/usr/bin/env bash
# One tick of the fidelity loop: snapshot the base, refresh evidence, pick one
# component family, run an isolated headless agent, run the fast gates, archive the diff.
# Nothing is committed on main, pushed or deployed; the worktree stays for review.
#
#   SNAPSHOT_DIRTY=1  base the run on the current working tree (default), so the loop
#                     continues your uncommitted work instead of redoing it on stale HEAD
#   SNAPSHOT_DIRTY=0  base the run on BASE_REF only (clean, reproducible base)
#   NO_AGENT=1        skip the agent turn (selection + archive only; for smoke tests)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
RUN_ID="${RUN_ID:-$(date -u +%Y%m%dT%H%M%SZ)}"
LOOP="$ROOT/reports/fidelity-loop"
OUT="$LOOP/$RUN_ID"
# The pinned reference lives three levels above the checkout (`<x>/../../../references`),
# so the worktree must keep the same depth; nesting it under reports/ breaks typecheck.
WORKTREE_ROOT="${WORKTREE_ROOT:-/data/code/loops/fidelity}"
WT="${WORKTREE:-$WORKTREE_ROOT/$RUN_ID}"
BUDGET_MINUTES="${BUDGET_MINUTES:-60}"
BASE_REF="${BASE_REF:-HEAD}"
SNAPSHOT_DIRTY="${SNAPSHOT_DIRTY:-1}"
NO_AGENT="${NO_AGENT:-0}"
DSH_BIN="${DSH_BIN:-$(command -v dsh || echo /usr/local/lib/zk-toolchain/node/bin/dsh)}"
mkdir -p "$OUT" "$WORKTREE_ROOT"
log() { printf '[%s] %s\n' "$(date -u +%H:%M:%S)" "$*"; }

# 1. Isolated base: a detached worktree plus an optional snapshot of the dirty tree.
#    The snapshot is committed *inside the worktree only*, so the agent diff stays clean
#    and the shared working tree is never touched.
if [ ! -d "$WT" ]; then
  git -C "$ROOT" worktree add --detach "$WT" "$BASE_REF" >>"$OUT/worktree.log" 2>&1
  if [ "$SNAPSHOT_DIRTY" = "1" ]; then
    git -C "$ROOT" diff --name-only -z "$BASE_REF" | (cd "$ROOT" && xargs -0 -r tar -cf -) | tar -xf - -C "$WT" 2>>"$OUT/worktree.log" || true
    git -C "$ROOT" ls-files -z --others --exclude-standard | (cd "$ROOT" && xargs -0 -r tar -cf -) | tar -xf - -C "$WT" 2>>"$OUT/worktree.log" || true
    git -C "$WT" add -A >>"$OUT/worktree.log" 2>&1
    git -C "$WT" -c user.name=fidelity-loop -c user.email=loop@local \
      commit -q -m "loop base $RUN_ID (working-tree snapshot)" >>"$OUT/worktree.log" 2>&1
  fi
  # Worktrees start without the ignored evidence tree; the contract tests and the
  # unit's own report both expect reports/ to exist.
  mkdir -p "$WT/reports"
  # Worktrees start without installed dependencies; reuse the shared, ignored ones.
  [ -d "$ROOT/node_modules" ] && ln -sfn "$ROOT/node_modules" "$WT/node_modules"
  [ -d "$ROOT/apps/desktop/node_modules" ] && ln -sfn "$ROOT/apps/desktop/node_modules" "$WT/apps/desktop/node_modules"
  log "base worktree: $WT ($(git -C "$WT" rev-parse --short HEAD))"
fi
BASE_COMMIT="$(git -C "$WT" rev-parse HEAD)"

# 2. Record gate status on the untouched base: a gate that is already red must not
#    hijack the unit into unrelated repairs.
if [ "$NO_AGENT" != "1" ]; then
  : >"$OUT/baseline-gates.txt"
  set +e
  ( cd "$WT" && make check-fast ) >"$OUT/baseline-check-fast.log" 2>&1
  echo "check-fast $?" >>"$OUT/baseline-gates.txt"
  ( cd "$WT" && make test-demo ) >"$OUT/baseline-test-demo.log" 2>&1
  echo "test-demo $?" >>"$OUT/baseline-gates.txt"
  set -e
  log "baseline gates: $(tr '\n' ' ' <"$OUT/baseline-gates.txt")"
fi

# 3. Refresh the mechanical evidence inside a throwaway checkout of the same base.
#    reports/summary files are versioned evidence and must not be rewritten by a run.
EVID="$OUT/evidence-worktree"
MATRIX_ARG=()
if git -C "$ROOT" worktree add --detach "$EVID" "$BASE_COMMIT" >>"$OUT/worktree.log" 2>&1; then
  if python3 "$EVID/scripts/component_coverage.py" >"$OUT/coverage.log" 2>&1 \
     && python3 "$EVID/scripts/component_matrix.py" --out "$OUT/family-matrix.json" >"$OUT/matrix.log" 2>&1; then
    cp "$EVID/reports/summary/2026-11-02-component-coverage.json" "$OUT/component-coverage.json" 2>/dev/null || true
    MATRIX_ARG=(--matrix "$OUT/family-matrix.json"); log "family matrix refreshed"
  else
    log "metric refresh failed (falling back to the committed matrix)"
  fi
  git -C "$ROOT" worktree remove --force "$EVID" >/dev/null 2>&1 || rm -rf "$EVID"
else
  log "evidence worktree failed (falling back to the committed matrix)"
fi

# 4. Pick the unit, then pre-build its spec pack so the prompt can carry the excerpt.
PRE_FAMILY="${FORCE_FAMILY:-}"
if [ -z "$PRE_FAMILY" ]; then
  PRE_FAMILY="$(python3 "$ROOT/scripts/loop/tick.py" --run-id "$RUN_ID" "${MATRIX_ARG[@]}" --dry-run \
    | python3 -c 'import json,sys;print(json.load(sys.stdin)["family"])')"
fi
python3 "$ROOT/scripts/manus_spec_pack.py" "$PRE_FAMILY" --out-dir "$OUT/spec-pack" >"$OUT/spec-pack.log" 2>&1 \
  && log "spec pack ready" || log "spec pack generation failed (see spec-pack.log)"

# 5. Select one unit and render its prompt.
python3 "$ROOT/scripts/loop/tick.py" --run-id "$RUN_ID" "${MATRIX_ARG[@]}" \
  ${FORCE_FAMILY:+--force-family "$FORCE_FAMILY"} \
  --spec-pack "$OUT/spec-pack" \
  --minutes "$BUDGET_MINUTES" --worktree "$WT" >"$OUT/tick.json"
FAMILY="$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["family"])' "$OUT/tick.json")"
log "unit: $FAMILY"

# 6. Agent turn. Headless has no browser: visual verification stays a review item.
STATUS="skipped"; AGENT_CODE=0
if [ "$NO_AGENT" != "1" ]; then
  # Read the prompt without command substitution: it contains backticks and quotes.
  IFS= read -r -d '' PROMPT_TEXT <"$OUT/prompt.md" || true
  ATTEMPTS="${AGENT_ATTEMPTS:-2}"
  AGENT_CODE=1
  attempt=1
  while [ "$attempt" -le "$ATTEMPTS" ]; do
    set +e
    ( cd "$WT" && DSHCTL_SENSENOVA_PROXY_KEY="${DSHCTL_SENSENOVA_PROXY_KEY:-local-loopback}" \
        timeout "$((BUDGET_MINUTES * 60))" "$DSH_BIN" --profile headless \
        --patch "$ROOT/scripts/loop/model.patch.yml" "$PROMPT_TEXT" ) >"$OUT/agent.log" 2>&1
    AGENT_CODE=$?
    set -e
    log "agent attempt $attempt exit=$AGENT_CODE"
    [ "$AGENT_CODE" -eq 0 ] && break
    attempt=$((attempt + 1))
  done
  CHANGES="$(git -C "$WT" status --porcelain | wc -l | tr -d ' ')"
  if [ "$AGENT_CODE" -eq 0 ]; then
    STATUS="done"
  elif [ "$CHANGES" -gt 0 ]; then
    # A cut-off turn that still left a passing, coherent change is partial progress,
    # not a failed run: the next run continues from the ledger.
    STATUS="partial"
  else
    STATUS="agent-failed"
  fi
  log "agent exit=$AGENT_CODE changes=$CHANGES status=$STATUS"
fi

# 7. Fast gates on the resulting tree.
: >"$OUT/gates.txt"
gate() {
  local name="$1"; shift
  set +e; ( cd "$WT" && "$@" ) >"$OUT/$name.log" 2>&1; local code=$?
  set -e
  printf '%s %s\n' "$name" "$code" >>"$OUT/gates.txt"
  log "gate $name exit=$code"
}
if [ "$NO_AGENT" != "1" ]; then
  gate check-fast make check-fast
  gate test-demo make test-demo
  if grep -qv ' 0$' "$OUT/gates.txt" 2>/dev/null && [ "$STATUS" = "done" ]; then STATUS="partial"; fi
  if grep -qv ' 0$' "$OUT/gates.txt" 2>/dev/null && [ "$STATUS" = "partial" ]; then STATUS="agent-failed"; fi
fi

# 8. Collect the agent's evidence (it writes inside the worktree, where its sandbox
#    allows writes; reports/ is ignored by git so the diff stays clean).
if [ -d "$WT/reports/fidelity-loop/$RUN_ID" ]; then
  ( cd "$WT/reports/fidelity-loop/$RUN_ID" && tar -cf - . ) | tar -xf - -C "$OUT" 2>/dev/null || true
fi

# 9. Archive the diff against the snapshot baseline.
git -C "$WT" add -A -N >/dev/null 2>&1 || true
git -C "$WT" diff --binary "$BASE_COMMIT" >"$OUT/change.patch" 2>/dev/null || true
git -C "$WT" status --porcelain >"$OUT/changed-files.txt" 2>/dev/null || true

# 10. Record the run in the ledger.
FAMILY="$FAMILY" STATUS="$STATUS" RUN_ID="$RUN_ID" WT="$WT" python3 - "$LOOP/ledger.json" <<'PY'
import json, os, sys
from pathlib import Path
path = Path(sys.argv[1]); run = os.environ['RUN_ID']; family = os.environ['FAMILY']
ledger = json.loads(path.read_text(encoding='utf-8')) if path.exists() else {'schema': 1, 'families': {}, 'runs': []}
rows = ledger.setdefault('runs', [])
for row in rows:
    if row.get('runId') == run:
        row.update({'status': os.environ['STATUS'], 'family': family, 'worktree': os.environ['WT']})
        break
else:
    rows.append({'runId': run, 'family': family, 'status': os.environ['STATUS'], 'worktree': os.environ['WT']})
entry = ledger.setdefault('families', {}).setdefault(family, {'runs': []})
entry.update({'lastStatus': os.environ['STATUS'], 'lastRunId': run})
if run not in entry.setdefault('runs', []):
    entry['runs'].append(run)
path.write_text(json.dumps(ledger, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
PY

REPORT="$OUT/report.md"
[ -f "$REPORT" ] || printf '# %s\n\n未生成报告：agent 状态 %s，见 agent.log。\n' "$FAMILY" "$STATUS" >"$REPORT"
log "archived: $OUT"
printf 'RESULT %s %s %s :: %s\n' "$RUN_ID" "$FAMILY" "$STATUS" "$(grep -m1 '^RESULT ' "$OUT/agent.log" 2>/dev/null || echo '见报告')"
