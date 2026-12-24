import { randomUUID } from 'node:crypto';
import { AmbiguousIdError, NotFoundError, ValidationError } from '../domain/errors.js';
import type {
  CreateTaskInput,
  Task,
  TaskQuery,
  UpdateTaskInput,
} from '../domain/task.js';
import { validateCreateInput, validateUpdateInput } from '../domain/validation.js';
import type { TaskStore } from '../storage/types.js';
import { filterTasks } from './filter.js';
import { sortTasks } from './sort.js';
import { computeStats, type TaskStats } from './stats.js';

export interface TaskServiceOptions {
  clock?: () => Date;
  idFactory?: () => string;
}

export class TaskService {
  readonly #store: TaskStore;
  readonly #clock: () => Date;
  readonly #idFactory: () => string;

  constructor(store: TaskStore, options: TaskServiceOptions = {}) {
    this.#store = store;
    this.#clock = options.clock ?? (() => new Date());
    this.#idFactory = options.idFactory ?? (() => randomUUID());
  }

  async create(input: CreateTaskInput): Promise<Task> {
    const validated = validateCreateInput(input);
    const tasks = await this.#store.load();
    const now = this.#clock().toISOString();
    const task: Task = {
      id: this.#uniqueId(tasks),
      title: validated.title,
      description: validated.description,
      status: 'todo',
      priority: validated.priority,
      tags: validated.tags,
      dueDate: validated.dueDate,
      createdAt: now,
      updatedAt: now,
      completedAt: null,
    };
    tasks.push(task);
    await this.#store.save(tasks);
    return task;
  }

  async get(idOrPrefix: string): Promise<Task> {
    const tasks = await this.#store.load();
    return this.#resolve(tasks, idOrPrefix);
  }

  async list(query: TaskQuery = {}): Promise<Task[]> {
    const tasks = await this.#store.load();
    return sortTasks(filterTasks(tasks, query, this.#clock()), query);
  }

  async update(idOrPrefix: string, input: UpdateTaskInput): Promise<Task> {
    const patch = validateUpdateInput(input);
    const tasks = await this.#store.load();
    const current = this.#resolve(tasks, idOrPrefix);
    const now = this.#clock().toISOString();
    const nextStatus = patch.status ?? current.status;
    const updated: Task = {
      ...current,
      ...patch,
      status: nextStatus,
      updatedAt: now,
      completedAt:
        nextStatus === 'done'
          ? (current.completedAt ?? now)
          : patch.status
            ? null
            : current.completedAt,
    };

    await this.#replace(tasks, updated);
    return updated;
  }

  async start(idOrPrefix: string): Promise<Task> {
    return this.update(idOrPrefix, { status: 'in_progress' });
  }

  async complete(idOrPrefix: string): Promise<Task> {
    return this.update(idOrPrefix, { status: 'done' });
  }

  async remove(idOrPrefix: string): Promise<Task> {
    const tasks = await this.#store.load();
    const current = this.#resolve(tasks, idOrPrefix);
    await this.#store.save(tasks.filter((task) => task.id !== current.id));
    return current;
  }

  async stats(): Promise<TaskStats> {
    const tasks = await this.#store.load();
    return computeStats(tasks, this.#clock());
  }

  #uniqueId(tasks: Task[]): string {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const id = this.#idFactory();
      if (!tasks.some((task) => task.id === id)) {
        return id;
      }
    }
    throw new ValidationError('Unable to allocate a unique task id.');
  }

  #resolve(tasks: Task[], idOrPrefix: string): Task {
    const needle = idOrPrefix.trim().toLowerCase();
    if (needle.length === 0) {
      throw new ValidationError('Task id is required.');
    }

    const exact = tasks.find((task) => task.id.toLowerCase() === needle);
    if (exact) {
      return exact;
    }

    const matches = tasks.filter((task) => task.id.toLowerCase().startsWith(needle));
    if (matches.length === 1 && matches[0]) {
      return matches[0];
    }
    if (matches.length > 1) {
      throw new AmbiguousIdError(
        `Task id prefix "${idOrPrefix}" matches ${matches.length} tasks.`,
      );
    }
    throw new NotFoundError(`No task found for id "${idOrPrefix}".`);
  }

  async #replace(tasks: Task[], updated: Task): Promise<void> {
    const index = tasks.findIndex((task) => task.id === updated.id);
    if (index === -1) {
      throw new NotFoundError(`No task found for id "${updated.id}".`);
    }
    tasks[index] = updated;
    await this.#store.save(tasks);
  }
}
