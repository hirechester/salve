import { celebrationsForDate, fallbackQuote, gospelForDate, liturgicalDayForDate, parseSaintNames, saintsForDate, themes, validDate, type Day, type Photo, type SaintDetails, type Weather } from './shared';
import { usStateAbbreviations } from './us-states';

class ApiError extends Error {
  constructor(message: string, public status = 502) { super(message); }
}
function json(data: unknown, status = 200, ttl = 0): Response {
  return Response.json(data, { status, headers: { 'Cache-Control': ttl ? `public, max-age=${ttl}` : 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}
async function upstream<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new ApiError('This source is temporarily unavailable. Please try again shortly.');
  return response.json() as Promise<T>;
}
async function cached<T>(url: string, ttl: number, ctx: ExecutionContext, load: () => Promise<T>): Promise<T> {
  const cache = caches.default;
  const key = new Request(url);
  const hit = await cache.match(key);
  if (hit) return hit.json() as Promise<T>;
  const value = await load();
  ctx.waitUntil(cache.put(key, json(value, 200, ttl)).catch(() => console.warn(JSON.stringify({ event: 'cache_write_failed' }))));
  return value;
}
async function dayData(date: string, origin: string, ctx: ExecutionContext): Promise<Day> {
  const year = date.slice(0, 4);
  const quoteUrl = `https://cpbjr.github.io/catholic-readings-api/liturgical-calendar/${year}/${date.slice(5)}.json`;
  const [calendar, devotional, dailySaints, readings] = await Promise.allSettled([
    cached(`${origin}/_cache/calendar/US/${year}`, 86400, ctx, () => upstream<{ litcal: Parameters<typeof celebrationsForDate>[0] }>(`https://litcal.johnromanodorazio.com/api/v5/calendar/nation/US/${year}?year_type=CIVIL`, { headers: { Accept: 'application/json', 'Accept-Language': 'en-US' } })),
    cached(`${origin}/_cache/quote/${date}`, 86400, ctx, () => upstream<{ date: string; celebration?: { name?: string; quote?: string } }>(quoteUrl)),
    cached(`${origin}/_cache/saints/${date.slice(5)}`, 86400, ctx, async () => {
      const data = await upstream<unknown>(`https://acoci86.github.io/daily-saints/api/v1/saints/${date.slice(5)}.json`);
      const names = parseSaintNames(data, date);
      if (!names.length) throw new ApiError('Daily saints are temporarily unavailable.');
      return names;
    }),
    cached(`${origin}/_cache/readings/${date}`, 86400, ctx, () => upstream<{ date: string; readings?: { gospel?: string } }>(`https://cpbjr.github.io/catholic-readings-api/readings/${year}/${date.slice(5)}.json`)),
  ]);
  const events = calendar.status === 'fulfilled' && Array.isArray(calendar.value.litcal) ? celebrationsForDate(calendar.value.litcal, date) : [];
  let quote = fallbackQuote(date);
  if (devotional.status === 'fulfilled' && devotional.value.date === date) {
    const c = devotional.value.celebration;
    if (typeof c?.quote === 'string' && c.quote.trim().length > 5 && c.quote.length < 300 && c.name) {
      quote = { text: c.quote.trim().replace(/^[“"]|[”"]$/g, ''), attribution: c.name, url: quoteUrl };
    }
  }
  const saints = dailySaints.status === 'fulfilled' ? dailySaints.value : saintsForDate(date);
  const gospelReference = readings.status === 'fulfilled' && readings.value.date === date && typeof readings.value.readings?.gospel === 'string' ? readings.value.readings.gospel.trim() || null : null;
  const liturgicalDay = calendar.status === 'fulfilled' && Array.isArray(calendar.value.litcal) ? liturgicalDayForDate(calendar.value.litcal, date) : '';
  return { date, events, liturgicalDay, saints, saintsSource: dailySaints.status === 'fulfilled' ? 'live' : 'bundled', gospel: gospelForDate(date, gospelReference), quote, calendarAvailable: events.length > 0 };
}
async function saintDetails(date: string, origin: string, ctx: ExecutionContext): Promise<SaintDetails> {
  const feastDay = new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  const fallback: SaintDetails = { name: saintsForDate(date)[0] || 'Saint of the day', feastDay, era: null, patronage: [], legacy: null, summary: null, wikipedia: null, image: null, imageCredit: null };
  try {
    const raw = await cached(`${origin}/_cache/saint-details/${date.slice(5)}`, 86400, ctx, async () => {
      const data = await upstream<{ date: string; saints?: Record<string, unknown>[] }>(`https://acoci86.github.io/daily-saints/api/v1/saints/${date.slice(5)}.json`);
      if (!parseSaintNames(data, date).length) throw new ApiError('Saint details are temporarily unavailable.');
      return data;
    });
    const name = parseSaintNames(raw, date)[0];
    const entry = raw.saints?.find(s => s?.name === name);
    if (!entry) return fallback;
    const text = (value: unknown, limit = 500) => typeof value === 'string' && value.trim() ? value.trim().slice(0, limit) : null;
    const result: SaintDetails = {
      ...fallback, name, era: text(entry.era), legacy: text(entry.legacy), summary: text(entry.summary, 20000),
      patronage: Array.isArray(entry.patronage) ? entry.patronage.flatMap(p => text(p, 200) ? [text(p, 200)!] : []).slice(0, 30) : [],
      wikipedia: typeof entry.wikipedia === 'string' && entry.wikipedia.startsWith('https://en.wikipedia.org/wiki/') ? entry.wikipedia : null,
    };
    if (typeof entry.image === 'string' && /^\/images\/[^/?#]+$/.test(entry.image) && !entry.image.includes('..')) {
      try {
        const credits = await cached(`${origin}/_cache/saint-image-credits`, 86400, ctx, async () => {
          const response = await fetch('https://raw.githubusercontent.com/ACoci86/daily-saints/main/IMAGE-CREDITS.md', { signal: AbortSignal.timeout(8000) });
          if (!response.ok) throw new ApiError('Image credits are temporarily unavailable.');
          return response.text();
        });
        const file = entry.image.slice('/images/'.length);
        const row = credits.split('\n').find(line => line.includes(`\`${file}\``));
        const match = row?.match(/^\|.*?\| `([^`]+)` \| \[.*?\]\((.*?)\) \| ([^|]+) \| (.*?) \|$/);
        if (match && match[2].startsWith('https://commons.wikimedia.org/wiki/')) {
          result.image = `https://acoci86.github.io/daily-saints${entry.image}`;
          result.imageCredit = { author: match[4].trim(), license: match[3].trim(), url: match[2] };
        }
      } catch { /* Show the biography without an uncredited image. */ }
    }
    return result;
  } catch { return fallback; }
}
async function weatherData(zip: string, units: string, origin: string, ctx: ExecutionContext): Promise<Weather> {
  const place = await cached(`${origin}/_cache/zip/${zip}`, 604800, ctx, async () => {
    const data = await upstream<{ results?: { name: string; admin1?: string; country_code: string; latitude: number; longitude: number; postcodes?: string[] }[] }>(`https://geocoding-api.open-meteo.com/v1/search?name=${zip}&count=10&language=en&format=json&countryCode=US`);
    const found = data.results?.find(r => r.country_code === 'US' && r.postcodes?.includes(zip));
    if (!found) throw new ApiError('That ZIP code wasn’t found. Please check it and try again.', 404);
    return found;
  });
  return cached(`${origin}/_cache/weather/v2/${zip}/${units}`, 900, ctx, async () => {
    const d = await upstream<{ current: { temperature_2m: number; weather_code: number; is_day: number } }>(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code,is_day&temperature_unit=${units}&timezone=auto`);
    if (!d.current || !Number.isFinite(d.current.temperature_2m)) throw new ApiError('Weather is temporarily unavailable.');
    const state = usStateAbbreviations[place.admin1 || ''];
    return { temperature: Math.round(d.current.temperature_2m), code: d.current.weather_code, isDay: !!d.current.is_day, place: state ? `${place.name}, ${state}` : place.name, units };
  });
}
type UnsplashPhoto = { id: string; urls: { regular: string; raw: string }; alt_description: string; user: { name: string; links: { html: string } }; links: { html: string; download_location: string } };
async function photoData(theme: keyof typeof themes, origin: string, env: Env, ctx: ExecutionContext): Promise<Photo[]> {
  if (!env.UNSPLASH_ACCESS_KEY) throw new ApiError('Daily wallpapers will be available once Unsplash is connected. Enjoy the scenic background in the meantime.', 503);
  return cached(`${origin}/_cache/photos/v2/${theme}`, 21600, ctx, async () => {
    const list = await upstream<UnsplashPhoto[]>(`https://api.unsplash.com/photos/random?count=20&orientation=landscape&content_filter=high&query=${encodeURIComponent(themes[theme])}`, { headers: { Authorization: `Client-ID ${env.UNSPLASH_ACCESS_KEY}`, 'Accept-Version': 'v1' } });
    if (!Array.isArray(list) || !list.length) throw new ApiError('No photos were found. Please try another theme.');
    return list.filter(p => /^https:\/\/images\.unsplash\.com\//.test(p.urls?.regular)).map(p => ({ id: p.id, downloadLocation: p.links.download_location, url: p.urls.regular.replace(/([?&])w=\d+/, '$1w=2560'), author: p.user.name, profile: p.user.links.html, link: p.links.html, description: p.alt_description || 'Scenic wallpaper' }));
  });
}
async function limitPhotoRequests(request: Request, env: Env): Promise<Response | null> {
  const { success } = await env.PHOTO_RATE_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' });
  if (success) return null;
  const response = json({ error: 'Please wait a minute before choosing another wallpaper.' }, 429);
  response.headers.set('Retry-After', '60');
  return response;
}
export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      if (url.pathname === '/api/photos/selected') {
        if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
        if (request.headers.get('Origin') !== url.origin) return json({ error: 'Invalid origin' }, 403);
        if (!env.UNSPLASH_ACCESS_KEY) return json({ error: 'Unsplash is not configured' }, 503);
        const id = url.searchParams.get('id') || '';
        if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return json({ error: 'Invalid photo' }, 400);
        const limited = await limitPhotoRequests(request, env);
        if (limited) return limited;
        // Older saved photos only contain an ID; recover the provider's URL.
        let downloadLocation = url.searchParams.get('downloadLocation');
        if (!downloadLocation) {
          const photo = await upstream<UnsplashPhoto>(`https://api.unsplash.com/photos/${id}`, { headers: { Authorization: `Client-ID ${env.UNSPLASH_ACCESS_KEY}`, 'Accept-Version': 'v1' } });
          downloadLocation = photo.links.download_location;
        }
        const downloadUrl = new URL(downloadLocation);
        if (downloadUrl.protocol !== 'https:' || downloadUrl.hostname !== 'api.unsplash.com' || downloadUrl.port || downloadUrl.username || downloadUrl.password || downloadUrl.pathname !== `/photos/${id}/download`) {
          return json({ error: 'Invalid download location' }, 400);
        }
        // Preserve the returned URL's query parameters, including tracking data.
        const tracked = await fetch(downloadUrl.href, { headers: { Authorization: `Client-ID ${env.UNSPLASH_ACCESS_KEY}`, 'Accept-Version': 'v1' }, signal: AbortSignal.timeout(8000) });
        if (!tracked.ok) throw new ApiError('Could not register the photo selection.');
        await tracked.body?.cancel();
        return json({ ok: true });
      }
      if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
      if (url.pathname === '/api/status') return json({ wallpapersConfigured: !!env.UNSPLASH_ACCESS_KEY });
      if (url.pathname === '/api/day') {
        const date = url.searchParams.get('date') || '';
        if (!validDate(date)) return json({ error: 'Use a valid YYYY-MM-DD date.' }, 400);
        const data = await dayData(date, url.origin, ctx);
        return json(data, 200, data.calendarAvailable ? 3600 : 0);
      }
      if (url.pathname === '/api/saint') {
        const date = url.searchParams.get('date') || '';
        if (!validDate(date)) return json({ error: 'Use a valid YYYY-MM-DD date.' }, 400);
        return json(await saintDetails(date, url.origin, ctx));
      }
      if (url.pathname === '/api/weather') {
        const zip = url.searchParams.get('zip') || '';
        const units = url.searchParams.get('units') || 'fahrenheit';
        if (!/^\d{5}$/.test(zip) || !['fahrenheit', 'celsius'].includes(units)) return json({ error: 'Enter a five-digit US ZIP code and valid temperature units.' }, 400);
        return json(await weatherData(zip, units, url.origin, ctx), 200, 900);
      }
      if (url.pathname === '/api/photos') {
        const theme = url.searchParams.get('theme') || 'nature';
        if (!Object.hasOwn(themes, theme)) return json({ error: 'Unknown wallpaper theme.' }, 400);
        const limited = await limitPhotoRequests(request, env);
        if (limited) return limited;
        return json({ photos: await photoData(theme as keyof typeof themes, url.origin, env, ctx) }, 200, 3600);
      }
      return json({ error: 'Not found' }, 404);
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 502;
      console.warn(JSON.stringify({ event: 'api_request_failed', path: url.pathname, status }));
      return json({ error: error instanceof ApiError ? error.message : 'This service is taking a moment. Please try again shortly.' }, status);
    }
  },
} satisfies ExportedHandler<Env>;
