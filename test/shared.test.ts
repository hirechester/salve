import { test } from 'node:test';
import assert from 'node:assert/strict';
import { celebrationsForDate, fallbackQuote, localDate, normalizeSettings, validDate } from '../src/shared.ts';

test('date validation rejects impossible dates and accepts leap days', () => {
  assert.equal(validDate('2026-02-30'), false);
  assert.equal(validDate('2026-02-29'), false);
  assert.equal(validDate('2028-02-29'), true);
  assert.equal(validDate('2026-11-30'), true);
  assert.equal(validDate('../../bad'), false);
});
test('local date uses the browser calendar day, not UTC conversion', () => {
  const d = new Date(2026, 10, 30, 23, 59);
  assert.equal(localDate(d), '2026-11-30');
});
test('calendar ranks celebrations, omits vigils and uses date-only fields', () => {
  const events = [
    { name: 'Weekday', year: 2026, month: 11, day: 30, grade: 0 },
    { name: 'Vigil', year: 2026, month: 11, day: 30, grade: 6, is_vigil_mass: true },
    { name: 'Saint Andrew, Apostle', year: 2026, month: 11, day: 30, grade: 4, grade_lcl: 'FEAST', color: ['red'], liturgical_season: 'ADVENT' },
    { name: 'Tomorrow', year: 2026, month: 12, day: 1, grade: 7 },
  ];
  const result = celebrationsForDate(events, '2026-11-30');
  assert.equal(result.length, 2);
  assert.deepEqual(result[0], { name: 'Saint Andrew, Apostle', grade: 4, rank: 'Feast', color: 'red', season: 'Advent' });
});
test('stored settings are normalized without losing valid preferences', () => {
  assert.equal(normalizeSettings({ theme: '__proto__' as 'nature', dim: NaN }).theme, 'nature');
  assert.equal(normalizeSettings({ dim: NaN }).dim, 25);
  assert.equal(normalizeSettings({ dim: 999 }).dim, 65);
  assert.equal(normalizeSettings({ zip: '10001', units: 'celsius', showQuote: false }).zip, '10001');
  assert.equal(normalizeSettings({ showQuote: false }).showQuote, false);
});
test('fallback Scripture is stable for a date and carries a source', () => {
  assert.deepEqual(fallbackQuote('2026-11-30'), fallbackQuote('2026-11-30'));
  assert.notEqual(fallbackQuote('2026-11-30').text, fallbackQuote('2026-12-01').text);
  assert.match(fallbackQuote('2026-11-30').url, /version=DRA/);
});
