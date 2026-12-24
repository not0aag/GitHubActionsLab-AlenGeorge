# Application architecture

The task tracker is a small TypeScript library with a CLI. GitHub Actions builds, tests, and releases this code; the app itself has no network services.

## Modules

```
src/
  domain/        Task types, validation, typed errors
  storage/       TaskStore interface, memory store, JSON file store
  service/       TaskService, filtering, sorting, statistics
  cli/           Argument parsing, formatting, color handling
  paths.ts       Cross-platform default data file
  index.ts       Public library exports
```

## Domain

A task has an id, title, description, status (`todo`, `in_progress`, `done`), priority (`low`, `medium`, `high`, `urgent`), tags, optional due date, and timestamps. Validation rejects empty titles, unknown enums, malformed dates, and unsafe tags.

## Persistence

`TaskService` depends on the `TaskStore` interface. Unit tests use `MemoryTaskStore`. The CLI uses `JsonFileTaskStore`, which writes atomically through a temporary file and creates parent directories with `fs.mkdir({ recursive: true })`.

The default store lives at `~/.task-tracker/tasks.json`. Override it with `--data-file` or `TASK_TRACKER_DATA`.

## CLI

```
task add <title> [--priority] [--tag] [--due] [--description]
task list [--status] [--priority] [--tag] [--overdue] [--search] [--sort] [--dir]
task show <id>
task start <id>
task done <id>
task remove <id>
task stats
```

Global flags: `--data-file`, `--json`, `--no-color`. Colors also turn off when `NO_COLOR` is set. Ids can be unique prefixes.

Exit codes:

| Code | Meaning                     |
| ---- | --------------------------- |
| 0    | Success                     |
| 1    | Unexpected or storage error |
| 2    | Usage or validation error   |
| 3    | Task not found              |
