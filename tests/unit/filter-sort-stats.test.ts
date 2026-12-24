import { describe, expect, it } from 'vitest';
import { filterTasks } from '../../src/service/filter.js';
import { sortTasks } from '../../src/service/sort.js';
import { computeStats, isOverdue } from '../../src/service/stats.js';
import { sampleTask } from '../helpers.js';

const now = new Date('2026-06-15T12:00:00.000Z');

const tasks = [
  sampleTask({
    id: '1',
    title: 'Alpha docs',
    status: 'todo',
    priority: 'low',
    tags: ['docs'],
    dueDate: '2026-06-01',
    createdAt: '2026-06-01T00:00:00.000Z',
  }),
  sampleTask({
    id: '2',
    title: 'Beta build',
    status: 'in_progress',
    priority: 'high',
    tags: ['ci'],
    dueDate: '2026-06-20',
    createdAt: '2026-06-02T00:00:00.000Z',
    description: 'pipeline',
  }),
  sampleTask({
    id: '3',
    title: 'Gamma release',
    status: 'done',
    priority: 'urgent',
    tags: ['ci', 'release'],
    dueDate: '2026-05-01',
    createdAt: '2026-06-03T00:00:00.000Z',
    completedAt: '2026-06-04T00:00:00.000Z',
  }),
];

describe('filter, sort, and stats', () => {
  it('filters by status, priority, tag, search, and overdue', () => {
    expect(filterTasks(tasks, { status: 'todo' }, now)).toHaveLength(1);
    expect(filterTasks(tasks, { status: ['todo', 'done'] }, now)).toHaveLength(2);
    expect(filterTasks(tasks, { priority: 'high' }, now)[0]?.id).toBe('2');
    expect(filterTasks(tasks, { tag: 'CI' }, now)).toHaveLength(2);
    expect(filterTasks(tasks, { search: 'pipeline' }, now)[0]?.id).toBe('2');
    expect(filterTasks(tasks, { overdue: true }, now).map((task) => task.id)).toEqual([
      '1',
    ]);
  });

  it('sorts by priority, title, due date, and createdAt', () => {
    expect(
      sortTasks(tasks, { sortBy: 'title', sortDir: 'asc' }).map((t) => t.id),
    ).toEqual(['1', '2', '3']);
    expect(sortTasks(tasks, { sortBy: 'priority', sortDir: 'desc' })[0]?.id).toBe('3');
    expect(sortTasks(tasks, { sortBy: 'dueDate', sortDir: 'asc' })[0]?.id).toBe('3');
    expect(sortTasks(tasks).map((t) => t.id)).toEqual(['3', '2', '1']);
  });

  it('treats completed and undated tasks as not overdue', () => {
    expect(isOverdue(tasks[2]!, now)).toBe(false);
    expect(isOverdue(sampleTask({ dueDate: null }), now)).toBe(false);
    expect(isOverdue(sampleTask({ dueDate: '2026-06-15T08:00:00.000Z' }), now)).toBe(
      true,
    );
  });

  it('computes completion rate and grouped counts', () => {
    const stats = computeStats(tasks, now);
    expect(stats.total).toBe(3);
    expect(stats.completed).toBe(1);
    expect(stats.overdue).toBe(1);
    expect(stats.completionRate).toBe(0.3333);
    expect(stats.byStatus.in_progress).toBe(1);
    expect(computeStats([], now).completionRate).toBe(0);
  });
});
