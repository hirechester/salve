import { test, expect } from '@playwright/test';

test('refresh selects the saved wallpaper before the app or image finishes loading', async ({ page }) => {
  const imageUrl = 'https://images.unsplash.com/saved-wallpaper';
  await page.addInitScript(url => {
    localStorage.setItem('salve:photo', JSON.stringify({ photo: { url }, date: '2026-11-30', theme: 'forests' }));
    localStorage.setItem('salve:settings', JSON.stringify({ dim: 45, fontPair: 'lato-lora' }));
  }, imageUrl);
  // Simulate a slow application bundle and a slow wallpaper independently.
  await page.route('**/assets/*.js', r => r.fulfill({ contentType: 'application/javascript', body: '' }));
  let releaseImage!: () => void;
  const imageGate = new Promise<void>(resolve => { releaseImage = resolve; });
  await page.route(imageUrl, async r => { await imageGate; await r.fulfill({ path: 'public/wallpaper.jpg', contentType: 'image/jpeg' }); });
  const requests: string[] = [];
  page.on('request', r => requests.push(r.url()));
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#landscape')).toHaveCSS('background-image', `url("${imageUrl}")`);
    await expect(page.locator('#landscape')).toHaveCSS('transition-duration', '0s');
    expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--dim'))).toBe('0.45');
    expect(await page.evaluate(() => document.documentElement.dataset.fontPair)).toBe('lato-lora');
    expect(requests.some(url => new URL(url).pathname === '/wallpaper.jpg')).toBe(false);
    expect(await page.locator('link[rel=preload][as=image]').getAttribute('href')).toBe(imageUrl);
  } finally { releaseImage(); }
});

test('daily saint is the non-clickable heading, with modern celebration and plain quote beneath', async ({ page }) => {
  await page.route('**/api/day?*', r => r.fulfill({ json: {
    date: new URL(r.request().url()).searchParams.get('date'),
    saints: ['Eligius'], saintsSource: 'live', calendarAvailable: true,
    events: [{ name: 'Tuesday of the 1st Week of Advent', rank: 'Weekday', grade: 0, season: 'Advent', color: 'purple' }],
    quote: { text: 'Let all your things be done in charity.', attribution: '1 Corinthians 16:14 · Douay-Rheims', url: 'https://example.com/source' },
  } }));
  await page.goto('/');
  await expect(page.locator('#celebration-name')).toHaveText('Saint Eligius');
  await expect(page.locator('.saint-calendar')).toHaveText('Saint of the day · Traditional calendar');
  await expect(page.locator('#celebration-subtitle')).toContainText('Tuesday of the 1st Week of Advent');
  await expect(page.locator('#quote-source')).toHaveText('1 Corinthians 16:14 · Douay-Rheims');
  await expect(page.locator('#celebration a, #celebration button, #daily-quote a, #daily-quote button, .liturgical-dot, #day-dialog')).toHaveCount(0);
  await page.locator('#celebration-name').click({ force: true });
  await page.locator('#quote-text').click({ force: true });
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});

test('themes are alphabetized and all five font pairings preview, cancel and persist', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open settings' }).click();
  const labels = await page.locator('#theme option').allTextContents();
  expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b)));
  for (const label of ['Textures', 'Christmas', 'Fall', 'Winter', 'Spring', 'Summer']) expect(labels).toContain(label);
  await expect(page.locator('#font-pair-options [role=option]')).toHaveCount(5);
  const pairs = [
    ['inter-newsreader', 'Inter', 'Newsreader'],
    ['lato-lora', 'Lato', 'Lora'],
    ['manrope-dm-serif', 'Manrope', 'DM Serif Display'],
    ['dm-sans-libre', 'DM Sans', 'Libre Baskerville'],
    ['source-sans-crimson', 'Source Sans 3', 'Crimson Pro'],
  ];
  for (const [key, sans, serif] of pairs) {
    await page.getByRole('combobox', { name: /Font pairing/ }).click();
    const option = page.getByRole('option', { name: `${sans} + ${serif}`, exact: true });
    await expect(option.locator('.pair-sans')).toHaveCSS('font-family', new RegExp(sans));
    await expect(option.locator('.pair-serif')).toHaveCSS('font-family', new RegExp(serif));
    await option.click();
    await expect(page.locator('html')).toHaveAttribute('data-font-pair', key);
    await expect(page.locator('body')).toHaveCSS('font-family', new RegExp(sans));
    await expect(page.locator('#quote-text')).toHaveCSS('font-family', new RegExp(serif));
    const loaded = await page.evaluate(async ([sans, serif]) => {
      const faces = await Promise.all([document.fonts.load(`24px "${sans}"`), document.fonts.load(`24px "${serif}"`)]);
      return faces.every(f => f.length > 0 && f.every(face => face.status === 'loaded'));
    }, [sans, serif]);
    expect(loaded).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).toHaveAttribute('data-font-pair', 'inter-newsreader');
  await page.getByRole('button', { name: 'Open settings' }).click();
  await page.getByRole('combobox', { name: /Font pairing/ }).click();
  await page.getByRole('option', { name: 'Source Sans 3 + Crimson Pro', exact: true }).click();
  await page.getByRole('button', { name: 'Make it mine' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-font-pair', 'source-sans-crimson');
});

