# Working on Salve

- After code changes, run relevant checks, commit and push to this GitHub repository, deploy the `salve` Cloudflare Worker, and verify deployed behavior. The user has authorized this normal workflow; do not stop at local edits.
- Hosting is Cloudflare Workers at `https://salve.me-9a6.workers.dev/`. Use `cf` and `cloudflare.config.ts`; do not introduce Wrangler configuration.
- Keep the main page minimal: landscape, clock, date, weather, Catholic celebration, and one attributed daily quote. Put customization in settings.
- Personal settings stay local. Never commit API keys. `UNSPLASH_ACCESS_KEY` belongs in a Worker secret or ignored `.dev.vars` file.
- Unsplash API photos must use returned image URLs, visible photographer/Unsplash credit, and selection tracking. Keep the bundled fallback usable without an API key.
- Use the browser's local calendar date for daily behavior. LitCal date fields describe calendar days, not instants to shift into another timezone.

See README.md for commands, deployment, data sources, and new-tab installation.
