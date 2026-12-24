import type { Task } from '../domain/task.js';

export interface TaskStore {
  load(): Promise<Task[]>;
  save(tasks: Task[]): Promise<void>;
}
