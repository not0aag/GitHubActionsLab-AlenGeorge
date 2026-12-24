import type { Task, TaskQuery, TaskStatus, TaskPriority } from '../domain/task.js';
import { isOverdue } from './stats.js';

export function filterTasks(
  tasks: Task[],
  query: TaskQuery = {},
  now: Date = new Date(),
): Task[] {
  return tasks.filter((task) => matchesQuery(task, query, now));
}

function matchesQuery(task: Task, query: TaskQuery, now: Date): boolean {
  if (query.status !== undefined && !includesValue(query.status, task.status)) {
    return false;
  }
  if (query.priority !== undefined && !includesValue(query.priority, task.priority)) {
    return false;
  }
  if (query.tag !== undefined) {
    const tag = query.tag.trim().toLowerCase();
    if (!task.tags.includes(tag)) {
      return false;
    }
  }
  if (query.overdue === true && !isOverdue(task, now)) {
    return false;
  }
  if (query.search !== undefined && query.search.trim().length > 0) {
    const needle = query.search.trim().toLowerCase();
    const haystack =
      `${task.title} ${task.description} ${task.tags.join(' ')}`.toLowerCase();
    if (!haystack.includes(needle)) {
      return false;
    }
  }
  return true;
}

function includesValue<T extends TaskStatus | TaskPriority>(
  expected: T | T[],
  actual: T,
): boolean {
  return Array.isArray(expected) ? expected.includes(actual) : expected === actual;
}
