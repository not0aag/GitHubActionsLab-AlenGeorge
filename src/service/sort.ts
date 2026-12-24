import {
  PRIORITY_RANK,
  type Task,
  type TaskQuery,
  type TaskSortField,
} from '../domain/task.js';

export function sortTasks(tasks: Task[], query: TaskQuery = {}): Task[] {
  const sortBy: TaskSortField = query.sortBy ?? 'createdAt';
  const direction = query.sortDir ?? (sortBy === 'createdAt' ? 'desc' : 'asc');
  const factor = direction === 'asc' ? 1 : -1;

  return [...tasks].sort((left, right) => {
    const compared = compareTasks(left, right, sortBy);
    if (compared !== 0) {
      return compared * factor;
    }
    return left.id.localeCompare(right.id);
  });
}

function compareTasks(left: Task, right: Task, sortBy: TaskSortField): number {
  switch (sortBy) {
    case 'title':
      return left.title.localeCompare(right.title);
    case 'priority':
      return PRIORITY_RANK[left.priority] - PRIORITY_RANK[right.priority];
    case 'dueDate':
      return compareDueDates(left.dueDate, right.dueDate);
    case 'createdAt':
    default:
      return left.createdAt.localeCompare(right.createdAt);
  }
}

function compareDueDates(left: string | null, right: string | null): number {
  if (left === null && right === null) {
    return 0;
  }
  if (left === null) {
    return 1;
  }
  if (right === null) {
    return -1;
  }
  return left.localeCompare(right);
}
