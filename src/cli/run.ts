import { Command, Option } from 'commander';
import { isAppError } from '../domain/errors.js';
import {
  isTaskPriority,
  isTaskSortField,
  isTaskStatus,
  type TaskPriority,
  type TaskQuery,
  type TaskSortField,
  type TaskStatus,
} from '../domain/task.js';
import { defaultDataFile } from '../paths.js';
import { TaskService } from '../service/task-service.js';
import { JsonFileTaskStore } from '../storage/json-file-store.js';
import {
  formatJson,
  formatStats,
  formatTaskDetail,
  formatTaskTable,
} from './format.js';

export interface CliIo {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

export interface CliOptions {
  argv?: string[];
  env?: NodeJS.ProcessEnv;
  io?: CliIo;
}

interface GlobalOptions {
  dataFile?: string;
  json?: boolean;
  color?: boolean;
}

export async function runCli(options: CliOptions = {}): Promise<number> {
  const env = options.env ?? process.env;
  const argv = options.argv ?? process.argv.slice(2);
  const io = options.io ?? {
    stdout: (text: string) =>
      process.stdout.write(text.endsWith('\n') ? text : `${text}\n`),
    stderr: (text: string) =>
      process.stderr.write(text.endsWith('\n') ? text : `${text}\n`),
  };

  const program = new Command();
  program
    .name('task')
    .description('Cross-platform task tracker CLI')
    .version('1.0.0')
    .option('-d, --data-file <path>', 'path to the JSON task store')
    .option('--json', 'print machine-readable JSON')
    .option('--no-color', 'disable ANSI colors')
    .showHelpAfterError()
    .exitOverride()
    .configureOutput({
      writeOut: (text) => io.stdout(text),
      writeErr: (text) => io.stderr(text),
    });

  program
    .command('add')
    .description('Create a task')
    .argument('<title>', 'task title')
    .option('--description <text>', 'optional description')
    .addOption(
      new Option('--priority <level>', 'low | medium | high | urgent').default(
        'medium',
      ),
    )
    .option('-t, --tag <tag>', 'tag (repeatable)', collect, [])
    .option('--due <date>', 'due date as YYYY-MM-DD or ISO-8601')
    .action(async (title: string, commandOptions: AddOptions) => {
      const service = createService(program, env);
      const task = await service.create({
        title,
        description: commandOptions.description,
        priority: parsePriority(commandOptions.priority),
        tags: commandOptions.tag,
        dueDate: commandOptions.due,
      });
      writeResult(
        io,
        program,
        task,
        formatTaskDetail(task, colorOptions(program, env)),
      );
    });

  program
    .command('list')
    .description('List tasks')
    .option('--status <status>', 'filter by status')
    .option('--priority <level>', 'filter by priority')
    .option('-t, --tag <tag>', 'filter by tag')
    .option('--overdue', 'only overdue tasks')
    .option('--search <text>', 'search title, description, and tags')
    .option('--sort <field>', 'createdAt | dueDate | priority | title')
    .option('--dir <direction>', 'asc | desc')
    .action(async (commandOptions: ListOptions) => {
      const service = createService(program, env);
      const tasks = await service.list(toQuery(commandOptions));
      writeResult(
        io,
        program,
        tasks,
        formatTaskTable(tasks, colorOptions(program, env)),
      );
    });

  program
    .command('show')
    .description('Show a task by id or unique prefix')
    .argument('<id>', 'task id or unique prefix')
    .action(async (id: string) => {
      const service = createService(program, env);
      const task = await service.get(id);
      writeResult(
        io,
        program,
        task,
        formatTaskDetail(task, colorOptions(program, env)),
      );
    });

  program
    .command('start')
    .description('Mark a task as in progress')
    .argument('<id>', 'task id or unique prefix')
    .action(async (id: string) => {
      const service = createService(program, env);
      const task = await service.start(id);
      writeResult(
        io,
        program,
        task,
        formatTaskDetail(task, colorOptions(program, env)),
      );
    });

  program
    .command('done')
    .description('Mark a task as complete')
    .argument('<id>', 'task id or unique prefix')
    .action(async (id: string) => {
      const service = createService(program, env);
      const task = await service.complete(id);
      writeResult(
        io,
        program,
        task,
        formatTaskDetail(task, colorOptions(program, env)),
      );
    });

  program
    .command('remove')
    .description('Delete a task')
    .argument('<id>', 'task id or unique prefix')
    .action(async (id: string) => {
      const service = createService(program, env);
      const task = await service.remove(id);
      writeResult(io, program, { removed: task }, `Removed ${task.id} (${task.title})`);
    });

  program
    .command('stats')
    .description('Show task statistics')
    .action(async () => {
      const service = createService(program, env);
      const stats = await service.stats();
      writeResult(io, program, stats, formatStats(stats, colorOptions(program, env)));
    });

  try {
    await program.parseAsync(argv, { from: 'user' });
    return 0;
  } catch (error) {
    if (isCommanderHelp(error)) {
      return 0;
    }
    if (isAppError(error)) {
      io.stderr(error.message);
      return error.exitCode;
    }
    if (isCommanderError(error)) {
      return error.exitCode === 0 ? 0 : 2;
    }
    io.stderr(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

interface AddOptions {
  description?: string;
  priority: string;
  tag: string[];
  due?: string;
}

interface ListOptions {
  status?: string;
  priority?: string;
  tag?: string;
  overdue?: boolean;
  search?: string;
  sort?: string;
  dir?: string;
}

function collect(value: string, previous: string[]): string[] {
  return [...previous, value];
}

function createService(program: Command, env: NodeJS.ProcessEnv): TaskService {
  const globals = program.opts<GlobalOptions>();
  const filePath = globals.dataFile?.trim() || defaultDataFile(env);
  return new TaskService(new JsonFileTaskStore(filePath));
}

function colorOptions(program: Command, env: NodeJS.ProcessEnv) {
  const globals = program.opts<GlobalOptions>();
  return {
    enabled: globals.color,
    env,
    isTTY: Boolean(process.stdout.isTTY),
  };
}

function writeResult(
  io: CliIo,
  program: Command,
  jsonValue: unknown,
  textValue: string,
): void {
  const globals = program.opts<GlobalOptions>();
  if (globals.json) {
    io.stdout(formatJson(jsonValue));
    return;
  }
  io.stdout(textValue);
}

function toQuery(options: ListOptions): TaskQuery {
  const query: TaskQuery = {};
  if (options.status) {
    query.status = parseStatus(options.status);
  }
  if (options.priority) {
    query.priority = parsePriority(options.priority);
  }
  if (options.tag) {
    query.tag = options.tag;
  }
  if (options.overdue) {
    query.overdue = true;
  }
  if (options.search) {
    query.search = options.search;
  }
  if (options.sort) {
    query.sortBy = parseSort(options.sort);
  }
  if (options.dir) {
    query.sortDir = parseDir(options.dir);
  }
  return query;
}

function parseStatus(value: string): TaskStatus {
  if (!isTaskStatus(value)) {
    throw Object.assign(new Error(`Invalid status "${value}".`), {
      name: 'CommanderError',
      exitCode: 2,
    });
  }
  return value;
}

function parsePriority(value: string): TaskPriority {
  if (!isTaskPriority(value)) {
    throw Object.assign(new Error(`Invalid priority "${value}".`), {
      name: 'CommanderError',
      exitCode: 2,
    });
  }
  return value;
}

function parseSort(value: string): TaskSortField {
  if (!isTaskSortField(value)) {
    throw Object.assign(new Error(`Invalid sort field "${value}".`), {
      name: 'CommanderError',
      exitCode: 2,
    });
  }
  return value;
}

function parseDir(value: string): 'asc' | 'desc' {
  if (value !== 'asc' && value !== 'desc') {
    throw Object.assign(new Error(`Invalid sort direction "${value}".`), {
      name: 'CommanderError',
      exitCode: 2,
    });
  }
  return value;
}

function isCommanderHelp(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    ((error as { code: unknown }).code === 'commander.helpDisplayed' ||
      (error as { code: unknown }).code === 'commander.version')
  );
}

function isCommanderError(
  error: unknown,
): error is { message: string; exitCode: number; code?: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'exitCode' in error &&
    typeof (error as { exitCode: unknown }).exitCode === 'number' &&
    'message' in error
  );
}
