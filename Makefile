# Developer shortcuts. Run `make help` for the list.
.PHONY: help install lint format typecheck test check audit docker run

help: ## Show this help
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F':.*## ' '{printf "  %-10s %s\n", $$1, $$2}'

install: ## Install backend and frontend dependencies
	cd backend && pip install -r requirements-dev.txt
	cd frontend && npm ci

lint: ## Lint and check formatting
	cd backend && ruff check . && ruff format --check .
	cd frontend && npm run lint && npm run format:check

format: ## Format all code
	cd backend && ruff check --fix . && ruff format .
	cd frontend && npm run format

typecheck: ## Static type checks (mypy strict, tsc strict)
	cd backend && mypy app tests
	cd frontend && npm run typecheck

test: ## Run both test suites with coverage gates
	cd backend && pytest --cov
	cd frontend && npm run test:coverage

audit: ## Check dependencies for known vulnerabilities
	cd backend && pip-audit -r requirements.txt
	cd frontend && npm audit --omit=dev

check: lint typecheck test ## Everything CI runs before the build

docker: ## Build the production image
	docker build -t ekosafe .

run: docker ## Build and run the app on http://localhost:8080
	docker run --rm -p 8080:8080 -v ekosafe-data:/app/data ekosafe
