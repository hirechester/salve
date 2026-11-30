export const themes = {
  nature: 'peaceful landscape nature',
  mountains: 'mountain landscape',
  forests: 'forest woodland landscape',
  ocean: 'ocean coast landscape',
  churches: 'catholic church cathedral architecture',
} as const;
export type Theme = keyof typeof themes;
export type Quote = { text: string; attribution: string; url: string };
export type Celebration = { name: string; color: string; rank: string; grade: number; season: string };
export type Day = { date: string; events: Celebration[]; quote: Quote; calendarAvailable: boolean };
export type Photo = { id: string; url: string; author: string; profile: string; link: string; description: string };
export type Weather = { temperature: number; code: number; isDay: boolean; place: string; units: string };
export type Settings = { theme: Theme; zip: string; units: 'fahrenheit' | 'celsius'; hour24: boolean; dim: number; keepPhoto: boolean; showCalendar: boolean; showQuote: boolean };
export const defaults: Settings = { theme: 'nature', zip: '', units: 'fahrenheit', hour24: false, dim: 25, keepPhoto: false, showCalendar: true, showQuote: true };
export const colors: Record<string, string> = { red: '#cb8171', white: '#eee9d6', green: '#9db684', purple: '#b49bc9', rose: '#d8a0b1', black: '#6b726b' };

export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function validDate(value: string): boolean {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}
export function normalizeSettings(input: Partial<Settings>): Settings {
  return {
    theme: input.theme && Object.hasOwn(themes, input.theme) ? input.theme : defaults.theme,
    zip: typeof input.zip === 'string' && /^\d{5}$/.test(input.zip) ? input.zip : '',
    units: input.units === 'celsius' ? 'celsius' : 'fahrenheit',
    hour24: input.hour24 === true,
    dim: typeof input.dim === 'number' && Number.isFinite(input.dim) ? Math.min(65, Math.max(10, input.dim)) : 25,
    keepPhoto: input.keepPhoto === true,
    showCalendar: input.showCalendar !== false,
    showQuote: input.showQuote !== false,
  };
}
// Douay-Rheims, a public-domain Catholic translation. Psalms use its numbering.
const scripture = [
  ['Be still and see that I am God.', 'Psalm 45:11'],
  ['The Lord is my shepherd: and I shall want nothing.', 'Psalm 22:1'],
  ['Let all your things be done in charity.', '1 Corinthians 16:14'],
  ['Blessed are the peacemakers: for they shall be called children of God.', 'Matthew 5:9'],
  ['For where thy treasure is, there is thy heart also.', 'Matthew 6:21'],
  ['I can do all things in him who strengtheneth me.', 'Philippians 4:13'],
  ['Rejoice in the Lord always; again, I say, rejoice.', 'Philippians 4:4'],
  ['We love God, because God first hath loved us.', '1 John 4:19'],
];
export function fallbackQuote(date: string): Quote {
  const day = Math.floor(new Date(`${date}T12:00:00Z`).valueOf() / 86400000);
  const [text, reference] = scripture[((day % scripture.length) + scripture.length) % scripture.length];
  return { text, attribution: `${reference} · Douay-Rheims`, url: `https://www.biblegateway.com/passage/?search=${encodeURIComponent(reference)}&version=DRA` };
}
type LitcalEvent = { name: string; year: number; month: number; day: number; grade: number; grade_lcl?: string; color?: string[]; liturgical_season?: string; liturgical_season_lcl?: string; is_vigil_mass?: boolean };
export function celebrationsForDate(events: LitcalEvent[], date: string): Celebration[] {
  const [year, month, day] = date.split('-').map(Number);
  return events.filter(e => e.year === year && e.month === month && e.day === day && !e.is_vigil_mass)
    .sort((a, b) => b.grade - a.grade)
    .map(e => ({ name: e.name, color: e.color?.[0] || 'green', rank: titleCase(e.grade_lcl || (e.grade === 0 ? 'Weekday' : 'Celebration')), grade: e.grade, season: titleCase(e.liturgical_season_lcl || e.liturgical_season || '') }));
}
function titleCase(text: string) { return text.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase()); }
