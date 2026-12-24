import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TaskService } from '../src/service/task-service.js';
import { MemoryTaskStore } from '../src/storage/memory-store.js';
import type { Task } from '../src/domain/task.js';

export function createMemoryService(
  now = new Date('2026-06-15T12:00:00.000Z'),
  ids: string[] = [],
): TaskService {
  let index = 0;
  return new TaskService(new MemoryTaskStore(), {
    clock: () => now,
    idFactory: () => ids[index++] ?? `id-${index}`,
  });
}

export async function withTempDir<T>(
  prefix: string,
  fn: (dir: string) => Promise<T>,
): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  try {
    return await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export function sampleTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    title: 'Sample',
    description: '',
    status: 'todo',
    priority: 'medium',
    tags: [],
    dueDate: null,
    createdAt: '2026-06-01T00:00:00.000Z',
    updatedAt: '2026-06-01T00:00:00.000Z',
    completedAt: null,
    ...overrides,
  };
}
