# Workflows

This repository uses GitHub Actions as the CI/CD system for the task-tracker app. Every live workflow sets least-privilege `permissions`, pins actions to commit SHAs, and avoids secrets beyond `GITHUB_TOKEN` unless a maintainer opts into npm publishing.

## Pipeline overview

```mermaid
flowchart TD
  trigger[Push / pull request / manual] --> lint[lint]
  lint --> build[build]
  build --> test[test matrix OS x Node]
  test --> coverage[coverage-gate]
  coverage --> pack[package + CLI smoke]
  pack --> success[ci-success]
  trigger --> security[security.yml]
  trigger --> docs[docs.yml]
  tag[v*.*.* tag] --> release[release.yml]
  manual[workflow_dispatch] --> envdemo[env-and-secrets.yml]
```

## Workflow catalog

| Workflow                                                          | Trigger                           | Purpose                                                           |
| ----------------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------- |
| [`ci.yml`](../.github/workflows/ci.yml)                           | Push/PR to `main`, manual         | Lint, build, multi-OS tests, coverage gate, package smoke test    |
| [`security.yml`](../.github/workflows/security.yml)               | Push/PR to `main`, weekly, manual | `npm audit`, dependency review, CodeQL, OpenSSF Scorecard         |
| [`env-and-secrets.yml`](../.github/workflows/env-and-secrets.yml) | Manual                            | Env scopes, safe secret checks, Environments, OIDC                |
| [`release.yml`](../.github/workflows/release.yml)                 | Tags matching `v*.*.*`            | Verify version, reuse the test workflow, publish a GitHub Release |
| [`reusable-test.yml`](../.github/workflows/reusable-test.yml)     | Called by `release.yml`           | Shared test job for OS/Node combinations                          |
| [`docs.yml`](../.github/workflows/docs.yml)                       | Push/PR to `main`, manual         | Build the demo site; deploy Pages when enabled                    |
| [`pr-title.yml`](../.github/workflows/pr-title.yml)               | Pull requests                     | Require a conventional PR title                                   |
| [`labeler.yml`](../.github/workflows/labeler.yml)                 | Pull requests                     | Apply `app`, `ci`, and `docs` labels                              |

## CI job chain

`ci.yml` is the successor to the original job-dependency lab:

1. **lint** — ESLint, Prettier, and `tsc --noEmit`
2. **build** — `npm ci` with the npm cache, compile `dist/`, upload the artifact
3. **test** — download `dist`, run Vitest on Ubuntu, Windows, and macOS with Node 20 and 22
4. **coverage-gate** — download the Ubuntu/Node 22 coverage report and fail under 85%
5. **package** — `npm pack` and smoke-test the CLI on each OS
6. **ci-success** — fail if any required upstream job did not succeed

`concurrency` cancels outdated runs on the same ref. Each job has a timeout.

## Caching, artifacts, and summaries

- The composite action [`.github/actions/setup-node-deps`](../.github/actions/setup-node-deps/action.yml) installs Node, restores the npm cache, and runs `npm ci`.
- Build output, coverage, the npm tarball, and preview bundles are uploaded as artifacts.
- Lint, build, coverage, and the final CI gate write Markdown to `$GITHUB_STEP_SUMMARY`.

## Reuse

Two DRY mechanisms are in place:

- **Composite action** for Node setup and install, used by CI, security, and release jobs.
- **Reusable workflow** `reusable-test.yml`, called from the release pipeline with a matrix of operating systems and Node versions.

## Security automation

`security.yml` fails the build on high-severity `npm audit` findings, reviews dependency diffs on pull requests, and uploads CodeQL results. Dependabot opens weekly npm and GitHub Actions updates. Dependency review needs the repository Dependency graph. If that API is unavailable, the job records a summary and leaves `npm audit` as the active gate.

## Releases

Pushing a tag such as `v1.0.0` starts `release.yml`. The workflow checks that the tag matches `package.json`, reruns lint and the reusable test matrix, packs the library, writes SHA-256 checksums, attests provenance, and creates a GitHub Release. npm publish runs only when `NPM_TOKEN` is configured. The container image is pushed to GHCR with `GITHUB_TOKEN`.
