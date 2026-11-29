# Security policy

## Reporting a vulnerability

Please report security issues privately through GitHub's
[private vulnerability reporting](https://github.com/abishekss2007/Eko_Safe/security/advisories/new)
rather than a public issue. You can expect an acknowledgement within 72 hours and a fix or
mitigation plan within 14 days for confirmed issues.

## Supported versions

Only the `main` branch, which is what https://ekosafe.vercel.app runs, receives fixes.

## How EkoSafe protects users

| Area | Control |
|---|---|
| Secrets | Read only from environment variables (`SecretStr`), never logged or returned; `.env` is git-ignored. |
| Input | Strict Pydantic bounds on every field; unknown fields are rejected; 16 KB request body cap. |
| Accounts | scrypt password hashes with constant-time comparison and a dummy hash for unknown e-mails; 256-bit session tokens stored only as SHA-256; `HttpOnly`, `Secure`, `SameSite=Strict` cookie. |
| Abuse | Per-IP rate limits, per-e-mail login lockout, sign-up and AI call budgets, bounded concurrent hashing. |
| Browser | Strict Content-Security-Policy (no inline scripts), HSTS, `X-Frame-Options: DENY`, `nosniff`, same-origin checks on writes. |
| Privacy | Family names, phone numbers and e-mails never reach the AI: members are sent as `Member_N` codes and free text is scrubbed. |
| AI output | Rendered only as text nodes; any number not present in the verified data is rejected and replaced by rule-based text. |
| Database | Row Level Security on every table; the API connects as a dedicated table-owner role. |
| Supply chain | Pinned frontend dependencies, Dependabot updates, `pip-audit` and `npm audit` in CI, CodeQL scanning. |
