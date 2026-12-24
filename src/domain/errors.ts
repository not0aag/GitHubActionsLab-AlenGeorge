export type ErrorCode =
  'VALIDATION_ERROR' | 'NOT_FOUND' | 'AMBIGUOUS_ID' | 'STORAGE_ERROR' | 'USAGE_ERROR';

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly exitCode: number;

  constructor(code: ErrorCode, message: string, exitCode = 1) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.exitCode = exitCode;
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super('VALIDATION_ERROR', message, 2);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends AppError {
  constructor(message: string) {
    super('NOT_FOUND', message, 3);
    this.name = 'NotFoundError';
  }
}

export class AmbiguousIdError extends AppError {
  constructor(message: string) {
    super('AMBIGUOUS_ID', message, 2);
    this.name = 'AmbiguousIdError';
  }
}

export class StorageError extends AppError {
  constructor(message: string) {
    super('STORAGE_ERROR', message, 1);
    this.name = 'StorageError';
  }
}

export class UsageError extends AppError {
  constructor(message: string) {
    super('USAGE_ERROR', message, 2);
    this.name = 'UsageError';
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
