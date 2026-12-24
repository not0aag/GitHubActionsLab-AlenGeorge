import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { shouldUseColor } from '../../src/cli/colors.js';
import { runCli } from '../../src/cli/run.js';
import { ValidationError } from '../../src/domain/errors.js';
import { assertTaskShape } from '../../src/domain/validation.js';
import { sortTasks } from '../../src/service/sort.js';
import { JsonFileTaskStore } from '../../src/storage/json-file-store.js';
import { parseTaskFile } from '../../src/storage/serialize.js';
import { sampleTask, withTempDir } from '../helpers.js';

async function invoke(args: string[], env: NodeJS.ProcessEnv = {}) {
  let stdout = '';
  let stderr = '';
  const code = await runCli({
    argv: args,
    env: { NO_COLOR: '1', ...env },
    io: {
      stdout: (text) => {
        stdout += text;
      },
      stderr: (text) => {
        stderr += text;
      },
    },
  });
  return { code, stdout, stderr };
}

describe('additional branch coverage', () => {
  it('covers remaining color decision branches', () => {
    expect(shouldUseColor({ env: { FORCE_COLOR: '0' }, isTTY: false })).toBe(false);
    expect(shouldUseColor({ env: {}, isTTY: true })).toBe(true);
    expect(shouldUseColor({ env: {} })).toBe(Boolean(process.stdout.isTTY));
  });

  it('sorts undated tasks after dated ones and breaks ties by id', () => {
    const tasks = [
      sampleTask({ id: 'b', title: 'Same', dueDate: null }),
      sampleTask({ id: 'a', title: 'Same', dueDate: null }),
      sampleTask({ id: 'c', title: 'Dated', dueDate: '2026-01-01' }),
    ];
    expect(
      sortTasks(tasks, { sortBy: 'dueDate', sortDir: 'asc' }).map((t) => t.id),
    ).toEqual(['c', 'a', 'b']);
    expect(
      sortTasks(tasks, { sortBy: 'title', sortDir: 'asc' }).map((t) => t.id),
    ).toEqual(['c', 'a', 'b']);
  });

  it('rejects incomplete stored task records', () => {
    const base = sampleTask();
    expect(() => assertTaskShape(null, 0)).toThrow(ValidationError);
    expect(() => assertTaskShape({ ...base, title: 1 }, 0)).toThrow(/title/);
    expect(() => assertTaskShape({ ...base, description: 1 }, 0)).toThrow(
      /description/,
    );
    expect(() => assertTaskShape({ ...base, status: 'nope' }, 0)).toThrow(/status/);
    expect(() => assertTaskShape({ ...base, priority: 'nope' }, 0)).toThrow(/priority/);
    expect(() => assertTaskShape({ ...base, tags: [1] }, 0)).toThrow(/tags/);
    expect(() => assertTaskShape({ ...base, dueDate: 1 }, 0)).toThrow(/due date/);
    expect(() => assertTaskShape({ ...base, createdAt: 1 }, 0)).toThrow(/timestamps/);
    expect(() => assertTaskShape({ ...base, completedAt: 1 }, 0)).toThrow(
      /completedAt/,
    );
    expect(() => parseTaskFile('\uFEFF{"tasks":{}}')).toThrow(/task array/);
  });

  it('surfaces filesystem errors from the JSON store', async () => {
    await withTempDir('task-fs-errors-', async (dir) => {
      const directoryPath = join(dir, 'as-directory');
      await mkdir(directoryPath);
      const reader = new JsonFileTaskStore(directoryPath);
      await expect(reader.load()).rejects.toThrow(/Unable to read task file/);

      const blocker = join(dir, 'not-a-dir');
      await writeFile(blocker, 'file', 'utf8');
      const writer = new JsonFileTaskStore(join(blocker, 'tasks.json'));
      await expect(writer.save([sampleTask()])).rejects.toThrow(
        /Unable to write task file/,
      );
    });
  });

  it('exercises remaining CLI filters, env data path, and usage errors', async () => {
    await withTempDir('task-cli-more-', async (dir) => {
      const dataFile = join(dir, 'tasks.json');
      await invoke(
        [
          '--data-file',
          dataFile,
          'add',
          'Overdue item',
          '--description',
          'late',
          '--due',
          '2020-01-01',
          '--priority',
          'low',
          '--tag',
          'ops',
        ],
        {},
      );
      await invoke([
        '--data-file',
        dataFile,
        'add',
        'Later item',
        '--due',
        '2099-01-01',
      ]);

      const filtered = await invoke([
        '--data-file',
        dataFile,
        'list',
        '--status',
        'todo',
        '--priority',
        'low',
        '--tag',
        'ops',
        '--overdue',
        '--search',
        'late',
        '--sort',
        'dueDate',
        '--dir',
        'asc',
      ]);
      expect(filtered.code).toBe(0);
      expect(filtered.stdout).toContain('Overdue item');

      const empty = await invoke(['--data-file', join(dir, 'missing.json'), 'list']);
      expect(empty.stdout).toContain('No tasks found.');

      const stats = await invoke(['--data-file', dataFile, 'stats']);
      expect(stats.stdout).toContain('Task statistics');

      const version = await invoke(['--version']);
      expect(version.code).toBe(0);

      const badStatus = await invoke([
        '--data-file',
        dataFile,
        'list',
        '--status',
        'blocked',
      ]);
      expect(badStatus.code).toBe(2);
      const badPriority = await invoke([
        '--data-file',
        dataFile,
        'list',
        '--priority',
        'soon',
      ]);
      expect(badPriority.code).toBe(2);
      const badSort = await invoke([
        '--data-file',
        dataFile,
        'list',
        '--sort',
        'owner',
      ]);
      expect(badSort.code).toBe(2);
      const badDir = await invoke([
        '--data-file',
        dataFile,
        'list',
        '--dir',
        'sideways',
      ]);
      expect(badDir.code).toBe(2);

      const viaEnv = await invoke(['--json', 'list'], { TASK_TRACKER_DATA: dataFile });
      expect(viaEnv.code).toBe(0);
      expect(viaEnv.stdout).toContain('Overdue item');
    });
  });
});
