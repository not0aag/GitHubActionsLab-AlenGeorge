import type { Task } from '../domain/task.js';
import type { TaskStats } from '../service/stats.js';
import { colorize, type ColorOptions } from './colors.js';

export function formatTaskTable(tasks: Task[], colors: ColorOptions = {}): string {
  if (tasks.length === 0) {
    return 'No tasks found.';
  }

  const rows = tasks.map((task) => [
    shortId(task.id),
    task.status,
    task.priority,
    task.dueDate ?? '-',
    task.tags.join(',') || '-',
    task.title,
  ]);
  const headers = ['ID', 'STATUS', 'PRIORITY', 'DUE', 'TAGS', 'TITLE'];
  const widths = headers.map((header, index) =>
    Math.max(header.length, ...rows.map((row) => row[index]?.length ?? 0)),
  );

  const render = (columns: string[]): string =>
    columns
      .map((column, index) => column.padEnd(widths[index] ?? column.length))
      .join('  ')
      .trimEnd();

  const lines = [
    colorize(render(headers), 'bold', colors),
    ...rows.map((row, rowIndex) => {
      const task = tasks[rowIndex]!;
      const line = render(row);
      if (task.status === 'done') {
        return colorize(line, 'gray', colors);
      }
      if (task.priority === 'urgent') {
        return colorize(line, 'red', colors);
      }
      return line;
    }),
  ];

  return lines.join('\n');
}

export function formatTaskDetail(task: Task, colors: ColorOptions = {}): string {
  const lines = [
    `${colorize('ID', 'bold', colors)}:          ${task.id}`,
    `${colorize('Title', 'bold', colors)}:       ${task.title}`,
    `${colorize('Status', 'bold', colors)}:      ${task.status}`,
    `${colorize('Priority', 'bold', colors)}:    ${task.priority}`,
    `${colorize('Tags', 'bold', colors)}:        ${task.tags.join(', ') || '-'}`,
    `${colorize('Due', 'bold', colors)}:         ${task.dueDate ?? '-'}`,
    `${colorize('Created', 'bold', colors)}:     ${task.createdAt}`,
    `${colorize('Updated', 'bold', colors)}:     ${task.updatedAt}`,
    `${colorize('Completed', 'bold', colors)}:   ${task.completedAt ?? '-'}`,
  ];
  if (task.description) {
    lines.push(`${colorize('Description', 'bold', colors)}: ${task.description}`);
  }
  return lines.join('\n');
}

export function formatStats(stats: TaskStats, colors: ColorOptions = {}): string {
  const rate = `${Math.round(stats.completionRate * 100)}%`;
  return [
    colorize('Task statistics', 'bold', colors),
    `Total:            ${stats.total}`,
    `Completed:        ${stats.completed} (${rate})`,
    `Overdue:          ${stats.overdue}`,
    `By status:        todo=${stats.byStatus.todo} in_progress=${stats.byStatus.in_progress} done=${stats.byStatus.done}`,
    `By priority:      low=${stats.byPriority.low} medium=${stats.byPriority.medium} high=${stats.byPriority.high} urgent=${stats.byPriority.urgent}`,
  ].join('\n');
}

export function formatJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

export function shortId(id: string): string {
  return id.slice(0, 8);
}
