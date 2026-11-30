import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
const proxyUrl = process.env.SALVE_TEST_URL?.startsWith('https://') && process.env.HTTPS_PROXY ? new URL(process.env.HTTPS_PROXY) : null;
export default defineConfig({
  testDir: './test/browser',
  use: {
    baseURL: process.env.SALVE_TEST_URL || 'http://localhost:3000',
    proxy: proxyUrl ? { server: proxyUrl.origin, username: decodeURIComponent(proxyUrl.username), password: decodeURIComponent(proxyUrl.password) } : undefined,
    launchOptions: { executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined, args: ['--no-sandbox'] },
  },
  webServer: process.env.SALVE_TEST_URL ? undefined : { command: 'npm run dev', url: 'http://localhost:3000', reuseExistingServer: true, timeout: 60000 },
});
