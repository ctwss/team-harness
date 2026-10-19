.PHONY: docs-check test-demo build-demo serve-demo verify-smoke verify-demo

docs-check:
	python3 scripts/check_docs.py

test-demo:
	node scripts/test_model.mjs

build-demo:
	python3 scripts/build_demo.py

serve-demo:
	python3 scripts/serve_demo.py

verify-smoke: build-demo docs-check test-demo
	TEAM_VERIFY_PROFILE=smoke python3 scripts/verify_demo.py

verify-demo: build-demo docs-check test-demo
	python3 scripts/verify_demo.py