test('font menu supports keyboard selection, Escape, Tab and outside clicks', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open settings' }).click();
  const picker = page.getByRole('combobox', { name: /Font pairing/ });
  await picker.focus();
  await picker.press('ArrowDown');
  await expect(picker).toHaveAttribute('aria-expanded', 'true');
  await picker.press('ArrowDown');
  await picker.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-font-pair', 'lato-lora');
  await expect(picker).toBeFocused();
  await picker.press('Space');
  await expect(page.getByRole('option', { name: 'Lato + Lora', exact: true })).toHaveAttribute('aria-selected', 'true');
  await picker.press('End');
  await expect(picker).toHaveAttribute('aria-activedescendant', 'font-option-source-sans-crimson');
  await picker.press('Escape');
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#settings-dialog')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-font-pair', 'lato-lora');
  await picker.press('Space');
  await picker.press('Home');
  await picker.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-font-pair', 'inter-newsreader');
  await picker.press('m');
  await expect(picker).toHaveAttribute('aria-activedescendant', 'font-option-manrope-dm-serif');
  await picker.press('Escape');
  await picker.press('Space');
  await picker.press('Tab');
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
  await picker.click();
  await page.getByRole('heading', { name: 'The view' }).click();
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
});

test('font preview menu fits inside mobile settings and opens on the selected pair', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open settings' }).click();
  await page.getByRole('combobox', { name: /Font pairing/ }).click();
  await expect(page.getByRole('listbox', { name: 'Font pairing' })).toBeVisible();
  const menu = await page.getByRole('listbox', { name: 'Font pairing' }).boundingBox();
  const dialog = await page.locator('#settings-dialog').boundingBox();
  expect(menu!.x).toBeGreaterThanOrEqual(dialog!.x);
  expect(menu!.y).toBeGreaterThanOrEqual(dialog!.y);
  expect(menu!.x + menu!.width).toBeLessThanOrEqual(dialog!.x + dialog!.width);
  expect(menu!.y + menu!.height).toBeLessThanOrEqual(dialog!.y + dialog!.height);
  await page.getByRole('option', { name: 'Manrope + DM Serif Display', exact: true }).click();
  await expect(page.locator('#font-pair-value .pair-sans')).toHaveCSS('font-family', /Manrope/);
  await expect(page.locator('#font-pair-value .pair-serif')).toHaveCSS('font-family', /DM Serif Display/);
});

test('a saved photo that cannot load falls back to the bundled landscape', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('salve:photo', JSON.stringify({ photo: { url: 'https://images.unsplash.com/unavailable-photo' }, date: '2026-11-30', theme: 'nature' }));
  });
  await page.route('https://images.unsplash.com/**', r => r.abort());
  await page.route('**/api/status', r => r.fulfill({ json: { wallpapersConfigured: false } }));
  await page.goto('/');
  await expect(page.locator('#landscape')).toHaveCSS('background-image', /\/wallpaper\.jpg/);
  await expect(page.locator('#clock')).toHaveText(/\d{1,2}:\d{2}/);
});

