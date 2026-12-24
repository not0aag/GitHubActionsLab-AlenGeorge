# Multi-platform testing

The original lab ran three parallel jobs that printed system information and wrote OS-specific text files. That proved the runners started. It did not prove the application worked on each operating system.

The upgraded CI matrix runs the same Vitest suite on:

- `ubuntu-latest`, `windows-latest`, `macos-latest`
- Node.js `20` and `22`

`fail-fast: false` keeps the other matrix legs running after one failure, which makes OS-specific bugs easier to see.

## What the matrix is meant to catch

| Pitfall                          | How this project avoids it                                                             | Test that would fail                                                                                            |
| -------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Hard-coded `/` or `\`            | `path.join` and `path.sep`                                                             | [`tests/unit/paths.test.ts`](../tests/unit/paths.test.ts)                                                       |
| Home and temp directories        | `os.homedir()` and `os.tmpdir()`                                                       | JSON store and CLI tests                                                                                        |
| Paths with spaces                | Quoted Node APIs, no shell globbing in the app                                         | [`tests/cross-platform/paths-and-line-endings.test.ts`](../tests/cross-platform/paths-and-line-endings.test.ts) |
| CRLF versus LF                   | Normalize newlines before `JSON.parse` if needed; JSON already accepts CRLF whitespace | Cross-platform CRLF fixture                                                                                     |
| Windows rename-over-existing     | Replace helper falls back when rename cannot overwrite                                 | JSON store persistence tests                                                                                    |
| Shell differences in npm scripts | App scripts are Node programs (`scripts/*.mjs`)                                        | Package smoke test on each OS                                                                                   |
| CLI invocation                   | Tests spawn `process.execPath` with the built `dist/cli/index.js`                      | [`tests/cli/cli.test.ts`](../tests/cli/cli.test.ts)                                                             |

## Runner notes

- Ubuntu jobs use bash by default.
- Windows jobs use PowerShell by default. Workflow steps that need bash set `shell: bash`, which GitHub-hosted Windows runners provide.
- macOS jobs behave like Ubuntu for POSIX paths, but the default shell and filesystem case-sensitivity can still differ.

The package job repeats the OS axis after tests pass. It creates an npm tarball and installs it into a temporary project, then runs `task --help`, `task add`, and `task list`.

## Local equivalent

```bash
npm ci
npm run lint
npm run build
npm test
npm run coverage
node scripts/smoke-cli.mjs
```

The same commands run on Linux, Windows, and macOS because they go through Node rather than OS-specific shell utilities.
