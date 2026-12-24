# Task Tracker CI/CD Reference

[![CI](https://github.com/not0aag/GitHubActionsLab-AlenGeorge/actions/workflows/ci.yml/badge.svg)](https://github.com/not0aag/GitHubActionsLab-AlenGeorge/actions/workflows/ci.yml)
[![Security](https://github.com/not0aag/GitHubActionsLab-AlenGeorge/actions/workflows/security.yml/badge.svg)](https://github.com/not0aag/GitHubActionsLab-AlenGeorge/actions/workflows/security.yml)
[![Release](https://github.com/not0aag/GitHubActionsLab-AlenGeorge/actions/workflows/release.yml/badge.svg)](https://github.com/not0aag/GitHubActionsLab-AlenGeorge/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A showcase GitHub Actions repository built around a real TypeScript/Node task tracker. It started as a three-workflow lab and now demonstrates production CI/CD on application code that actually compiles, tests, and ships.

The original lab files are preserved in [`docs/lab-originals/`](docs/lab-originals/).

## Features

- Typed task library: create, list, filter, complete, and summarize tasks
- JSON persistence with a memory store for tests
- Cross-platform CLI (`task`) with `--json`, `--data-file`, and `NO_COLOR` support
- Vitest suite covering the library, CLI, paths, and CRLF fixtures
- Multi-stage GitHub Actions pipelines for lint, build, matrix tests, coverage, packaging, security, and releases

## Quick start

```bash
git clone https://github.com/not0aag/GitHubActionsLab-AlenGeorge.git
cd GitHubActionsLab-AlenGeorge
npm ci
npm run build
node dist/cli/index.js add "Write CI docs" --priority high --tag docs --due 2026-12-31
node dist/cli/index.js list
node dist/cli/index.js stats
```

Node.js 20 or 22 is required.

## CLI reference

| Command            | Description                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `task add <title>` | Create a task (`--priority`, `--tag`, `--due`, `--description`)                            |
| `task list`        | List tasks (`--status`, `--priority`, `--tag`, `--overdue`, `--search`, `--sort`, `--dir`) |
| `task show <id>`   | Show one task by id or unique prefix                                                       |
| `task start <id>`  | Mark a task in progress                                                                    |
| `task done <id>`   | Mark a task complete                                                                       |
| `task remove <id>` | Delete a task                                                                              |
| `task stats`       | Show counts by status and priority, plus overdue tasks                                     |

Global flags: `--data-file <path>`, `--json`, `--no-color`.

The default store is `~/.task-tracker/tasks.json`. Override it with `--data-file` or `TASK_TRACKER_DATA`.

## Application architecture

```
src/domain      Task model, validation, typed errors
src/storage     Memory and JSON file stores
src/service     TaskService, filters, sorting, statistics
src/cli         Commander-based CLI and formatters
```

See [`docs/architecture.md`](docs/architecture.md) for module-level detail.

## CI/CD architecture

```mermaid
flowchart LR
  lint[lint] --> build[build]
  build --> test["test matrix<br/>3 OS x Node 20/22"]
  test --> coverage[coverage-gate]
  coverage --> pack[package + smoke]
  pack --> gate[ci-success]
```

| Workflow              | Trigger           | Jobs                                                       | Purpose                        |
| --------------------- | ----------------- | ---------------------------------------------------------- | ------------------------------ |
| `ci.yml`              | Push/PR to `main` | lint → build → test → coverage-gate → package → ci-success | Main quality pipeline          |
| `security.yml`        | Push/PR, weekly   | audit, dependency-review, CodeQL, Scorecard                | Supply-chain and code scanning |
| `env-and-secrets.yml` | Manual            | scopes, OIDC, staging, production                          | Safe env/secrets demonstration |
| `release.yml`         | `v*.*.*` tags     | verify, lint, reusable test matrix, GitHub Release         | Versioned releases             |
| `docs.yml`            | Push/PR to `main` | build site, optional Pages deploy                          | Demo documentation site        |
| `reusable-test.yml`   | Called by release | matrix test job                                            | Shared test workflow           |

### Lab themes, upgraded

1. **Job dependencies.** `ci.yml` still chains jobs with `needs`, but each stage runs real tools instead of `echo` and `sleep`.
2. **Environment variables and secrets.** The demo still shows workflow, job, and step scopes. It never prints secret values, and timestamps are computed in `run` steps instead of unevaluated `env:` expressions.
3. **Multi-platform testing.** The matrix now runs the same tests on Ubuntu, Windows, and macOS.

Further reading:

- [`docs/workflows.md`](docs/workflows.md)
- [`docs/env-and-secrets.md`](docs/env-and-secrets.md)
- [`docs/multi-platform.md`](docs/multi-platform.md)
- [`docs/lab-originals/NOTES.md`](docs/lab-originals/NOTES.md)

## Development

```bash
npm ci
npm run lint
npm run coverage
node scripts/smoke-cli.mjs
```

Coverage must stay at or above 85% for lines, statements, functions, and branches.

## Release

```bash
git tag v1.0.0
git push origin v1.0.0
```

The release workflow verifies the tag, reruns tests, and publishes a GitHub Release with the npm tarball, compiled `dist` archive, and SHA-256 checksums.

## License

[MIT](LICENSE) © 2026 Alen George
