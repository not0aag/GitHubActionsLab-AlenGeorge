const repo = process.env.GITHUB_REPOSITORY;
const token = process.env.GITHUB_TOKEN;
const base = process.env.BASE_SHA;
const head = process.env.HEAD_SHA;
const output = process.env.GITHUB_OUTPUT;
const summary = process.env.GITHUB_STEP_SUMMARY;

if (!repo || !token || !base || !head) {
  console.error('Missing GITHUB_REPOSITORY, GITHUB_TOKEN, BASE_SHA, or HEAD_SHA.');
  process.exit(1);
}

const url = `https://api.github.com/repos/${repo}/dependency-graph/compare/${base}...${head}`;
const response = await fetch(url, {
  headers: {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'task-tracker-dependency-review',
  },
});

async function writeOutput(available) {
  const line = `available=${available}\n`;
  if (output) {
    const { appendFileSync } = await import('node:fs');
    appendFileSync(output, line);
  } else {
    process.stdout.write(line);
  }
}

if (response.status === 200) {
  await writeOutput('true');
  console.log('Dependency graph API is available.');
  process.exit(0);
}

if (response.status === 403 || response.status === 404) {
  await writeOutput('false');
  const message = [
    '## Dependency review',
    '',
    `The Dependency Graph API returned HTTP ${response.status}.`,
    'This usually means Dependency graph is disabled for the repository.',
    'Enable **Settings → Code security → Dependency graph**, then re-run this job.',
    '',
    '`npm audit` still ran as a separate security gate.',
    '',
  ].join('\n');
  if (summary) {
    const { appendFileSync } = await import('node:fs');
    appendFileSync(summary, message);
  }
  console.log(
    `Dependency graph API unavailable (HTTP ${response.status}); skipping dependency review.`,
  );
  process.exit(0);
}

const body = await response.text();
console.error(`Unexpected dependency graph status ${response.status}: ${body}`);
process.exit(1);
