# Working on Salve

- After code changes, build for deployment, commit and push to this GitHub repository, and deploy the `salve` Cloudflare Worker. The user has authorized this normal workflow; do not stop at local edits.
- Do not run browser tests or use GitHub Actions. The user handles testing locally; only build as needed for deployment and confirm deployment status.
- Hosting is Cloudflare Workers at `https://salve.me-9a6.workers.dev/`. Use `cf` and `cloudflare.config.ts`; do not introduce Wrangler configuration.
- Keep the main page minimal: landscape, clock, date, weather, traditional daily saint, modern US celebration, and one attributed daily quote. Saint/celebration and quote text are not clickable; do not restore the liturgical dot or a detail popup. Put customization in settings.
- Keep wallpaper categories alphabetically sorted by displayed name. Font pairings use self-hosted Google Fonts and persist before first paint.
- Daily Saints follows the traditional pre-1970 calendar. Label it clearly, keep modern US celebrations distinct, and retain the complete 366-day name fallback and its license. Do not imply it is an official Church API.
- Personal settings stay local. Never commit API keys. `UNSPLASH_ACCESS_KEY` belongs in a Worker secret or ignored `.dev.vars` file.
- Unsplash API photos must use returned image URLs, visible photographer/Unsplash credit, and selection tracking. Keep the bundled fallback usable without an API key.
- Use the browser's local calendar date for daily behavior. LitCal date fields describe calendar days, not instants to shift into another timezone.

See README.md for commands, deployment, data sources, and new-tab installation.
