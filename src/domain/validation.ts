import { ValidationError } from './errors.js';
import {
  isTaskPriority,
  isTaskStatus,
  type CreateTaskInput,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type UpdateTaskInput,
} from './task.js';

const TITLE_MAX = 200;
const DESCRIPTION_MAX = 2000;
const TAG_MAX = 32;
const TAG_LIMIT = 10;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export function normalizeTitle(title: string): string {
  const trimmed = title.trim();
  if (trimmed.length === 0) {
    throw new ValidationError('Title is required.');
  }
  if (trimmed.length > TITLE_MAX) {
    throw new ValidationError(`Title must be ${TITLE_MAX} characters or fewer.`);
  }
  return trimmed;
}

export function normalizeDescription(description: string | undefined): string {
  const value = (description ?? '').trim();
  if (value.length > DESCRIPTION_MAX) {
    throw new ValidationError(
      `Description must be ${DESCRIPTION_MAX} characters or fewer.`,
    );
  }
  return value;
}

export function normalizePriority(priority: string | undefined): TaskPriority {
  const value = (priority ?? 'medium').trim().toLowerCase();
  if (!isTaskPriority(value)) {
    throw new ValidationError(
      `Priority must be one of: low, medium, high, urgent. Received "${priority}".`,
    );
  }
  return value;
}

export function normalizeStatus(status: string): TaskStatus {
  const value = status.trim().toLowerCase();
  if (!isTaskStatus(value)) {
    throw new ValidationError(
      `Status must be one of: todo, in_progress, done. Received "${status}".`,
    );
  }
  return value;
}

export function normalizeTags(tags: string[] | undefined): string[] {
  if (!tags || tags.length === 0) {
    return [];
  }

  const seen = new Set<string>();
  const normalized: string[] = [];

  for (const raw of tags) {
    const tag = raw.trim().toLowerCase();
    if (tag.length === 0) {
      throw new ValidationError('Tags cannot be empty.');
    }
    if (tag.length > TAG_MAX) {
      throw new ValidationError(`Tag "${raw}" must be ${TAG_MAX} characters or fewer.`);
    }
    if (!/^[a-z0-9][a-z0-9-_]*$/.test(tag)) {
      throw new ValidationError(
        `Tag "${raw}" may only contain letters, numbers, hyphens, and underscores.`,
      );
    }
    if (!seen.has(tag)) {
      seen.add(tag);
      normalized.push(tag);
    }
  }

  if (normalized.length > TAG_LIMIT) {
    throw new ValidationError(`A task can have at most ${TAG_LIMIT} tags.`);
  }

  return normalized;
}

export function normalizeDueDate(dueDate: string | null | undefined): string | null {
  if (dueDate === undefined || dueDate === null) {
    return null;
  }

  const value = dueDate.trim();
  if (value.length === 0) {
    return null;
  }

  if (DATE_ONLY.test(value)) {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      throw new ValidationError(`Due date "${dueDate}" is not a valid calendar date.`);
    }
    return value;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(
      `Due date "${dueDate}" must be YYYY-MM-DD or an ISO-8601 timestamp.`,
    );
  }
  return parsed.toISOString();
}

export function validateCreateInput(input: CreateTaskInput): {
  title: string;
  description: string;
  priority: TaskPriority;
  tags: string[];
  dueDate: string | null;
} {
  return {
    title: normalizeTitle(input.title),
    description: normalizeDescription(input.description),
    priority: normalizePriority(input.priority),
    tags: normalizeTags(input.tags),
    dueDate: normalizeDueDate(input.dueDate),
  };
}

export function validateUpdateInput(input: UpdateTaskInput): UpdateTaskInput {
  const next: UpdateTaskInput = {};

  if (input.title !== undefined) {
    next.title = normalizeTitle(input.title);
  }
  if (input.description !== undefined) {
    next.description = normalizeDescription(input.description);
  }
  if (input.status !== undefined) {
    next.status = normalizeStatus(input.status);
  }
  if (input.priority !== undefined) {
    next.priority = normalizePriority(input.priority);
  }
  if (input.tags !== undefined) {
    next.tags = normalizeTags(input.tags);
  }
  if (input.dueDate !== undefined) {
    next.dueDate = normalizeDueDate(input.dueDate);
  }

  if (Object.keys(next).length === 0) {
    throw new ValidationError('Update requires at least one field.');
  }

  return next;
}

export function assertTaskShape(value: unknown, index: number): Task {
  if (typeof value !== 'object' || value === null) {
    throw new ValidationError(`Stored task at index ${index} is not an object.`);
  }

  const record = value as Record<string, unknown>;
  const id = record.id;
  const title = record.title;
  const description = record.description;
  const status = record.status;
  const priority = record.priority;
  const tags = record.tags;
  const dueDate = record.dueDate;
  const createdAt = record.createdAt;
  const updatedAt = record.updatedAt;
  const completedAt = record.completedAt;

  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new ValidationError(`Stored task at index ${index} is missing a valid id.`);
  }
  if (typeof title !== 'string') {
    throw new ValidationError(`Stored task ${id} is missing a title.`);
  }
  if (typeof description !== 'string') {
    throw new ValidationError(`Stored task ${id} is missing a description.`);
  }
  if (typeof status !== 'string' || !isTaskStatus(status)) {
    throw new ValidationError(`Stored task ${id} has an invalid status.`);
  }
  if (typeof priority !== 'string' || !isTaskPriority(priority)) {
    throw new ValidationError(`Stored task ${id} has an invalid priority.`);
  }
  if (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string')) {
    throw new ValidationError(`Stored task ${id} has invalid tags.`);
  }
  if (!(dueDate === null || typeof dueDate === 'string')) {
    throw new ValidationError(`Stored task ${id} has an invalid due date.`);
  }
  if (typeof createdAt !== 'string' || typeof updatedAt !== 'string') {
    throw new ValidationError(`Stored task ${id} is missing timestamps.`);
  }
  if (!(completedAt === null || typeof completedAt === 'string')) {
    throw new ValidationError(`Stored task ${id} has an invalid completedAt value.`);
  }

  return {
    id,
    title,
    description,
    status,
    priority,
    tags,
    dueDate,
    createdAt,
    updatedAt,
    completedAt,
  };
}
