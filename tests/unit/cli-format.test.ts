import { describe, expect, it } from 'vitest';
import { colorize, shouldUseColor } from '../../src/cli/colors.js';
import {
  formatJson,
  formatStats,
  formatTaskDetail,
  formatTaskTable,
} from '../../src/cli/format.js';
import { computeStats } from '../../src/service/stats.js';
import { sampleTask } from '../helpers.js';

describe('CLI formatting and color', () => {
  it('honors NO_COLOR, FORCE_COLOR, and explicit flags', () => {
    expect(shouldUseColor({ env: { NO_COLOR: '1' }, isTTY: true })).toBe(false);
    expect(shouldUseColor({ env: { FORCE_COLOR: '1' }, isTTY: false })).toBe(true);
    expect(shouldUseColor({ enabled: false, env: { FORCE_COLOR: '1' } })).toBe(false);
    expect(shouldUseColor({ enabled: true, env: {} })).toBe(true);
    expect(colorize('ok', 'green', { enabled: false })).toBe('ok');
    expect(colorize('ok', 'green', { enabled: true, env: {} })).toContain('ok');
  });

  it('renders tables, details, stats, and JSON', () => {
    const tasks = [
      sampleTask({ title: 'Open task', priority: 'urgent' }),
      sampleTask({
        id: 'bbbbbbbb-bbbb-cccc-dddd-eeeeeeeeeeee',
        title: 'Done task',
        status: 'done',
      }),
    ];

    expect(formatTaskTable([])).toBe('No tasks found.');
    expect(formatTaskTable(tasks, { enabled: false })).toContain('Open task');
    expect(
      formatTaskDetail(sampleTask({ description: 'Notes' }), { enabled: false }),
    ).toContain('Notes');
    expect(formatStats(computeStats(tasks), { enabled: false })).toContain('Total:');
    expect(formatJson({ ok: true })).toContain('"ok": true');
  });
});
