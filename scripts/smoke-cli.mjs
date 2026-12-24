import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    // npm is a .cmd shim on Windows and needs a shell. Node itself does not:
    // shell quoting would strip arguments such as `node -e` scripts.
    shell: command === 'npm' && process.platform === 'win32',
    ...options,
  });
  if (result.error) {
    throw new Error(`${command} ${args.join(' ')} failed: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} failed (${result.status}): ${result.stderr || result.stdout}`,
    );
  }
  return result.stdout;
}

run('npm', ['pack', '--ignore-scripts']);

const packName = readdirSync('.').find((name) => name.endsWith('.tgz'));
if (!packName) {
  throw new Error('npm pack did not produce a .tgz archive');
}

const workdir = mkdtempSync(join(tmpdir(), 'task-smoke-'));
try {
  run('npm', ['init', '-y'], { cwd: workdir });
  run('npm', ['install', join(process.cwd(), packName)], { cwd: workdir });

  const cli = join(workdir, 'node_modules', 'task-tracker', 'dist', 'cli', 'index.js');
  const dataFile = join(workdir, 'data dir', 'tasks.json');
  const node = process.execPath;

  const help = spawnSync(node, [cli, '--help'], { encoding: 'utf8' });
  if (help.status !== 0 || !/task tracker/i.test(help.stdout)) {
    throw new Error(`CLI help smoke test failed: ${help.stderr || help.stdout}`);
  }

  const added = spawnSync(
    node,
    [cli, '--data-file', dataFile, '--json', '--no-color', 'add', 'Smoke task'],
    { encoding: 'utf8' },
  );
  if (added.status !== 0) {
    throw new Error(`CLI add smoke test failed: ${added.stderr}`);
  }

  const listed = spawnSync(node, [cli, '--data-file', dataFile, '--no-color', 'list'], {
    encoding: 'utf8',
  });
  if (listed.status !== 0 || !listed.stdout.includes('Smoke task')) {
    throw new Error(`CLI list smoke test failed: ${listed.stderr || listed.stdout}`);
  }

  console.log(`Smoke-tested ${packName} on ${process.platform}`);
} finally {
  rmSync(workdir, { recursive: true, force: true });
}
