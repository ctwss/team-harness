.PHONY: docs-check test-demo typecheck check-fast build-demo build-demo-after-fast serve-demo verify-smoke verify-demo verify-demo-serial verify-targeted verify-ui verify-changed verify-changed-full visual-preview verify-spec freeze-spec

SUITES ?= chat
VISUAL_SCOPE ?=
BASE ?= HEAD
FULL_BASE ?= origin/main
JOBS ?= 2
FULL_JOBS ?= 3
UI_REPORT ?= ui-iteration/$(shell date -u +%Y%m%dT%H%M%S)/browser.json

docs-check:
	python3 scripts/check_docs.py

test-demo:
	node scripts/test_model.mjs
	node scripts/test_ui_contracts.mjs

typecheck:
	cd apps/desktop && node scripts/typecheck.mjs

check-fast:
	python3 scripts/check_fast.py

build-demo:
	python3 scripts/build_demo.py

build-demo-after-fast: check-fast
	TEAM_BUILD_SKIP_TYPECHECK=1 python3 scripts/build_demo.py

serve-demo:
	python3 scripts/serve_demo.py

verify-targeted: build-demo-after-fast
	python3 scripts/verify_targeted.py $(addprefix --suite ,$(SUITES)) $(if $(VISUAL_SCOPE),--visual-scope $(VISUAL_SCOPE))

verify-spec:
	python3 scripts/spec_freeze.py --verify

freeze-spec:
	python3 scripts/spec_freeze.py --write

visual-preview:
	python3 scripts/visual_diff_preview.py $(if $(ACTUAL),--actual $(ACTUAL)) $(if $(OUT),--out $(OUT))

verify-ui: build-demo-after-fast
	python3 scripts/verify_targeted.py --suite assistant-ui --suite ui-states --suite motion --archive-screenshots --report $(UI_REPORT)

verify-smoke: build-demo-after-fast
	TEAM_VERIFY_PROFILE=smoke python3 scripts/verify_demo.py

verify-demo: build-demo-after-fast
	python3 scripts/verify_full_sharded.py --jobs $(FULL_JOBS)

verify-demo-serial: build-demo-after-fast
	python3 scripts/verify_demo.py

verify-changed:
	python3 scripts/verify_changed.py --base $(BASE) --jobs $(JOBS) --full-jobs $(FULL_JOBS)

verify-changed-full:
	python3 scripts/verify_changed.py --base $(FULL_BASE) --full --jobs $(JOBS) --full-jobs $(FULL_JOBS)

ui-audit:
	python3 scripts/ui_detail_audit.py --client both
	python3 scripts/ui_detail_audit.py --client both --theme dark

focus-audit:
	python3 scripts/focus_audit.py --client both

reflow-audit:
	python3 scripts/reflow_audit.py --client mobile --out reports/summary/reflow-mobile-320.json
	python3 scripts/reflow_audit.py --client desktop --width 640 --height 900 --out reports/summary/reflow-desktop-640.json
