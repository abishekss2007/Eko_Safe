# Contributing to EkoSafe

Thanks for helping families breathe safer air. This guide covers setup and the checks every change must pass.

## Setup

```bash
make install                 # backend (pip) and frontend (npm) dependencies
pip install pre-commit && pre-commit install   # optional: run checks on every commit
```

Run the app with `make run` (Docker) or see [Run it yourself](README.md#run-it-yourself).

## Checks

`make check` runs everything CI runs before the build:

| Check | Backend | Frontend |
|---|---|---|
| Lint | `ruff check` (pycodestyle, pyflakes, bugbear, bandit, pydocstyle, complexity and more) | ESLint (typescript-eslint strict, jsx-a11y strict, react-hooks) |
| Format | `ruff format` | Prettier |
| Types | mypy `--strict` | TypeScript `strict` |
| Tests | pytest, coverage gate 85% | Vitest + Testing Library + axe, coverage gate |

## Conventions

- **Code calculates, Gemini explains.** Risk levels, plans and rankings come from the pure functions in
  `backend/app/engines/`. Gemini only words verified numbers; `services/narrator.py` rejects anything else.
- Every constant lives in `backend/app/data/assumptions.json` with its source.
- Public Python modules, classes and functions have docstrings (Google style); exported TypeScript has JSDoc.
- New UI must pass the axe checks in the tests and work by keyboard and screen reader.
- Never send names, phone numbers or e-mails to the AI.
- Keep commits small and messages in the imperative mood ("Add commute CO2 card").
