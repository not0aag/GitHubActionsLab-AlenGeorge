import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const threshold = 85;
const summaryPath = join(process.cwd(), 'coverage', 'coverage-summary.json');
const summary = JSON.parse(readFileSync(summaryPath, 'utf8')).total;
const metrics = ['lines', 'statements', 'functions', 'branches'];

const rows = metrics.map((metric) => {
  const pct = Number(summary[metric].pct);
  return { metric, pct, ok: pct >= threshold };
});

const table = [
  '## Coverage gate',
  '',
  '| Metric | Percent | Threshold | Result |',
  '| --- | ---: | ---: | --- |',
  ...rows.map(
    (row) =>
      `| ${row.metric} | ${row.pct}% | ${threshold}% | ${row.ok ? 'pass' : 'fail'} |`,
  ),
  '',
].join('\n');

if (process.env.GITHUB_STEP_SUMMARY) {
  const { appendFileSync } = await import('node:fs');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, table);
} else {
  process.stdout.write(`${table}\n`);
}

const failed = rows.filter((row) => !row.ok);
if (failed.length > 0) {
  console.error(
    `Coverage gate failed: ${failed.map((row) => `${row.metric}=${row.pct}%`).join(', ')}`,
  );
  process.exit(1);
}

console.log('Coverage gate passed.');
