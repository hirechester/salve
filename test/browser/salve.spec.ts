import { test, expect } from '@playwright/test';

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
