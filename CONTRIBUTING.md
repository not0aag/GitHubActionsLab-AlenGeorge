# Contributing

## Setup

```bash
nvm use
npm ci
npm run lint
npm test
```

Node.js 20 or 22 is required. The repository pins Node 22 in `.nvmrc`.

## Pull requests

- Use a conventional title such as `feat: add overdue filter` or `ci: pin CodeQL`.
- Keep workflow permissions least-privilege and pin third-party actions to commit SHAs.
- Do not commit secrets, `.env` files, `dist/`, or `coverage/`.
- Add or update tests for behavior changes. Coverage must stay at or above 85%.

## Local checks

```bash
npm run lint
npm run coverage
node scripts/smoke-cli.mjs
```

CI repeats those checks on Ubuntu, Windows, and macOS.
