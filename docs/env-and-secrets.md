# Environment variables, secrets, and environments

The original lab workflow demonstrated three useful ideas and two unsafe or broken details. The live [`env-and-secrets.yml`](../.github/workflows/env-and-secrets.yml) workflow keeps the ideas and fixes the defects.

## Scopes

GitHub Actions resolves `env` from the outside in:

| Scope    | Where it is defined | Visible to         |
| -------- | ------------------- | ------------------ |
| Workflow | Top-level `env:`    | Every job and step |
| Job      | `jobs.<id>.env`     | Steps in that job  |
| Step     | `steps[*].env`      | That step only     |

A step can override a job or workflow value of the same name. After the step ends, the override disappears.

The demo workflow prints workflow-level `APP_NAME` and `DEFAULT_REGION`, job-level `JOB_SCOPE_NAME`, and step-level `DEPLOYMENT_STAGE`. A later step asserts that `DEPLOYMENT_STAGE` is empty.

## Why `$(date)` failed in the lab

This lab snippet looks like shell, but it is not:

```yaml
env:
  STEP_TIMESTAMP: $(date +%Y-%m-%d_%H-%M-%S)
```

`env` values are literal. GitHub does not run command substitution there, so the timestamp never appeared. Compute dynamic values in a `run` step and export them:

```bash
stamp="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "STEP_TIMESTAMP=${stamp}" >> "$GITHUB_ENV"
```

`$GITHUB_ENV` makes the value available to later steps in the same job. Step outputs (`$GITHUB_OUTPUT`) are the better choice when only a later step needs the value.

## Secrets

Store credentials in **Settings → Secrets and variables → Actions**. Reference them as `${{ secrets.NAME }}` and copy them into a step `env` block before using them in shell.

Do not echo secret values. Masking is a last line of defense, not a guarantee:

- Transformed values may not match the mask.
- A secret can leak through debug output, artifacts, or error messages.

The safe check used in this repository is:

```bash
if [ -n "$DEMO_TOKEN" ]; then
  echo "DEMO_TOKEN is set"
else
  echo "DEMO_TOKEN is not set"
fi
```

Optional secrets used by the demos:

| Secret                                        | Used by                         | Required for CI? |
| --------------------------------------------- | ------------------------------- | ---------------- |
| `DEMO_TOKEN`                                  | env/secrets demo                | No               |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | Presence check only             | No               |
| `NPM_TOKEN`                                   | Optional npm publish on release | No               |
| `GITHUB_TOKEN`                                | Provided automatically          | Yes, built-in    |

## Variables versus secrets

Use **variables** (`vars.NAME`) for non-sensitive configuration such as `DEMO_BANNER`, `STAGING_URL`, or `ENABLE_GITHUB_PAGES`. Use **secrets** for credentials. Variables are visible in logs; secrets are masked.

## Environments

The demo workflow deploys to GitHub Environments named `staging` and `production`. Environments can require reviewers, restrict branches, and hold environment-specific secrets or variables. The deploy jobs in this repository are dry runs: they build a preview bundle and upload it as an artifact.

## OIDC

Long-lived cloud keys are hard to rotate and easy to leak. With `permissions: id-token: write`, a job can request a short-lived OIDC token from GitHub and exchange it with a cloud provider that trusts this repository. The demo requests a token, masks it, and prints only selected claims (`iss`, `aud`, `sub`, `repository`, `ref`, `sha`).

## GitHub Pages

[`docs.yml`](../.github/workflows/docs.yml) always builds the static demo site. Deployment runs only on `main` when the repository variable `ENABLE_GITHUB_PAGES` is `true`, so forks and default setups stay green without extra configuration.
