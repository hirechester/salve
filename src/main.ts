import './style.css';
import { defaults, fallbackQuote, gospelForDate, localDate, normalizeSettings, saintInvocation, saintLabel, saintsForDate, themeLabels, type Day, type Photo, type SaintDetails, type Settings, type Weather } from './shared';
import { createFontPicker } from './font-picker';
import { prepareLocalWallpaper, readLocalWallpaper, saveLocalWallpaper } from './local-wallpaper';
import { initializeSafariSetup } from './safari-setup';
import { initializeChromeSetup } from './chrome-setup';
import { initializeEdgeSetup } from './edge-setup';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const input = (id: string) => $<HTMLInputElement>(id);
const select = (id: string) => $<HTMLSelectElement>(id);
const storage = {
  get<T>(key: string): T | null { try { return JSON.parse(localStorage.getItem(`salve:${key}`) || 'null') as T | null; } catch { return null; } },
  set(key: string, value: unknown) { try { localStorage.setItem(`salve:${key}`, JSON.stringify(value)); } catch { /* The page also works without persistent storage. */ } },
};
let settings = normalizeSettings(storage.get<Settings>('settings') || defaults);
let today = localDate();
let day: Day | null = null;
let wallpaperReady = false;
let photoBusy = false;
const photoCooldownMs = 30_000;
let photoCooldownUntil = 0;
let photoCooldownTimer: ReturnType<typeof setTimeout> | undefined;
function photoCooldownSeconds() {
  const saved = storage.get<number>('photo-cooldown');
  if (typeof saved === 'number' && Number.isFinite(saved) && saved <= Date.now() + 60_000) photoCooldownUntil = Math.max(photoCooldownUntil, saved);
  return Math.max(0, Math.ceil((photoCooldownUntil - Date.now()) / 1000));
}
function renderPhotoCooldown() {
  clearTimeout(photoCooldownTimer);
  const seconds = photoCooldownSeconds();
  const message = seconds ? `Another wallpaper in ${seconds}s.` : 'Shuffle and theme changes share a 30-second pause.';
  $<HTMLButtonElement>('next-photo').disabled = photoBusy || seconds > 0;
  $('next-photo').title = seconds ? `Next wallpaper in ${seconds}s` : 'Next wallpaper';
  $('next-photo').setAttribute('aria-label', $('next-photo').title);
  select('theme').disabled = !!localWallpaper || photoBusy || seconds > 0;
  $('wallpaper-cooldown').textContent = localWallpaper ? '' : message;
  if (seconds) photoCooldownTimer = setTimeout(() => {
    renderPhotoCooldown();
    if (!photoCooldownSeconds()) void loadPhoto();
  }, 1000);
}
function startPhotoCooldown() {
  photoCooldownUntil = Date.now() + photoCooldownMs;
  storage.set('photo-cooldown', photoCooldownUntil);
  renderPhotoCooldown();
}
let photoGeneration = 0;
let weatherGeneration = 0;
let dayGeneration = 0;
let currentPhoto = storage.get<{ photo: Photo; date: string; theme: string }>('photo');
let localWallpaper = readLocalWallpaper();
let fallbackDate: string | null = null;
let initialWallpaperTimer: ReturnType<typeof setTimeout> | undefined;
const settingsDialog = $<HTMLDialogElement>('settings-dialog');
const saintDialog = $<HTMLDialogElement>('saint-dialog');
let saintRequest = 0;
for (const [value, label] of Object.entries(themeLabels).sort((a, b) => a[1].localeCompare(b[1]))) select('theme').add(new Option(label, value));
const fontPicker = createFontPicker($('font-picker'));
const svg = (content: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
const icons = {
  next: svg('<path d="m17 3 4 4-4 4M3 17h3c5 0 7-10 12-10h3M17 21l4-4-4-4M3 7h3c2 0 3 1 4 3M14 14c1 2 2 3 4 3h3"/>'),
  pin: svg('<path d="m16 3 5 5-4 1-3 5v3l-3-3-7 7 7-7-4-4h3l5-3z"/>'),
  settings: svg('<path d="m9.5 3-.6 2.1-1.5.9-2.1-.5-2.5 4.3 1.5 1.5v1.8l-1.5 1.5 2.5 4.3 2.1-.5 1.5.9.6 2.1h5l.6-2.1 1.5-.9 2.1.5 2.5-4.3-1.5-1.5v-1.8l1.5-1.5-2.5-4.3-2.1.5-1.5-.9-.6-2.1z"/><circle cx="12" cy="12" r="3"/>'),
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'),
  moon: svg('<path d="M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11Z"/>'),
  cloud: svg('<path d="M6 18h12a4 4 0 0 0 .3-8 6.5 6.5 0 0 0-12.6 0A4 4 0 0 0 6 18Z"/>'),
  rain: svg('<path d="M6 15a4 4 0 0 1-.3-8 6.5 6.5 0 0 1 12.6 0A4 4 0 0 1 18 15M8 18l-1 3m5-3-1 3m5-3-1 3"/>'),
  snow: svg('<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3"/>'),
};
$('next-photo').innerHTML = icons.next;
$('pin-photo').innerHTML = icons.pin;
$('open-settings').innerHTML = icons.settings;
$('weather-icon').innerHTML = icons.cloud;

let toastTimer: ReturnType<typeof setTimeout>;
function toast(message: string) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3000);
}
async function api<T>(url: string, options?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
  const data = await r.json();
  if (r.status === 429 && url.startsWith('/api/photos')) {
    photoCooldownUntil = Date.now() + 60_000;
    storage.set('photo-cooldown', photoCooldownUntil);
    renderPhotoCooldown();
  }
  if (!r.ok) throw new Error(data.error || 'Please try again in a moment.');
  return data as T;
}
function clock() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hourCycle: settings.hour24 ? 'h23' : 'h12' }).formatToParts(now);
  $('clock-digits').textContent = parts.filter(p => p.type !== 'dayPeriod').map(p => p.value).join('').trim();
  $('clock-period').textContent = parts.find(p => p.type === 'dayPeriod')?.value || '';
  $('clock-period').hidden = settings.hour24 || !settings.showAmPm;
  $('clock').setAttribute('aria-label', now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: !settings.hour24 }));
  $('date').textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const date = localDate(now);
  if (today !== date) {
    today = date;
    day = null;
    renderDay();
    void loadDay();
    void loadPhoto();
  }
}
function renderDay() {
  const primary = day?.events?.[0];
  const saint = (day?.saints || saintsForDate(today))[0];
  $('celebration').hidden = !settings.showCalendar;
  $('day-unavailable').hidden = !settings.showCalendar || day?.calendarAvailable !== false;
  $('daily-quote').hidden = !settings.showQuote;
  const quote = day?.quote || fallbackQuote(today);
  $('quote-text').textContent = `“${quote.text}”`;
  $('quote-source').textContent = quote.attribution.replace(/ · Douay-Rheims$/, '');
  const liturgicalDay = day?.liturgicalDay || primary?.season || '';
  $('celebration-name').textContent = liturgicalDay;
  $('celebration-name').hidden = !liturgicalDay;
  const gospel = day?.gospel || gospelForDate(today);
  $('daily-gospel').textContent = gospel.reference ? `Today’s Gospel · ${gospel.reference}` : 'Today’s Gospel';
  $<HTMLAnchorElement>('daily-gospel').href = gospelForDate(today, gospel.reference).url;
  $('saint-invocation').textContent = saint ? saintInvocation(saint) : '';
  $('saint-invocation').hidden = !saint;
}
async function loadDay() {
  const generation = ++dayGeneration;
  const date = today;
  const cached = storage.get<Day>('day');
  if (cached?.date === date) { day = cached; renderDay(); }
  if (!settings.showCalendar && !settings.showQuote) return;
  try {
    const data = await api<Day>(`/api/day?date=${date}&v=5`);
    if (generation !== dayGeneration || date !== today) return;
    day = data;
    storage.set('day', day);
    renderDay();
  } catch {
    if (generation !== dayGeneration) return;
    if (!day) day = { date, events: [], saints: saintsForDate(date), saintsSource: 'bundled', quote: fallbackQuote(date), calendarAvailable: false };
    renderDay();
  }
}
function renderSaintDetails(details: SaintDetails) {
  $('saint-modal-name').textContent = saintLabel(details.name);
  $('saint-feast-day').textContent = details.feastDay;
  for (const [id, value] of [['saint-era', details.era], ['saint-legacy', details.legacy]] as const) {
    $(id).textContent = value || '';
    $(id).hidden = !value;
  }
  $('saint-summary').textContent = details.summary || 'A biography isn’t available right now. Please try again later.';
  $('saint-patronage').textContent = details.patronage.join(', ');
  $('saint-patronage-section').hidden = !details.patronage.length;
  const wiki = $<HTMLAnchorElement>('saint-wikipedia');
  wiki.hidden = !details.wikipedia;
  if (details.wikipedia) wiki.href = details.wikipedia;
  const image = $<HTMLImageElement>('saint-image');
  const hasImage = !!details.image && !!details.imageCredit;
  $('saint-portrait').hidden = !hasImage;
  if (hasImage) {
    image.alt = saintLabel(details.name);
    image.src = details.image!;
    const credit = $<HTMLAnchorElement>('saint-image-credit');
    credit.textContent = `${details.imageCredit!.author} · ${details.imageCredit!.license}`;
    credit.href = details.imageCredit!.url;
  } else image.removeAttribute('src');
  $('saint-sidebar').hidden = !hasImage && !details.patronage.length;
  $('saint-article').classList.toggle('no-sidebar', $('saint-sidebar').hidden);
}
async function openSaint() {
  const date = today;
  const name = (day?.saints || saintsForDate(date))[0];
  if (!name) return;
  const request = ++saintRequest;
  renderSaintDetails({ name, feastDay: new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }), era: null, patronage: [], legacy: null, summary: 'Loading biography…', wikipedia: null, image: null, imageCredit: null });
  saintDialog.showModal();
  try {
    const details = await api<SaintDetails>(`/api/saint?date=${date}`);
    if (request === saintRequest && saintDialog.open) renderSaintDetails(details);
  } catch {
    if (request === saintRequest && saintDialog.open) $('saint-summary').textContent = 'A biography isn’t available right now. Please try again later.';
  }
}
$('saint-invocation').addEventListener('click', () => { void openSaint(); });
$('close-saint').addEventListener('click', () => saintDialog.close());
saintDialog.addEventListener('close', () => { saintRequest++; });
$<HTMLImageElement>('saint-image').addEventListener('error', () => {
  $('saint-portrait').hidden = true;
  $('saint-sidebar').hidden = $('saint-patronage-section').hidden;
  $('saint-article').classList.toggle('no-sidebar', $('saint-sidebar').hidden);
});
function weatherIcon(data: Weather) {
  if (data.code <= 1) return data.isDay ? icons.sun : icons.moon;
  if ([71, 73, 75, 77, 85, 86].includes(data.code)) return icons.snow;
  if (data.code >= 51) return icons.rain;
  return icons.cloud;
}
function renderWeather(data: Weather | null, stale = false) {
  $('temperature').textContent = data ? `${data.temperature}°` : '—°';
  $('weather-place').textContent = data ? `${data.place}${stale ? ' · cached' : ''}` : settings.zip ? 'Weather unavailable' : 'Set your location';
  $('weather-icon').innerHTML = data ? weatherIcon(data) : icons.cloud;
  $('weather').setAttribute('aria-label', data ? `${data.temperature} degrees ${data.units}, ${data.place}${stale ? ', last saved weather' : ''}. Change weather settings.` : 'Set your weather location');
}
async function loadWeather() {
  const generation = ++weatherGeneration;
  if (!settings.zip) { renderWeather(null); return; }
  const { zip, units } = settings;
  const cached = storage.get<{ zip: string; units: string; data: Weather; time: number; version?: number }>('weather');
  const matching = cached?.version === 2 && cached.zip === zip && cached.units === units ? cached : null;
  renderWeather(matching?.data || null, true);
  if (matching && Date.now() - matching.time < 15 * 60_000) { renderWeather(matching.data); return; }
  try {
    const data = await api<Weather>(`/api/weather?zip=${zip}&units=${units}&v=2`);
    if (generation !== weatherGeneration) return;
    renderWeather(data);
    storage.set('weather', { zip, units, data, time: Date.now(), version: 2 });
  } catch {
    if (generation === weatherGeneration) renderWeather(matching?.data || null, true);
  }
}
function creditedLink(text: string, href: string) {
  const a = document.createElement('a');
  a.textContent = text;
  const url = new URL(href);
  if (url.protocol !== 'https:' || !['unsplash.com', 'www.unsplash.com'].includes(url.hostname)) throw new Error('Invalid credit URL');
  url.searchParams.set('utm_source', 'salve');
  url.searchParams.set('utm_medium', 'referral');
  a.href = url.href; a.target = '_blank'; a.rel = 'noopener noreferrer';
  return a;
}
function finishInitialWallpaper() {
  clearTimeout(initialWallpaperTimer);
  document.documentElement.removeAttribute('data-wallpaper-pending');
}
function initialWallpaperFailed() {
  if (!document.documentElement.hasAttribute('data-wallpaper-pending') || localWallpaper) return;
  // Once fallback wins, ignore late automatic requests for this local day.
  fallbackDate = today;
  photoGeneration++;
  $('landscape').style.backgroundImage = "url('/wallpaper.jpg')";
  $('photo-credit').replaceChildren(document.createTextNode('Photo by '), creditedLink('Luca Bravo', 'https://unsplash.com/@lucabravo'), document.createTextNode(' on '), creditedLink('Unsplash', 'https://unsplash.com/'));
  finishInitialWallpaper();
}
async function displayPhoto(photo: Photo, isCurrent = () => true) {
  const url = new URL(photo.url);
  if (url.protocol !== 'https:' || url.hostname !== 'images.unsplash.com') throw new Error('Invalid photo URL');
  const image = new Image();
  image.src = photo.url;
  await Promise.race([image.decode(), new Promise<never>((_, reject) => setTimeout(() => reject(new Error('The photo is taking a moment to load.')), 12000))]);
  if (!isCurrent()) return;
  $('landscape').style.backgroundImage = `url(${JSON.stringify(photo.url)})`;
  $('photo-credit').replaceChildren(document.createTextNode('Photo by '), creditedLink(photo.author, photo.profile), document.createTextNode(' on '), creditedLink('Unsplash', photo.link));
  finishInitialWallpaper();
}
function renderPin() {
  const custom = !!localWallpaper;
  $('next-photo').hidden = custom;
  $('pin-photo').hidden = custom;
  document.querySelector<HTMLElement>('.control-divider')!.hidden = custom;
  $('photo-credit').hidden = custom;
  renderPhotoCooldown();
  input('keep-photo').disabled = custom;
  $('pin-photo').setAttribute('aria-pressed', String(settings.keepPhoto));
  $('pin-photo').setAttribute('aria-label', settings.keepPhoto ? 'Resume daily wallpapers' : 'Keep this photo');
  $('pin-photo').title = settings.keepPhoto ? 'Resume daily wallpapers' : 'Keep this photo';
}
function renderLocalWallpaper() {
  const custom = !!localWallpaper;
  document.documentElement.toggleAttribute('data-local-wallpaper', custom);
  if (localWallpaper) {
    finishInitialWallpaper();
    $('landscape').style.backgroundImage = `url(${JSON.stringify(localWallpaper)})`;
    $('wallpaper-status').textContent = 'Your own image is active. Remove it to return to daily wallpapers.';
  }
  $('choose-local-image').textContent = custom ? 'Replace image' : 'Choose image';
  $('remove-local-image').hidden = !custom;
  $('local-image-status').textContent = custom ? 'Saved on this browser. Daily rotation is paused.' : '';
  renderPin();
}
async function resumeWallpapers() {
  document.documentElement.style.removeProperty('--wallpaper-image');
  $('landscape').style.backgroundImage = '';
  const generation = photoGeneration;
  if (currentPhoto?.photo) {
    try { await displayPhoto(currentPhoto.photo, () => !localWallpaper && generation === photoGeneration); }
    catch { /* The bundled view remains available. */ }
  }
  if (!localWallpaper) await connectWallpapers();
}
$('choose-local-image').addEventListener('click', () => input('local-image').click());
input('local-image').addEventListener('change', async () => {
  const file = input('local-image').files?.[0];
  input('local-image').value = '';
  if (!file) return;
  $<HTMLButtonElement>('choose-local-image').disabled = true;
  $<HTMLButtonElement>('remove-local-image').disabled = true;
  $('local-image-status').textContent = 'Preparing your image…';
  try {
    const image = await prepareLocalWallpaper(file);
    saveLocalWallpaper(image);
    photoGeneration++;
    localWallpaper = image;
    renderLocalWallpaper();
  } catch (error) {
    $('local-image-status').textContent = error instanceof Error ? error.message : 'Could not save this image. Try another one.';
  } finally {
    $<HTMLButtonElement>('choose-local-image').disabled = false;
    $<HTMLButtonElement>('remove-local-image').disabled = false;
  }
});
$('remove-local-image').addEventListener('click', () => {
  try {
    saveLocalWallpaper(null);
    localWallpaper = null;
    photoGeneration++;
    renderLocalWallpaper();
    $('wallpaper-status').textContent = 'Reconnecting daily wallpapers…';
    void resumeWallpapers();
  } catch (error) {
    $('local-image-status').textContent = error instanceof Error ? error.message : 'Could not remove this image.';
  }
});
async function loadPhoto(manual = false) {
  // Serialize selection across tabs before checking and reserving the cooldown.
  if (navigator.locks) {
    await navigator.locks.request('salve:wallpaper', { ifAvailable: true }, async lock => {
      if (lock) await selectPhoto(manual);
    });
  } else await selectPhoto(manual);
}
async function selectPhoto(manual: boolean) {
  if (localWallpaper) return;
  if (!manual && fallbackDate === today) return;
  if (photoBusy) return;
  if (!manual && settings.keepPhoto) return;
  if (!manual && currentPhoto && currentPhoto.date === today && currentPhoto.theme === settings.theme) return;
  if (!wallpaperReady) {
    if (manual) toast('Connect Unsplash in Cloudflare to explore daily wallpapers.');
    return;
  }
  if (photoCooldownSeconds()) {
    renderPhotoCooldown();
    if (manual) toast(`Please wait ${photoCooldownSeconds()}s before choosing another wallpaper.`);
    return;
  }
  const generation = ++photoGeneration;
  photoBusy = true;
  startPhotoCooldown();
  const theme = settings.theme;
  try {
    let pool = storage.get<{ theme: string; photos: Photo[]; time: number }>('photo-pool');
    if (!pool || pool.theme !== theme || !pool.photos.length || Date.now() - pool.time > 7 * 86400000) {
      const result = await api<{ photos: Photo[] }>(`/api/photos?theme=${theme}`);
      pool = { theme, photos: result.photos, time: Date.now() };
    }
    const candidates = pool.photos.filter(p => p.id !== currentPhoto?.photo.id);
    const photo = candidates[Math.floor(Math.random() * candidates.length)];
    if (!photo) throw new Error('No new photos just yet. Please try again later.');
    if (generation !== photoGeneration) return;
    await displayPhoto(photo, () => !localWallpaper && generation === photoGeneration && theme === settings.theme);
    if (generation !== photoGeneration) return;
    currentPhoto = { photo, date: today, theme };
    storage.set('photo', currentPhoto);
    storage.set('photo-pool', { ...pool, photos: pool.photos.filter(p => p.id !== photo.id) });
    if (manual) { settings.keepPhoto = false; storage.set('settings', settings); renderPin(); }
    try { await api(`/api/photos/selected?id=${encodeURIComponent(photo.id)}${photo.downloadLocation ? `&downloadLocation=${encodeURIComponent(photo.downloadLocation)}` : ''}`, { method: 'POST' }); }
    catch { storage.set('pending-selection', photo.id); }
  } catch (error) {
    initialWallpaperFailed();
    if (manual) toast(error instanceof Error ? error.message : 'Your current view is staying with you for now.');
  } finally {
    photoBusy = false;
    renderPhotoCooldown();
    if (theme !== settings.theme) void loadPhoto();
  }
}
function applySettings() {
  document.documentElement.style.setProperty('--dim', String(settings.dim / 100));
  document.documentElement.dataset.fontPair = settings.fontPair;
  clock(); renderPin(); renderDay();
}
function openSettings() {
  renderLocalWallpaper();
  select('theme').value = settings.theme;
  fontPicker.setValue(settings.fontPair);
  input('zip').value = settings.zip;
  select('units').value = settings.units;
  input('hour24').checked = settings.hour24;
  input('show-ampm').checked = settings.showAmPm;
  $('show-ampm-row').hidden = settings.hour24;
  input('dim').value = String(settings.dim);
  $('dim-output').textContent = `${settings.dim}%`;
  input('keep-photo').checked = settings.keepPhoto;
  input('show-calendar').checked = settings.showCalendar;
  input('show-quote').checked = settings.showQuote;
  $('settings-error').hidden = true;
  settingsDialog.showModal();
}
$('open-settings').addEventListener('click', openSettings);
$('weather').addEventListener('click', () => { openSettings(); input('zip').focus(); });
$('close-settings').addEventListener('click', () => settingsDialog.close());
settingsDialog.addEventListener('close', () => {
  fontPicker.close();
  document.documentElement.style.setProperty('--dim', String(settings.dim / 100));
  document.documentElement.dataset.fontPair = settings.fontPair;
});
for (const dialog of [settingsDialog, saintDialog]) dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
});
input('hour24').addEventListener('change', () => { $('show-ampm-row').hidden = input('hour24').checked; });
input('font-pair').addEventListener('change', () => { document.documentElement.dataset.fontPair = input('font-pair').value; });
input('dim').addEventListener('input', () => {
  $('dim-output').textContent = `${input('dim').value}%`;
  document.documentElement.style.setProperty('--dim', String(Number(input('dim').value) / 100));
});
$('settings-form').addEventListener('submit', async e => {
  e.preventDefault();
  const save = settingsDialog.querySelector<HTMLButtonElement>('[type=submit]')!;
  const next = normalizeSettings({ theme: select('theme').value as Settings['theme'], fontPair: input('font-pair').value as Settings['fontPair'], zip: input('zip').value.trim(), units: select('units').value as Settings['units'], hour24: input('hour24').checked, showAmPm: input('show-ampm').checked, dim: Number(input('dim').value), keepPhoto: input('keep-photo').checked, showCalendar: input('show-calendar').checked, showQuote: input('show-quote').checked });
  save.disabled = true;
  $('settings-error').hidden = true;
  try {
    const checkThemeChange = () => {
      if (!localWallpaper && next.theme !== settings.theme && (photoBusy || photoCooldownSeconds())) {
        throw new Error(photoBusy ? 'Your wallpaper is still loading. Please wait a moment.' : `Please wait ${photoCooldownSeconds()}s before changing the wallpaper theme.`);
      }
    };
    checkThemeChange();
    if (next.zip && (next.zip !== settings.zip || next.units !== settings.units)) {
      const data = await api<Weather>(`/api/weather?zip=${next.zip}&units=${next.units}&v=2`);
      storage.set('weather', { zip: next.zip, units: next.units, data, time: Date.now(), version: 2 });
    }
    checkThemeChange();
    const themeChanged = next.theme !== settings.theme;
    if (themeChanged) { next.keepPhoto = false; photoGeneration++; }
    settings = next;
    storage.set('settings', settings);
    applySettings();
    settingsDialog.close();
    toast('A little more you. Settings saved.');
    void loadWeather(); void loadDay();
    if (themeChanged || !settings.keepPhoto) void loadPhoto(themeChanged);
  } catch (error) {
    $('settings-error').textContent = error instanceof Error ? error.message : 'Couldn’t save that location. Try again.';
    $('settings-error').hidden = false;
  } finally { save.disabled = false; }
});
$('next-photo').addEventListener('click', () => { void loadPhoto(true); });
$('pin-photo').addEventListener('click', () => {
  if (localWallpaper) return;
  settings.keepPhoto = !settings.keepPhoto;
  storage.set('settings', settings); renderPin();
  toast(settings.keepPhoto ? 'This view is yours to keep.' : 'Daily wallpapers resumed.');
  if (!settings.keepPhoto) void loadPhoto();
});
window.addEventListener('storage', e => {
  if (e.key === 'salve:photo-cooldown' || e.key === null) renderPhotoCooldown();
  if (e.key === 'salve:local-wallpaper' || e.key === null) {
    localWallpaper = readLocalWallpaper();
    photoGeneration++;
    renderLocalWallpaper();
    if (!localWallpaper) void resumeWallpapers();
  }
  if (e.key === 'salve:settings') { settings = normalizeSettings(storage.get<Settings>('settings') || defaults); applySettings(); void loadWeather(); void loadDay(); void loadPhoto(); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) { clock(); void loadWeather(); } });

