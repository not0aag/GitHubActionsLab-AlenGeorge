import type { Task } from '../domain/task.js';
import type { TaskStore } from './types.js';

export class MemoryTaskStore implements TaskStore {
  #tasks: Task[];

  constructor(initial: Task[] = []) {
    this.#tasks = initial.map(cloneTask);
  }

  async load(): Promise<Task[]> {
    return this.#tasks.map(cloneTask);
  }

  async save(tasks: Task[]): Promise<void> {
    this.#tasks = tasks.map(cloneTask);
  }
}

function cloneTask(task: Task): Task {
  return { ...task, tags: [...task.tags] };
}
