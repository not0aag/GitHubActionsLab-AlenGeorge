import { homedir } from 'node:os';
import { join } from 'node:path';

export const DATA_DIR_NAME = '.task-tracker';
export const DATA_FILE_NAME = 'tasks.json';

export function defaultDataFile(
  env: NodeJS.ProcessEnv = process.env,
  home: string = homedir(),
): string {
  const override = env.TASK_TRACKER_DATA?.trim();
  if (override) {
    return override;
  }
  return join(home, DATA_DIR_NAME, DATA_FILE_NAME);
}

export function defaultDataDir(home: string = homedir()): string {
  return join(home, DATA_DIR_NAME);
}