applySettings();
renderLocalWallpaper();
initializeSafariSetup(() => { if (settingsDialog.open) settingsDialog.close(); });
initializeChromeSetup(() => { if (settingsDialog.open) settingsDialog.close(); });
initializeEdgeSetup(() => { if (settingsDialog.open) settingsDialog.close(); });
if (document.documentElement.hasAttribute('data-wallpaper-pending')) {
  initialWallpaperTimer = setTimeout(initialWallpaperFailed, 12000);
}
if (!localWallpaper && currentPhoto?.photo) {
  const saved = currentPhoto;
  void displayPhoto(saved.photo, () => !localWallpaper && currentPhoto === saved).catch(() => {
    if (localWallpaper || currentPhoto !== saved) return;
    currentPhoto = null;
    document.documentElement.style.setProperty('--wallpaper-image', 'none');
    document.documentElement.setAttribute('data-wallpaper-pending', '');
    initialWallpaperTimer = setTimeout(initialWallpaperFailed, 12000);
    void loadPhoto();
  });
}
void loadWeather(); void loadDay();
async function connectWallpapers() {
  if (localWallpaper) return;
  try {
    const status = await api<{ wallpapersConfigured: boolean }>('/api/status');
    if (localWallpaper) return;
    wallpaperReady = status.wallpapersConfigured;
    if (!wallpaperReady) initialWallpaperFailed();
    $('wallpaper-status').textContent = wallpaperReady ? 'Connected to Unsplash. A fresh photo each day.' : 'Daily themes are ready. Connect Unsplash in Cloudflare to enable them; your scenic background works now.';
    const pending = storage.get<string>('pending-selection');
    if (pending && wallpaperReady) {
      try { await api(`/api/photos/selected?id=${encodeURIComponent(pending)}`, { method: 'POST' }); storage.set('pending-selection', null); } catch { /* Retry on the next visit. */ }
    }
    void loadPhoto();
  } catch {
    initialWallpaperFailed();
    if (!localWallpaper) $('wallpaper-status').textContent = 'Your current background is available. Daily wallpapers will reconnect on your next visit.';
  }
}
if (!localWallpaper) void connectWallpapers();
setInterval(clock, 1000);
setInterval(() => { if (!document.hidden) void loadWeather(); }, 15 * 60_000);
