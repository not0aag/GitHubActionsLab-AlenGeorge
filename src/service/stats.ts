import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '../domain/task.js';

export interface TaskStats {
  total: number;
  completed: number;
  overdue: number;
  completionRate: number;
  byStatus: Record<TaskStatus, number>;
  byPriority: Record<TaskPriority, number>;
}

export function isOverdue(task: Task, now: Date = new Date()): boolean {
  if (task.status === 'done' || task.dueDate === null) {
    return false;
  }
  return dueInstant(task.dueDate).getTime() < now.getTime();
}

export function computeStats(tasks: Task[], now: Date = new Date()): TaskStats {
  const byStatus = emptyCounts(TASK_STATUSES);
  const byPriority = emptyCounts(TASK_PRIORITIES);
  let overdue = 0;

  for (const task of tasks) {
    byStatus[task.status] += 1;
    byPriority[task.priority] += 1;
    if (isOverdue(task, now)) {
      overdue += 1;
    }
  }

  const completed = byStatus.done;
  const total = tasks.length;
  const completionRate = total === 0 ? 0 : Number((completed / total).toFixed(4));

  return {
    total,
    completed,
    overdue,
    completionRate,
    byStatus,
    byPriority,
  };
}

function dueInstant(dueDate: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    return new Date(`${dueDate}T23:59:59.999Z`);
  }
  return new Date(dueDate);
}

function emptyCounts<T extends string>(keys: readonly T[]): Record<T, number> {
  return Object.fromEntries(keys.map((key) => [key, 0])) as Record<T, number>;
}
