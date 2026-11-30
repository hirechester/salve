import bundledSaintNames from './data/saints.json';

export const themes = {
  abstract: 'abstract art pattern',
  christmas: 'christmas festive landscape',
  churches: 'catholic church cathedral architecture',
  fall: 'autumn fall foliage landscape',
  forests: 'forest woodland landscape',
  nature: 'peaceful landscape nature',
  mountains: 'mountain landscape',
  ocean: 'ocean coast landscape',
  spring: 'spring flowers landscape',
  summer: 'summer landscape',
  textures: 'natural texture pattern',
  winter: 'winter snow landscape',
} as const;
export const themeLabels: Record<keyof typeof themes, string> = {
  abstract: 'Abstract', christmas: 'Christmas', churches: 'Churches & sacred architecture', fall: 'Fall', forests: 'Forests',
  nature: 'Mixed nature', mountains: 'Mountains', ocean: 'Ocean', spring: 'Spring', summer: 'Summer', textures: 'Textures', winter: 'Winter',
};
export const fontPairs = {
  'inter-newsreader': 'Inter + Newsreader',
  'lato-lora': 'Lato + Lora',
  'manrope-dm-serif': 'Manrope + DM Serif Display',
  'dm-sans-libre': 'DM Sans + Libre Baskerville',
  'source-sans-crimson': 'Source Sans 3 + Crimson Pro',
  'playfair-lato': 'Playfair Display + Lato',
  'cormorant-inter': 'Cormorant Garamond + Inter',
  'bodoni-dm-sans': 'Bodoni Moda + DM Sans',
  'fraunces-manrope': 'Fraunces + Manrope',
  'eb-garamond-source-sans': 'EB Garamond + Source Sans 3',
} as const;
export type FontPair = keyof typeof fontPairs;
export const serifClockPairs: readonly FontPair[] = ['playfair-lato', 'cormorant-inter', 'bodoni-dm-sans', 'fraunces-manrope', 'eb-garamond-source-sans'];
export type Theme = keyof typeof themes;
export type Quote = { text: string; attribution: string; url: string };
export type Celebration = { name: string; color: string; rank: string; grade: number; season: string };
export type Gospel = { reference: string | null; url: string };
export type SaintDetails = { name: string; feastDay: string; era: string | null; patronage: string[]; legacy: string | null; summary: string | null; wikipedia: string | null; image: string | null; imageCredit: { author: string; license: string; url: string } | null };
export type Day = { date: string; events: Celebration[]; liturgicalDay?: string; saints: string[]; saintsSource: 'live' | 'bundled'; gospel?: Gospel; quote: Quote; calendarAvailable: boolean };
export type Photo = { downloadLocation?: string; id: string; url: string; author: string; profile: string; link: string; description: string };
export type Weather = { temperature: number; code: number; isDay: boolean; place: string; units: string };
export type Settings = { theme: Theme; fontPair: FontPair; zip: string; units: 'fahrenheit' | 'celsius'; hour24: boolean; showAmPm: boolean; dim: number; keepPhoto: boolean; showCalendar: boolean; showQuote: boolean };
export const defaults: Settings = { theme: 'nature', fontPair: 'inter-newsreader', zip: '', units: 'fahrenheit', hour24: false, showAmPm: false, dim: 25, keepPhoto: false, showCalendar: true, showQuote: true };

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
    fontPair: input.fontPair && Object.hasOwn(fontPairs, input.fontPair) ? input.fontPair : defaults.fontPair,
    zip: typeof input.zip === 'string' && /^\d{5}$/.test(input.zip) ? input.zip : '',
    units: input.units === 'celsius' ? 'celsius' : 'fahrenheit',
    hour24: input.hour24 === true,
    showAmPm: input.showAmPm === true,
    dim: typeof input.dim === 'number' && Number.isFinite(input.dim) ? Math.min(65, Math.max(10, input.dim)) : 25,
    keepPhoto: input.keepPhoto === true,
    showCalendar: input.showCalendar !== false,
    showQuote: input.showQuote !== false,
  };
}
export function saintsForDate(date: string): string[] {
  const names: Record<string, string[]> = bundledSaintNames;
  return names[date.slice(5)] || [];
}
export function parseSaintNames(data: unknown, date: string): string[] {
  if (!data || typeof data !== 'object' || !('date' in data) || data.date !== date.slice(5) || !('saints' in data) || !Array.isArray(data.saints)) return [];
  return data.saints.flatMap((saint: unknown) => {
    if (!saint || typeof saint !== 'object' || !('name' in saint) || typeof saint.name !== 'string') return [];
    const name = saint.name.trim();
    return name && name.length <= 200 ? [name] : [];
  });
}
export function saintLabel(name: string): string {
  return /^(?:saint\b|saints\b|st[.\s]|sts[.\s]|blessed\b|bl[.\s]|the\b|all\b|our\b)/i.test(name) ? name : `Saint ${name}`;
}
export function saintInvocation(name: string): string {
  const label = saintLabel(name);
  if (/^(?:the\b|our\b|all souls\b)/i.test(name)) return label;
  return `${label}, ${/^(?:saints\b|sts[.\s]|all saints\b)/i.test(label) ? 'orate' : 'ora'} pro nobis`;
}
export function gospelForDate(date: string, reference: string | null = null): Gospel {
  return { reference, url: `https://bible.usccb.org/bible/readings/${date.slice(5, 7)}${date.slice(8, 10)}${date.slice(2, 4)}.cfm` };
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
type LitcalEvent = { event_key?: string; name: string; year: number; month: number; day: number; grade: number; grade_lcl?: string; color?: string[]; liturgical_season?: string; liturgical_season_lcl?: string; is_vigil_mass?: boolean };
export function liturgicalDayForDate(events: LitcalEvent[], date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const current = events.filter(e => e.year === year && e.month === month && e.day === day && !e.is_vigil_mass);
  const weekdayEvent = current.find(e => e.grade === 0);
  if (weekdayEvent) return weekdayEvent.name;
  const primary = [...current].sort((a, b) => b.grade - a.grade)[0];
  if (!primary) return '';
  const timestamp = Date.UTC(year, month - 1, day, 12);
  const dayOfWeek = new Date(timestamp).getUTCDay();
  const weekday = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dayOfWeek];
  const dayMs = 86400000;
  const anchor = (key: string) => {
    const event = events.find(e => e.event_key === key && !e.is_vigil_mass);
    return event ? Date.UTC(event.year, event.month - 1, event.day, 12) : null;
  };
  const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] || 'th'}`;
  const weekLabel = (week: number, season: string) => dayOfWeek === 0
    ? `${ordinal(week)} Sunday ${season === 'Ordinary Time' ? 'in' : 'of'} ${season}`
    : `${weekday} of the ${ordinal(week)} Week of ${season}`;
  const season = primary.liturgical_season;
  const advent = anchor('Advent1');
  const easter = anchor('Easter');
  const ashWednesday = anchor('AshWednesday');
  const baptism = anchor('BaptismLord');
  if (season === 'ADVENT' && advent !== null) return weekLabel(Math.floor((timestamp - advent) / (7 * dayMs)) + 1, 'Advent');
  if (easter !== null) {
    const untilEaster = Math.round((easter - timestamp) / dayMs);
    if (untilEaster === 3) return 'Holy Thursday';
    if (untilEaster === 2) return 'Good Friday';
    if (untilEaster === 1) return 'Holy Saturday';
    if (untilEaster === 0) return 'Easter Sunday';
    if (untilEaster === -49) return 'Pentecost Sunday';
    if (season === 'LENT') {
      if (untilEaster <= 7) return dayOfWeek === 0 ? 'Palm Sunday' : `${weekday} of Holy Week`;
      const firstSunday = easter - 42 * dayMs;
      if (timestamp < firstSunday) return timestamp === ashWednesday ? 'Ash Wednesday' : `${weekday} after Ash Wednesday`;
      return weekLabel(Math.floor((timestamp - firstSunday) / (7 * dayMs)) + 1, 'Lent');
    }
    if (season === 'EASTER') {
      const sinceEaster = Math.round((timestamp - easter) / dayMs);
      if (sinceEaster < 7) return `${weekday} within the Octave of Easter`;
      return weekLabel(Math.floor(sinceEaster / 7) + 1, 'Easter');
    }
  }
  if (season === 'ORDINARY_TIME') {
    if (baptism !== null && ashWednesday !== null && timestamp < ashWednesday) {
      const firstSunday = baptism - new Date(baptism).getUTCDay() * dayMs;
      return weekLabel(Math.floor((timestamp - firstSunday) / (7 * dayMs)) + 1, 'Ordinary Time');
    }
    if (advent !== null) {
      const sunday = timestamp - dayOfWeek * dayMs;
      return weekLabel(34 - Math.round((advent - 7 * dayMs - sunday) / (7 * dayMs)), 'Ordinary Time');
    }
  }
  if (season === 'CHRISTMAS') return `${weekday} in Christmas Time`;
  return primary.liturgical_season_lcl || titleCase((season || '').replaceAll('_', ' '));
}
export function celebrationsForDate(events: LitcalEvent[], date: string): Celebration[] {
  const [year, month, day] = date.split('-').map(Number);
  return events.filter(e => e.year === year && e.month === month && e.day === day && !e.is_vigil_mass)
    .sort((a, b) => b.grade - a.grade)
    .map(e => ({ name: e.name, color: e.color?.[0] || 'green', rank: titleCase(e.grade_lcl || (e.grade === 0 ? 'Weekday' : 'Celebration')), grade: e.grade, season: titleCase(e.liturgical_season_lcl || e.liturgical_season || '') }));
}
function titleCase(text: string) { return text.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase()); }
