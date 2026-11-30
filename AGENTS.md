# Working on Salve

- After code changes, build for deployment, commit and push to this GitHub repository, and deploy the `salve` Cloudflare Worker. The user has authorized this normal workflow; do not stop at local edits.
- Do not run browser tests or use GitHub Actions. The user handles testing locally; only build as needed for deployment and confirm deployment status.
- Do not routinely mention omitted testing or GitHub Actions in updates or final replies. Mention validation only when it adds useful information or explains a blocker.
- Keep README.md public-facing and feature-focused. Put implementation, API, packaging and deployment details in docs/DEVELOPMENT.md. Keep manual Chrome installation and current extension download links easy to find.
- Hosting is the `salve` Cloudflare Worker at `https://salve.page/` (Custom Domain). Keep the original workers.dev address available for legacy installs and their origin-local data. Use `cf` and `cloudflare.config.ts`; do not introduce Wrangler configuration.
- Maintain the hosted app for current Chrome and Safari on Mac. Safari's recommended new-tab setup uses Homepage; keep its instructions in README.md and docs/SAFARI.md. Chrome and the optional Safari source kit share extension/ and its version. Package both on build; bump the shared extension version only when wrapper files change. Native Safari builds/signing require Xcode on a Mac; never label the source kit a signed installer.
- Keep the main page minimal: landscape, clock, date, weather, the seasonal liturgical day (not a saint's feast title), a Gospel link opening in a new tab, a traditional saint invocation, and one attributed daily quote. Keep the Gospel and invocation the same font size, below the larger day heading. The invocation opens a biography modal; keep quote/attribution and the day heading plain text, and do not restore the liturgical dot. Put customization in settings.
- Saint portraits must include their source, author and license. Omit images if attribution cannot be resolved. Keep traditional saint data distinct from the modern US celebration and Gospel.
- Keep wallpaper categories alphabetically sorted by displayed name. Font pairings use self-hosted Google Fonts and persist before first paint.
- Daily Saints follows the traditional pre-1970 calendar. Keep that provenance and the Daily Saints credit in Settings, without repeating them in the saint modal. Retain the complete 366-day name fallback and its license, and do not imply it is an official Church API.
- Chrome v1.1.0+ embeds salve.page in the extension page to preserve native address-bar focus; do not reintroduce a Chrome top-level redirect or automatic page focus. Keep host permissions limited to salve.page and the site framing policy restricted to Chrome extension ancestors. Safari’s optional wrapper redirects directly.
- Personal settings stay local. Never commit API keys. `UNSPLASH_ACCESS_KEY` belongs in a Worker secret or ignored `.dev.vars` file.
- Local wallpaper uploads stay entirely in browser storage, restore before first paint, and override daily rotation until removed. Never send local images to Unsplash or the Worker.
- Unsplash API photos must use returned image URLs, visible photographer/Unsplash credit, and selection tracking. Keep the bundled fallback usable without an API key.
- Use the browser's local calendar date for daily behavior. LitCal date fields describe calendar days, not instants to shift into another timezone.

See README.md for features and new-tab installation, and docs/DEVELOPMENT.md for commands, deployment, and data sources.