test('real page loads, opens settings, persists preferences and adapts to mobile', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('#clock')).toHaveText(/\d{1,2}:\d{2}/);
  await expect(page.locator('#quote-text')).not.toBeEmpty();
  await expect(page.locator('#landscape')).toHaveCSS('background-image', /url\(/);
  await page.getByRole('button', { name: 'Open settings' }).click();
  await expect(page.getByRole('heading', { name: 'A little more you.' })).toBeVisible();
  await page.getByLabel('24-hour clock').check();
  await page.getByLabel('A daily quote').uncheck();
  await page.getByRole('button', { name: 'Make it mine' }).click();
  await expect(page.locator('#daily-quote')).toBeHidden();
  await page.reload();
  await expect(page.locator('#daily-quote')).toBeHidden();
  await page.getByRole('button', { name: 'Open settings' }).click();
  await expect(page.getByLabel('24-hour clock')).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(page.locator('#settings-dialog')).not.toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#clock')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Open settings' }).click();
  await expect(page.getByRole('button', { name: 'Make it mine' })).toBeAttached();
  await expect(page.locator('#settings-dialog')).toBeVisible();
  expect(errors).toEqual([]);
});
test('unavailable APIs preserve the clock, Scripture and working controls', async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Unavailable' }) }));
  await page.goto('/');
  await expect(page.locator('#clock')).toHaveText(/\d{1,2}:\d{2}/);
  await expect(page.locator('#quote-text')).not.toBeEmpty();
  await page.getByRole('button', { name: 'Keep this photo', exact: true }).click();
  await expect(page.locator('#pin-photo')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Open settings' }).click();
  await expect(page.getByText('A little more you.', { exact: true })).toBeVisible();
});
test('API validates input and rejects cross-origin photo tracking', async ({ request }) => {
  expect((await request.get('/api/day?date=2026-02-30')).status()).toBe(400);
  expect((await request.get('/api/weather?zip=bad')).status()).toBe(400);
  expect((await request.get('/api/photos?theme=__proto__')).status()).toBe(400);
  expect((await request.post('/api/photos/selected?id=test1234', { headers: { Origin: 'https://example.com' } })).status()).toBe(403);
});

test('wallpapers persist for the day, pin, and change on request', async ({ page }) => {
  let searches = 0;
  let selections = 0;
  await page.route('**/api/status', r => r.fulfill({ json: { wallpapersConfigured: true } }));
  await page.route('**/api/photos?*', r => {
    searches++;
    return r.fulfill({ json: { photos: [1, 2, 3].map(i => ({ id: `sample${i}`, url: `https://images.unsplash.com/sample${i}`, author: 'Sample photographer', profile: 'https://unsplash.com/@sample', link: 'https://unsplash.com/photos/sample', description: 'Sample photo' })) } });
  });
  await page.route('https://images.unsplash.com/**', r => r.fulfill({ path: 'public/wallpaper.jpg', contentType: 'image/jpeg' }));
  await page.route('**/api/photos/selected?*', r => { selections++; return r.fulfill({ json: { ok: true } }); });
  await page.goto('/');
  await expect.poll(() => selections).toBe(1);
  const firstPhoto = await page.evaluate(() => JSON.parse(localStorage.getItem('salve:photo')!).photo.id);
  await page.reload();
  await expect(page.locator('#photo-credit')).toContainText('Sample photographer');
  expect(searches).toBe(1);
  expect(selections).toBe(1);
  await page.getByRole('button', { name: 'Keep this photo', exact: true }).click();
  await expect(page.locator('#pin-photo')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Next wallpaper', exact: true }).click();
  await expect.poll(() => selections).toBe(2);
  const secondPhoto = await page.evaluate(() => JSON.parse(localStorage.getItem('salve:photo')!).photo.id);
  expect(secondPhoto).not.toBe(firstPhoto);
  await expect(page.locator('#pin-photo')).toHaveAttribute('aria-pressed', 'false');
});

test('ZIP weather saves, renders, and reports an unknown ZIP without losing settings', async ({ page }) => {
  await page.route('**/api/weather?*', r => {
    const zip = new URL(r.request().url()).searchParams.get('zip');
    return zip === '10001' ? r.fulfill({ json: { temperature: 54, code: 0, isDay: true, place: 'New York', units: 'fahrenheit' } }) : r.fulfill({ status: 404, json: { error: 'That ZIP code wasn’t found.' } });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Open settings' }).click();
  await page.getByLabel('US ZIP code').fill('10001');
  await page.getByRole('button', { name: 'Make it mine' }).click();
  await expect(page.locator('#temperature')).toHaveText('54°');
  await expect(page.locator('#weather-place')).toHaveText('New York');
  await page.reload();
  await expect(page.locator('#temperature')).toHaveText('54°');
  await page.getByRole('button', { name: 'Open settings' }).click();
  await page.getByLabel('US ZIP code').fill('00000');
  await page.getByRole('button', { name: 'Make it mine' }).click();
  await expect(page.locator('#settings-error')).toContainText('wasn’t found');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('salve:settings')!).zip)).toBe('10001');
});
