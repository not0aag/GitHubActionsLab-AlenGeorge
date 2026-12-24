import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { JsonFileTaskStore } from '../../src/storage/json-file-store.js';
import { parseTaskFile, serializeTaskFile } from '../../src/storage/serialize.js';
import { TaskService } from '../../src/service/task-service.js';
import { sampleTask, withTempDir } from '../helpers.js';

describe('cross-platform paths and line endings', () => {
  it('persists tasks under nested directories that contain spaces', async () => {
    await withTempDir('task platform ', async (dir) => {
      const nested = join(dir, 'data dir', 'store');
      await mkdir(nested, { recursive: true });
      const filePath = join(nested, 'tasks.json');
      expect(filePath.includes(sep) || filePath.includes('/')).toBe(true);

      const service = new TaskService(new JsonFileTaskStore(filePath));
      const created = await service.create({ title: 'Cross platform', tags: ['os'] });
      const loaded = await service.get(created.id);
      expect(loaded.title).toBe('Cross platform');

      const raw = await readFile(filePath, 'utf8');
      expect(raw.endsWith('\n')).toBe(true);
      expect(parseTaskFile(raw)[0]?.id).toBe(created.id);
    });
  });

  it('reads task files written with Windows CRLF line endings', async () => {
    await withTempDir('task-crlf-', async (dir) => {
      const filePath = join(dir, 'tasks.json');
      const crlf = serializeTaskFile([sampleTask({ title: 'CRLF task' })]).replace(
        /\n/g,
        '\r\n',
      );
      await writeFile(filePath, crlf, 'utf8');

      const store = new JsonFileTaskStore(filePath);
      const tasks = await store.load();
      expect(tasks[0]?.title).toBe('CRLF task');
    });
  });
});
