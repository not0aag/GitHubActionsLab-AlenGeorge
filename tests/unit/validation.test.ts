import { describe, expect, it } from 'vitest';
import { ValidationError } from '../../src/domain/errors.js';
import {
  normalizeDueDate,
  normalizePriority,
  normalizeStatus,
  normalizeTags,
  normalizeTitle,
  validateCreateInput,
  validateUpdateInput,
} from '../../src/domain/validation.js';

describe('validation', () => {
  it('normalizes a valid title', () => {
    expect(normalizeTitle('  Write docs  ')).toBe('Write docs');
  });

  it('rejects empty and oversized titles', () => {
    expect(() => normalizeTitle('   ')).toThrow(ValidationError);
    expect(() => normalizeTitle('x'.repeat(201))).toThrow(/200 characters/);
  });

  it('normalizes priority and status values', () => {
    expect(normalizePriority(undefined)).toBe('medium');
    expect(normalizePriority('HIGH')).toBe('high');
    expect(normalizeStatus('In_Progress')).toBe('in_progress');
    expect(() => normalizePriority('soon')).toThrow(/Priority/);
    expect(() => normalizeStatus('blocked')).toThrow(/Status/);
  });

  it('deduplicates and validates tags', () => {
    expect(normalizeTags(['Work', 'work', 'ci-cd'])).toEqual(['work', 'ci-cd']);
    expect(() => normalizeTags([''])).toThrow(/empty/);
    expect(() => normalizeTags(['bad tag'])).toThrow(/letters/);
    expect(() => normalizeTags(Array.from({ length: 11 }, (_, i) => `t${i}`))).toThrow(
      /at most 10/,
    );
  });

  it('accepts date-only and ISO due dates', () => {
    expect(normalizeDueDate('2026-12-31')).toBe('2026-12-31');
    expect(normalizeDueDate('2026-12-31T15:00:00.000Z')).toBe(
      '2026-12-31T15:00:00.000Z',
    );
    expect(normalizeDueDate('')).toBeNull();
    expect(normalizeDueDate(null)).toBeNull();
    expect(() => normalizeDueDate('2026-13-40')).toThrow(/calendar date/);
    expect(() => normalizeDueDate('not-a-date')).toThrow(/YYYY-MM-DD/);
  });

  it('validates create and update payloads', () => {
    expect(
      validateCreateInput({
        title: 'Ship CI',
        tags: ['Actions'],
        dueDate: '2026-07-01',
      }),
    ).toMatchObject({
      title: 'Ship CI',
      tags: ['actions'],
      priority: 'medium',
    });

    expect(validateUpdateInput({ status: 'done' })).toEqual({ status: 'done' });
    expect(() => validateUpdateInput({})).toThrow(/at least one field/);
  });
});
