import { test } from 'node:test';
import assert from 'node:assert/strict';
import { celebrationsForDate, fallbackQuote, fontPairs, localDate, normalizeSettings, parseSaintNames, saintLabel, saintsForDate, themeLabels, validDate } from '../src/shared.ts';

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
test('saint fallback covers every local calendar day, including leap day', () => {
  for (let i = 0; i < 366; i++) {
    const date = new Date(Date.UTC(2024, 0, 1 + i)).toISOString().slice(0, 10);
    assert.ok(saintsForDate(date).length > 0, date);
  }
  assert.deepEqual(saintsForDate('2026-11-30'), ['Andrew']);
  assert.deepEqual(saintsForDate('2026-12-01'), ['Eligius']);
  assert.equal(saintLabel('Andrew'), 'Saint Andrew');
  assert.equal(saintLabel('The Epiphany of Our Lord'), 'The Epiphany of Our Lord');
});
test('saint API data must match the requested local day and contain usable names', () => {
  assert.deepEqual(parseSaintNames({ date: '12-01', saints: [{ name: ' Eligius ' }, { name: null }] }, '2026-12-01'), ['Eligius']);
  assert.deepEqual(parseSaintNames({ date: '11-30', saints: [{ name: 'Andrew' }] }, '2026-12-01'), []);
  assert.deepEqual(parseSaintNames(null, '2026-12-01'), []);
  assert.deepEqual(parseSaintNames({ date: '12-01', saints: 'invalid' }, '2026-12-01'), []);
});
test('new wallpaper themes and font preferences survive normalization; old settings keep the default pairing', () => {
  for (const theme of ['abstract', 'textures', 'christmas', 'fall', 'winter', 'spring', 'summer'] as const) assert.equal(normalizeSettings({ theme }).theme, theme);
  for (const fontPair of Object.keys(fontPairs) as (keyof typeof fontPairs)[]) assert.equal(normalizeSettings({ fontPair }).fontPair, fontPair);
  assert.equal(normalizeSettings({}).fontPair, 'inter-newsreader');
  assert.equal(normalizeSettings({ fontPair: '__proto__' as 'inter-newsreader' }).fontPair, 'inter-newsreader');
  assert.equal(themeLabels.abstract, 'Abstract');
});
