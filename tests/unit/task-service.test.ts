import { describe, expect, it } from 'vitest';
import {
  AmbiguousIdError,
  NotFoundError,
  ValidationError,
} from '../../src/domain/errors.js';
import { createMemoryService } from '../helpers.js';

describe('TaskService', () => {
  it('creates, lists, and completes tasks', async () => {
    const service = createMemoryService(new Date('2026-06-15T12:00:00.000Z'), [
      '11111111-aaaa-bbbb-cccc-ddddeeeeffff',
    ]);

    const created = await service.create({
      title: 'Write workflow docs',
      priority: 'high',
      tags: ['docs', 'ci'],
      dueDate: '2026-06-20',
    });

    expect(created.status).toBe('todo');
    expect(created.tags).toEqual(['docs', 'ci']);

    const listed = await service.list({ tag: 'docs' });
    expect(listed).toHaveLength(1);

    const started = await service.start(created.id.slice(0, 8));
    expect(started.status).toBe('in_progress');

    const done = await service.complete(created.id);
    expect(done.status).toBe('done');
    expect(done.completedAt).toBe('2026-06-15T12:00:00.000Z');
  });

  it('updates fields and clears completion when reopened', async () => {
    const service = createMemoryService();
    const created = await service.create({ title: 'Old title' });
    await service.complete(created.id);
    const reopened = await service.update(created.id, {
      title: 'New title',
      status: 'todo',
      priority: 'urgent',
    });

    expect(reopened.title).toBe('New title');
    expect(reopened.status).toBe('todo');
    expect(reopened.completedAt).toBeNull();
    expect(reopened.priority).toBe('urgent');
  });

  it('removes tasks and reports missing ids', async () => {
    const service = createMemoryService();
    const created = await service.create({ title: 'Temporary' });
    const removed = await service.remove(created.id);
    expect(removed.title).toBe('Temporary');
    await expect(service.get(created.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(service.get('missing')).rejects.toThrow(/No task found/);
    await expect(service.get('   ')).rejects.toBeInstanceOf(ValidationError);
  });

  it('rejects ambiguous id prefixes', async () => {
    const service = createMemoryService(new Date('2026-06-15T12:00:00.000Z'), [
      'abc11111-0000-0000-0000-000000000001',
      'abc22222-0000-0000-0000-000000000002',
    ]);
    await service.create({ title: 'One' });
    await service.create({ title: 'Two' });
    await expect(service.get('abc')).rejects.toBeInstanceOf(AmbiguousIdError);
  });

  it('computes stats from stored tasks', async () => {
    const service = createMemoryService(new Date('2026-06-15T12:00:00.000Z'));
    await service.create({ title: 'Late', dueDate: '2026-06-01', priority: 'urgent' });
    const current = await service.create({ title: 'Current', dueDate: '2026-06-20' });
    await service.complete(current.id);

    const stats = await service.stats();
    expect(stats.total).toBe(2);
    expect(stats.completed).toBe(1);
    expect(stats.overdue).toBe(1);
    expect(stats.byPriority.urgent).toBe(1);
  });
});
