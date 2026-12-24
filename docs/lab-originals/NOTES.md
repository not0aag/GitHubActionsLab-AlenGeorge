# Original lab artifacts

This directory preserves the November 2, 2025 GitHub Actions Lab #4 submission by Alen George (student ID 991716469). The live repository now runs a real TypeScript application and production-style pipelines. These files remain as teaching references.

## Files

| File | Original role |
| --- | --- |
| `dependent-jobs.yml` | Workflow 1: simulated `build` → `test` → `deploy` using `needs` |
| `env-and-secrets.yml` | Workflow 2: workflow/job/step env scopes and secret reads |
| `multi-platform.yml` | Workflow 3: parallel Ubuntu, Windows, and macOS jobs |
| `README.md` | Original plain-text lab report |
| `test-file.txt` | Leftover artifact from a multi-platform run |

## What changed

### Workflow 1 → `ci.yml`

The original jobs only echoed messages and slept. The upgraded CI pipeline still uses `needs`, but each stage does real work: lint, compile TypeScript, test on a matrix, enforce coverage, pack the CLI, and publish a summary gate.

### Workflow 2 → `env-and-secrets.yml`

The teaching goals are unchanged: show workflow, job, and step scopes, and read secrets. Two defects from the lab version are fixed:

1. **Secrets were echoed.** GitHub masks exact secret values, but printing them is still unsafe. The upgraded workflow checks presence with `[ -n "$VAR" ]` and logs only `is set` / `is not set`.
2. **`STEP_TIMESTAMP: $(date ...)` never ran.** Values in `env:` are literal strings, so the lab printed the unevaluated `$(date ...)` text. The upgraded workflow computes the timestamp in a `run` step and writes it to `$GITHUB_ENV`.

The upgraded workflow also demonstrates repository variables (`vars.*`), GitHub Environments, and OIDC (`id-token: write`) as a replacement for long-lived cloud keys.

### Workflow 3 → matrix in `ci.yml`

The original workflow ran three OS-specific scripts that wrote hello-world files. The upgraded CI matrix runs the same test suite on Ubuntu, Windows, and macOS against Node 20 and 22. Cross-platform tests cover `path.join`, directories with spaces, and CRLF JSON files.

`test-file.txt` was removed from the repository root and archived here.
