import { StorageError } from '../domain/errors.js';
import { assertTaskShape } from '../domain/validation.js';
import type { Task } from '../domain/task.js';

export interface TaskFile {
  version: 1;
  tasks: Task[];
}

export function normalizeNewlines(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
}

export function parseTaskFile(raw: string): Task[] {
  const normalized = normalizeNewlines(raw).trim();
  if (normalized.length === 0) {
    return [];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(normalized) as unknown;
  } catch {
    throw new StorageError('Task file is not valid JSON.');
  }

  const tasks = extractTasks(parsed);
  return tasks.map((task, index) => assertTaskShape(task, index));
}

export function serializeTaskFile(tasks: Task[]): string {
  const payload: TaskFile = { version: 1, tasks };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

function extractTasks(parsed: unknown): unknown[] {
  if (Array.isArray(parsed)) {
    return parsed;
  }

  if (typeof parsed === 'object' && parsed !== null && 'tasks' in parsed) {
    const tasks = (parsed as { tasks: unknown }).tasks;
    if (Array.isArray(tasks)) {
      return tasks;
    }
  }

  throw new StorageError('Task file must contain a task array.');
}
