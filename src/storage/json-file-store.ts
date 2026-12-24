import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { StorageError } from '../domain/errors.js';
import type { Task } from '../domain/task.js';
import { parseTaskFile, serializeTaskFile } from './serialize.js';
import type { TaskStore } from './types.js';

export class JsonFileTaskStore implements TaskStore {
  readonly filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  async load(): Promise<Task[]> {
    try {
      const raw = await readFile(this.filePath, 'utf8');
      return parseTaskFile(raw);
    } catch (error) {
      if (isNotFound(error)) {
        return [];
      }
      if (error instanceof StorageError) {
        throw error;
      }
      throw new StorageError(
        `Unable to read task file at ${this.filePath}: ${errorMessage(error)}`,
      );
    }
  }

  async save(tasks: Task[]): Promise<void> {
    const directory = dirname(this.filePath);
    const tempPath = `${this.filePath}.${process.pid}.tmp`;
    const payload = serializeTaskFile(tasks);

    try {
      await mkdir(directory, { recursive: true });
      await writeFile(tempPath, payload, 'utf8');
      await replaceFile(tempPath, this.filePath);
    } catch (error) {
      await unlink(tempPath).catch(() => undefined);
      throw new StorageError(
        `Unable to write task file at ${this.filePath}: ${errorMessage(error)}`,
      );
    }
  }
}

async function replaceFile(tempPath: string, targetPath: string): Promise<void> {
  try {
    await rename(tempPath, targetPath);
  } catch (error) {
    if (!isNotFound(error) && !isReplaceConflict(error)) {
      throw error;
    }
    // Windows cannot always rename over an existing file.
    await unlink(targetPath).catch(() => undefined);
    await rename(tempPath, targetPath);
  }
}

function isReplaceConflict(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    ['EEXIST', 'EPERM', 'EACCES', 'ENOTEMPTY'].includes(
      String((error as { code: unknown }).code),
    )
  );
}

function isNotFound(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: unknown }).code === 'ENOENT'
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
