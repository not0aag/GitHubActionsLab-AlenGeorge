import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { StorageError } from '../../src/domain/errors.js';
import { JsonFileTaskStore } from '../../src/storage/json-file-store.js';
import { MemoryTaskStore } from '../../src/storage/memory-store.js';
import { parseTaskFile, serializeTaskFile } from '../../src/storage/serialize.js';
import { sampleTask, withTempDir } from '../helpers.js';

describe('storage', () => {
  it('round-trips tasks in memory without sharing references', async () => {
    const store = new MemoryTaskStore([sampleTask({ tags: ['ci'] })]);
    const loaded = await store.load();
    loaded[0]!.title = 'mutated';
    loaded[0]!.tags.push('mutated');
    const again = await store.load();
    expect(again[0]?.title).toBe('Sample');
    expect(again[0]?.tags).toEqual(['ci']);
  });

  it('creates missing JSON files as empty stores and persists tasks', async () => {
    await withTempDir('task-store-', async (dir) => {
      const filePath = join(dir, 'nested', 'tasks.json');
      const store = new JsonFileTaskStore(filePath);
      expect(await store.load()).toEqual([]);

      const task = sampleTask({ title: 'Persisted' });
      await store.save([task]);
      expect(await store.load()).toEqual([task]);

      await store.save([sampleTask({ title: 'Updated' })]);
      expect((await store.load())[0]?.title).toBe('Updated');
    });
  });

  it('parses CRLF JSON and legacy array files', () => {
    const payload = serializeTaskFile([sampleTask()]).replace(/\n/g, '\r\n');
    expect(parseTaskFile(payload)).toHaveLength(1);
    expect(parseTaskFile(JSON.stringify([sampleTask()]))).toHaveLength(1);
    expect(parseTaskFile('')).toEqual([]);
  });

  it('rejects corrupt task files', async () => {
    expect(() => parseTaskFile('{')).toThrow(StorageError);
    expect(() => parseTaskFile('{"nope":true}')).toThrow(/task array/);
    expect(() => parseTaskFile('[{"id":1}]')).toThrow(/valid id/);

    await withTempDir('task-corrupt-', async (dir) => {
      const filePath = join(dir, 'tasks.json');
      await writeFile(filePath, '{bad', 'utf8');
      const store = new JsonFileTaskStore(filePath);
      await expect(store.load()).rejects.toBeInstanceOf(StorageError);
    });
  });
});
