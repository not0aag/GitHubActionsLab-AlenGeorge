import { describe, expect, it } from 'vitest';
import {
  AppError,
  NotFoundError,
  StorageError,
  UsageError,
  ValidationError,
  isAppError,
} from '../../src/domain/errors.js';
import {
  isTaskPriority,
  isTaskSortField,
  isTaskStatus,
} from '../../src/domain/task.js';
import { normalizeDescription } from '../../src/domain/validation.js';
import { JsonFileTaskStore } from '../../src/storage/json-file-store.js';
import { TaskService } from '../../src/service/task-service.js';
import { withTempDir } from '../helpers.js';
import { join } from 'node:path';

describe('errors and public guards', () => {
  it('exposes typed application errors', () => {
    expect(isAppError(new ValidationError('bad'))).toBe(true);
    expect(isAppError(new Error('nope'))).toBe(false);
    expect(new NotFoundError('missing').exitCode).toBe(3);
    expect(new StorageError('disk').code).toBe('STORAGE_ERROR');
    expect(new UsageError('usage').exitCode).toBe(2);
    expect(new AppError('USAGE_ERROR', 'x').name).toBe('AppError');
  });

  it('guards domain enums and description length', () => {
    expect(isTaskStatus('todo')).toBe(true);
    expect(isTaskPriority('urgent')).toBe(true);
    expect(isTaskSortField('dueDate')).toBe(true);
    expect(isTaskSortField('nope')).toBe(false);
    expect(() => normalizeDescription('x'.repeat(2001))).toThrow(/2000/);
  });

  it('retries colliding ids and fails after repeated collisions', async () => {
    await withTempDir('task-ids-', async (dir) => {
      const store = new JsonFileTaskStore(join(dir, 'tasks.json'));
      const colliding = new TaskService(store, { idFactory: () => 'same-id' });
      await colliding.create({ title: 'First' });
      await expect(colliding.create({ title: 'Second' })).rejects.toThrow(
        /unique task id/,
      );
    });
  });
});
