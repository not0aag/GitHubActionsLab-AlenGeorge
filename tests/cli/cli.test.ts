import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { runCli } from '../../src/cli/run.js';
import { withTempDir } from '../helpers.js';

const repoRoot = join(fileURLToPath(new URL('../..', import.meta.url)));
const cliPath = join(repoRoot, 'dist', 'cli', 'index.js');

async function invoke(
  args: string[],
  env: NodeJS.ProcessEnv = {},
): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = '';
  let stderr = '';
  const code = await runCli({
    argv: args,
    env: { ...process.env, NO_COLOR: '1', ...env },
    io: {
      stdout: (text) => {
        stdout += text.endsWith('\n') ? text : `${text}\n`;
      },
      stderr: (text) => {
        stderr += text.endsWith('\n') ? text : `${text}\n`;
      },
    },
  });
  return { code, stdout, stderr };
}

describe('CLI', () => {
  it('adds, lists, completes, and reports stats', async () => {
    await withTempDir('task-cli-', async (dir) => {
      const dataFile = join(dir, 'tasks.json');
      const added = await invoke([
        '--data-file',
        dataFile,
        '--json',
        'add',
        'Ship matrix',
        '--priority',
        'high',
        '--tag',
        'ci',
        '--due',
        '2026-12-31',
      ]);
      expect(added.code).toBe(0);
      const created = JSON.parse(added.stdout) as { id: string; title: string };
      expect(created.title).toBe('Ship matrix');

      const listed = await invoke(['--data-file', dataFile, 'list', '--tag', 'ci']);
      expect(listed.code).toBe(0);
      expect(listed.stdout).toContain('Ship matrix');

      const shown = await invoke([
        '--data-file',
        dataFile,
        'show',
        created.id.slice(0, 8),
      ]);
      expect(shown.stdout).toContain(created.id);

      const started = await invoke([
        '--data-file',
        dataFile,
        '--json',
        'start',
        created.id,
      ]);
      expect(JSON.parse(started.stdout)).toMatchObject({ status: 'in_progress' });

      const done = await invoke(['--data-file', dataFile, 'done', created.id]);
      expect(done.stdout).toContain('done');

      const stats = await invoke(['--data-file', dataFile, '--json', 'stats']);
      expect(JSON.parse(stats.stdout)).toMatchObject({ total: 1, completed: 1 });

      const removed = await invoke(['--data-file', dataFile, 'remove', created.id]);
      expect(removed.stdout).toContain('Removed');
    });
  });

  it('returns usage and not-found exit codes', async () => {
    await withTempDir('task-cli-errors-', async (dir) => {
      const dataFile = join(dir, 'tasks.json');
      const missingTitle = await invoke(['--data-file', dataFile, 'add']);
      expect(missingTitle.code).toBe(2);

      const invalid = await invoke([
        '--data-file',
        dataFile,
        'add',
        'Bad priority',
        '--priority',
        'soon',
      ]);
      expect(invalid.code).toBe(2);

      const missing = await invoke(['--data-file', dataFile, 'done', 'nope']);
      expect(missing.code).toBe(3);
      expect(missing.stderr).toMatch(/No task found/);
    });
  });

  it('prints help without failing', async () => {
    const help = await invoke(['--help']);
    expect(help.code).toBe(0);
    expect(help.stdout).toMatch(/task tracker/i);
  });

  it('spawns the built binary when dist is present', async () => {
    if (!existsSync(cliPath)) {
      throw new Error('CLI binary is missing. Run npm run build before npm test.');
    }

    await withTempDir('task-bin-', async (dir) => {
      const dataFile = join(dir, 'store with spaces', 'tasks.json');
      const added = spawnSync(
        process.execPath,
        [
          cliPath,
          '--data-file',
          dataFile,
          '--json',
          '--no-color',
          'add',
          'Binary task',
        ],
        { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } },
      );
      expect(added.status).toBe(0);
      const created = JSON.parse(added.stdout) as { id: string };

      const listed = spawnSync(
        process.execPath,
        [cliPath, '--data-file', dataFile, '--no-color', 'list'],
        { encoding: 'utf8' },
      );
      expect(listed.status).toBe(0);
      expect(listed.stdout).toContain('Binary task');
      expect(created.id).toBeTruthy();
    });
  });
});
