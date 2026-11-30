import './style.css';
import { colors, defaults, fallbackQuote, localDate, normalizeSettings, type Day, type Photo, type Settings, type Weather } from './shared';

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
let photoGeneration = 0;
let weatherGeneration = 0;
let dayGeneration = 0;
let currentPhoto = storage.get<{ photo: Photo; date: string; theme: string }>('photo');
const settingsDialog = $<HTMLDialogElement>('settings-dialog');
const dayDialog = $<HTMLDialogElement>('day-dialog');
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
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 6000);
}
async function api<T>(url: string, options?: RequestInit): Promise<T> {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || 'Please try again in a moment.');
  return data as T;
}
function clock() {
  const now = new Date();
  $('clock').textContent = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hourCycle: settings.hour24 ? 'h23' : 'h12' }).formatToParts(now).filter(p => p.type !== 'dayPeriod').map(p => p.value).join('').trim();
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
  $('celebration').hidden = !settings.showCalendar || !primary;
  $('day-unavailable').hidden = !settings.showCalendar || day?.calendarAvailable !== false;
  $('daily-quote').hidden = !settings.showQuote;
  const quote = day?.quote || fallbackQuote(today);
  $('quote-text').textContent = `“${quote.text}”`;
  $('quote-source').textContent = quote.attribution;
  $<HTMLAnchorElement>('quote-source').href = quote.url;
  if (!primary) return;
  $('celebration-name').textContent = primary.name;
  $('celebration-subtitle').textContent = [primary.rank, primary.season].filter(Boolean).join(' · ');
  $('liturgical-dot').style.backgroundColor = colors[primary.color] || colors.green;
  $('day-heading').textContent = primary.name;
  $('day-season').textContent = `${primary.rank} · ${primary.season}`;
  $('day-events').replaceChildren(...(day?.events || []).map(e => {
    const li = document.createElement('li');
    const dot = document.createElement('span');
    dot.className = 'liturgical-dot';
    dot.style.backgroundColor = colors[e.color] || colors.green;
    li.append(dot, document.createTextNode(e.name));
    const rank = document.createElement('small');
    rank.textContent = e.rank;
    li.append(rank);
    return li;
  }));
}
async function loadDay() {
  const generation = ++dayGeneration;
  const date = today;
  const cached = storage.get<Day>('day');
  if (cached?.date === date) { day = cached; renderDay(); }
  if (!settings.showCalendar && !settings.showQuote) return;
  try {
    const data = await api<Day>(`/api/day?date=${date}`);
    if (generation !== dayGeneration || date !== today) return;
    day = data;
    storage.set('day', day);
    renderDay();
  } catch {
    if (generation !== dayGeneration) return;
    if (!day) day = { date, events: [], quote: fallbackQuote(date), calendarAvailable: false };
    renderDay();
  }
}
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
  const cached = storage.get<{ zip: string; units: string; data: Weather; time: number }>('weather');
  const matching = cached?.zip === zip && cached.units === units ? cached : null;
  renderWeather(matching?.data || null, true);
  if (matching && Date.now() - matching.time < 15 * 60_000) { renderWeather(matching.data); return; }
  try {
    const data = await api<Weather>(`/api/weather?zip=${zip}&units=${units}`);
    if (generation !== weatherGeneration) return;
    renderWeather(data);
    storage.set('weather', { zip, units, data, time: Date.now() });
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
async function displayPhoto(photo: Photo, isCurrent = () => true) {
  const url = new URL(photo.url);
  if (url.protocol !== 'https:' || url.hostname !== 'images.unsplash.com') throw new Error('Invalid photo URL');
  const image = new Image();
  image.src = photo.url;
  await Promise.race([image.decode(), new Promise<never>((_, reject) => setTimeout(() => reject(new Error('The photo is taking a moment to load.')), 12000))]);
  if (!isCurrent()) return;
  $('landscape').style.backgroundImage = `url(${JSON.stringify(photo.url)})`;
  $('photo-credit').replaceChildren(document.createTextNode('Photo by '), creditedLink(photo.author, photo.profile), document.createTextNode(' on '), creditedLink('Unsplash', photo.link));
}
function renderPin() {
  $('pin-photo').setAttribute('aria-pressed', String(settings.keepPhoto));
  $('pin-photo').setAttribute('aria-label', settings.keepPhoto ? 'Resume daily wallpapers' : 'Keep this photo');
  $('pin-photo').title = settings.keepPhoto ? 'Resume daily wallpapers' : 'Keep this photo';
}
async function loadPhoto(manual = false) {
  if (photoBusy) return;
  if (!manual && settings.keepPhoto) return;
  if (!manual && currentPhoto && currentPhoto.date === today && currentPhoto.theme === settings.theme) return;
  if (!wallpaperReady) {
    if (manual) toast('Connect Unsplash in Cloudflare to explore daily wallpapers.');
    return;
  }
  const generation = ++photoGeneration;
  photoBusy = true;
  $<HTMLButtonElement>('next-photo').disabled = true;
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
    await displayPhoto(photo, () => generation === photoGeneration && theme === settings.theme);
    if (generation !== photoGeneration) return;
    currentPhoto = { photo, date: today, theme };
    storage.set('photo', currentPhoto);
    storage.set('photo-pool', { ...pool, photos: pool.photos.filter(p => p.id !== photo.id) });
    if (manual) { settings.keepPhoto = false; storage.set('settings', settings); renderPin(); }
    try { await api(`/api/photos/selected?id=${encodeURIComponent(photo.id)}`, { method: 'POST' }); }
    catch { storage.set('pending-selection', photo.id); }
  } catch (error) {
    if (manual) toast(error instanceof Error ? error.message : 'Your current view is staying with you for now.');
  } finally {
    photoBusy = false;
    $<HTMLButtonElement>('next-photo').disabled = false;
    if (theme !== settings.theme) void loadPhoto();
  }
}
function applySettings() {
  document.documentElement.style.setProperty('--dim', String(settings.dim / 100));
  clock(); renderPin(); renderDay();
}
function openSettings() {
  select('theme').value = settings.theme;
  input('zip').value = settings.zip;
  select('units').value = settings.units;
  input('hour24').checked = settings.hour24;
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
settingsDialog.addEventListener('close', () => document.documentElement.style.setProperty('--dim', String(settings.dim / 100)));
for (const dialog of [settingsDialog, dayDialog]) dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
});
$('celebration').addEventListener('click', () => dayDialog.showModal());
$('close-day').addEventListener('click', () => dayDialog.close());
input('dim').addEventListener('input', () => {
  $('dim-output').textContent = `${input('dim').value}%`;
  document.documentElement.style.setProperty('--dim', String(Number(input('dim').value) / 100));
});
$('settings-form').addEventListener('submit', async e => {
  e.preventDefault();
  const save = settingsDialog.querySelector<HTMLButtonElement>('[type=submit]')!;
  const next = normalizeSettings({ theme: select('theme').value as Settings['theme'], zip: input('zip').value.trim(), units: select('units').value as Settings['units'], hour24: input('hour24').checked, dim: Number(input('dim').value), keepPhoto: input('keep-photo').checked, showCalendar: input('show-calendar').checked, showQuote: input('show-quote').checked });
  save.disabled = true;
  $('settings-error').hidden = true;
  try {
    if (next.zip && (next.zip !== settings.zip || next.units !== settings.units)) {
      const data = await api<Weather>(`/api/weather?zip=${next.zip}&units=${next.units}`);
      storage.set('weather', { zip: next.zip, units: next.units, data, time: Date.now() });
    }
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
  settings.keepPhoto = !settings.keepPhoto;
  storage.set('settings', settings); renderPin();
  toast(settings.keepPhoto ? 'This view is yours to keep.' : 'Daily wallpapers resumed.');
  if (!settings.keepPhoto) void loadPhoto();
});
window.addEventListener('storage', e => {
  if (e.key === 'salve:settings') { settings = normalizeSettings(storage.get<Settings>('settings') || defaults); applySettings(); void loadWeather(); void loadDay(); void loadPhoto(); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) { clock(); void loadWeather(); } });

applySettings();
if (currentPhoto?.photo) {
  const saved = currentPhoto;
  void displayPhoto(saved.photo, () => currentPhoto === saved).catch(() => {
    if (currentPhoto !== saved) return;
    currentPhoto = null;
    document.documentElement.style.removeProperty('--wallpaper-image');
    void loadPhoto();
  });
}
void loadWeather(); void loadDay();
void api<{ wallpapersConfigured: boolean }>('/api/status').then(async status => {
  wallpaperReady = status.wallpapersConfigured;
  $('wallpaper-status').textContent = wallpaperReady ? 'Connected to Unsplash. A fresh photo each day.' : 'Daily themes are ready. Connect Unsplash in Cloudflare to enable them; your scenic background works now.';
  const pending = storage.get<string>('pending-selection');
  if (pending && wallpaperReady) {
    try { await api(`/api/photos/selected?id=${encodeURIComponent(pending)}`, { method: 'POST' }); storage.set('pending-selection', null); } catch { /* Retry on the next visit. */ }
  }
  void loadPhoto();
}).catch(() => { $('wallpaper-status').textContent = 'Your current background is available. Daily wallpapers will reconnect on your next visit.'; });
setInterval(clock, 1000);
setInterval(() => { if (!document.hidden) void loadWeather(); }, 15 * 60_000);
