import { bindings, defineConfig } from 'cf/config';
import * as entrypoint from './src/worker.ts' with { type: 'cf-worker' };

export default defineConfig({
  accountId: '9a6b4c94ccfb63dcab4a4f30da380f95',
  worker: {
    name: 'salve',
    entrypoint,
    compatibilityDate: '2026-11-30',
    workersDev: true,
    domains: ['salve.page'],
    assets: { runWorkerFirst: ['/api/*'] },
    env: { ASSETS: bindings.assets(), UNSPLASH_ACCESS_KEY: bindings.secret(), PHOTO_RATE_LIMIT: bindings.rateLimit({ namespace: '1937451', simple: { limit: 6, period: 60 } }) },
    observability: { enabled: true, redactQueryString: true, traces: { enabled: true } },
  },
});
