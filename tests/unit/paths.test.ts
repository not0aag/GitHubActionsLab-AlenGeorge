import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { defaultDataDir, defaultDataFile } from '../../src/paths.js';

describe('paths', () => {
  it('uses path.join for the default store location', () => {
    const home = join('Users', 'demo');
    expect(defaultDataDir(home)).toBe(join(home, '.task-tracker'));
    expect(defaultDataFile({}, home)).toBe(join(home, '.task-tracker', 'tasks.json'));
  });

  it('honors TASK_TRACKER_DATA overrides', () => {
    expect(
      defaultDataFile({ TASK_TRACKER_DATA: '  /tmp/custom.json  ' }, '/home/demo'),
    ).toBe('/tmp/custom.json');
  });
});
