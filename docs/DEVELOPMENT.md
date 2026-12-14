# Developing Salve

[Back to the Salve overview](../README.md)

Setup, data sources, packaging, and deployment details for running your own copy.

## Connect Unsplash

Register a developer application at https://unsplash.com/developers. In **Cloudflare → Workers & Pages → salve → Settings → Variables and Secrets**, add a **Secret** named `UNSPLASH_ACCESS_KEY` with the application's **Access Key**, then deploy the saved setting. Reload Salve to enable themed wallpapers. The separate Unsplash Secret Key is not needed.

For local development, put `UNSPLASH_ACCESS_KEY=your-access-key` in `.dev.vars` (ignored by Git). Never put the key in frontend code or GitHub. The Worker signs API requests; the browser receives photo URLs and public credits only.

API photos remain hotlinked to Unsplash's image CDN. Each selected background triggers the exact `photo.links.download_location` URL returned by Unsplash, preserving its query parameters. Older saved photos resolve that URL through the photo-details API before tracking. The Worker validates the destination before sending credentials. Credits link to the photographer and photo with referral parameters. Results are batched and cached; opening the same day's photo does not call the photo API again. See [Unsplash guidelines](https://help.unsplash.com/en/articles/2511245-unsplash-api-guidelines).

Shuffle and theme changes share a 30-second cooldown, reserved before selection begins and persisted in browser storage across refreshes and tabs. Web Locks serialize selections across tabs when available. Controls show the remaining wait; other settings and local uploads remain available. Initial/daily selections also reserve the cooldown so opening tabs cannot bypass it. The Worker applies a shared `PHOTO_RATE_LIMIT` binding to photo-list and selection-tracking endpoints: six requests per IP per minute, with HTTP 429 and `Retry-After: 60`. The browser honors that response with a one-minute pause. Cloudflare's limiter is approximate and local to each edge location; this reduces individual bursts rather than imposing a strict global Unsplash quota. IP addresses are used only as limiter keys, not stored in application data.

## Development and deployment

Node.js 24 and Python 3 (for packaging the extension ZIP) are required.

```sh
npm ci
npm run dev
npm run typecheck
npm test
npm run build
npm run test:browser
```

The project uses TypeScript, Vite, the Cloudflare Vite plugin, and `cf`. Static assets serve directly from Workers Static Assets; `/api/*` invokes the Worker. Worker types are generated from `cloudflare.config.ts`. Frontend and Worker TypeScript checks are separate to avoid mixing browser and Workers DOM types. The Cloudflare CLI and Vite plugin are release candidates pinned in the lockfile.

Browser tests can target the deployed Worker:

```sh
SALVE_TEST_URL=https://salve.page npm run test:browser
```

Playwright uses system Chromium when present; otherwise install its browser with `npx playwright install chromium`. Live tests read `HTTPS_PROXY` in proxy-based cloud environments. Node network requests may also need `NODE_USE_ENV_PROXY=1`.

For cloud environments where the local Cloudflare preview runner cannot connect, or Chromium does not trust an environment proxy CA, use the non-mutating built-assets preview instead. It serves the production build locally and forwards API requests to the live Worker with normal system HTTPS certificate verification:

```sh
python3 scripts/preview.py
SALVE_TEST_URL=http://localhost:3000 npm run test:browser
```

After checks pass, commit and push changes to GitHub, then deploy and verify the Worker. With a configured Cloudflare CLI login or `CLOUDFLARE_API_TOKEN`:

```sh
npm run build
npm run deploy -- --prebuilt --mode production
```

The initial deployment used the connected Cloudflare API because this environment has connector authorization rather than a CLI token. `scripts/cloudflare-assets.mjs` emits the build manifest, uploads requested assets using a session JWT through hidden stdin, and emits the bundle for multipart upload. No credentials are stored on disk. Preserve existing `secret_text` bindings when uploading the Worker.

## Browser support and extension packaging

Maintain the hosted page for current Chrome and Safari on Mac, plus the Edge preview for Windows validation. Safari can use its Homepage setting to open the same URL for every new tab, without an extension. Preferences and custom wallpapers are origin-local and do not sync between browsers. See the [Safari guide](SAFARI.md) and [Edge Windows/publishing guide](EDGE.md).

The shared WebExtension source lives in `extension/`. Chrome embeds `https://salve.page/` in the extension new-tab document to preserve Chrome’s default omnibox focus; the Safari branch redirects directly to the same URL. Website updates do not require an extension reinstall. For a self-hosted copy, update the destination in `extension/newtab.js`, its fallback link in `extension/newtab.html`, the manifest’s host permissions and frame CSP, the Safari setup address, and the canonical link in `index.html`.

`npm run build` packages Chrome, Edge, and the Safari source kit using `scripts/package-extension.mjs`:

| Artifact | Contents |
| --- | --- |
| `public/salve-new-tab.zip` and `public/downloads/salve-new-tab-v<version>.zip` | Chrome's unpacked extension files at the ZIP root. |
| `public/salve-edge.zip` and `public/downloads/salve-edge-v<version>.zip` | The identical shared Chromium wrapper, named separately for Edge testing and Partner Center uploads. |
| `public/downloads/salve-edge-release-v<version>.zip` | Edge ZIP, Windows test/submission guide, privacy-policy copy, listing logo, screenshots, and small promo tile. |
| `public/salve-safari.zip` and `public/downloads/salve-safari-v<version>.zip` | The identical shared files inside `extension/`, plus the Safari guide and Mac helper. |
| `public/downloads/salve-chrome-web-store-v<version>.zip` | Upload kit containing the Chrome ZIP, submission copy, privacy policy, store icon, and screenshots from `docs/store-assets/`. |

All ZIPs are generated, Git-ignored, and published with the Worker for store releases and development. Public Chrome installation uses the [published Chrome Web Store listing](https://chromewebstore.google.com/detail/salve-new-tab/hpehdhkninjdcphbbiakhhhkahihblcf), not a ZIP download. The version comes from `extension/manifest.json`; bump it only when the shared wrapper changes and update versioned artifact references in the release documentation. Website-only changes do not require a wrapper version bump. The manifest grants only `https://salve.page/*` host access. Chrome uses that permission to give the embedded page its normal first-party storage partition, sharing settings with a direct visit to salve.page. No content scripts, browsing-history access, or broad host permissions are requested. The site CSP allows framing only by `chrome-extension:` ancestors; web pages cannot embed it.

On a Mac with full Xcode, `npm run safari:prepare` creates the native macOS host project using Apple's packager, falling back to the older converter tool name. It references the shared extension resources so later source changes appear in subsequent native builds. An optional output path can be passed after `--`. The default output `build/safari/` is ignored. Existing output is never overwritten; open the existing project for later builds, or choose a new destination. Native app building and signing occur on macOS, not in this Linux deployment environment. This repository publishes a source kit, not a signed `.app` or iOS installer.

See the [README installation guide](../README.md#make-salve-your-new-tab) for browser setup.

Desktop Edge uses `src/edge-setup.ts` for an Edge-only footer reminder and a startup/Home-page settings dialog. It copies `https://salve.page/`, supports dismissal across tabs, and remains reopenable from Settings. It does not change browser settings, link to extension installation, or claim to replace every new tab. Edge extension/store work remains abandoned. Browser detection excludes Edge from the Chrome and Safari guides.

For the Chrome Web Store release, see [the submission guide](CHROME-WEB-STORE.md) for copy-ready listing text, reviewer instructions, host-permission and hosted-frame disclosures, artwork requirements, and publisher setup. The public privacy policy is served from `public/privacy.html` at `https://salve.page/privacy` and linked from Settings. The wrapper remains v1.1.0 for website-only and listing changes.

Use `https://salve.page/support` as the store Support URL. It is a public static page from `public/support.html`, with no login or JavaScript requirement, linking to `help@ardens.app` and common help topics. The page remains reachable independently of the source repository’s visibility or GitHub Issues settings. The README and app Settings link to it.

The Edge ZIP is byte-identical to the Chrome wrapper because no Edge-specific source changes are needed for this preview. The site’s `chrome-extension:` framing rule also covers Edge. Desktop Edge is intentionally excluded from the Chrome-only installation guide in `src/chrome-setup.ts`; do not direct Edge users to a nonexistent Microsoft store listing. Complete the Windows checklist and Microsoft certification before adding an Edge store install flow. No native Windows compiler is needed.

## Hosting and local data

Cloudflare Web Analytics injection is disabled for the `salve.page` site. The site CSP also permits only same-origin scripts and connections. Keep automatic analytics injection disabled so the hosted behavior matches the public privacy policy; adding analytics later requires reviewing that policy and the store disclosures. This zone-level setting is separate from the Worker's operational logs and traces, which remain enabled with query-string redaction.

The `salve` Worker serves `salve.page` through a Cloudflare Custom Domain, declared in `cloudflare.config.ts` and attached in the Cloudflare account. Its original `https://salve.me-9a6.workers.dev/` address remains available for existing installs and local data. Browser storage is scoped by origin: settings and uploaded images at the old address are not automatically transferred to salve.page. The Chrome wrapper must be updated to v1.1.0 to use the new address and preserve address-bar focus. Safari Homepage users set their Homepage to `https://salve.page/`.

## Browser setup guides and initial wallpaper loading

`src/chrome-setup.ts` detects desktop Chrome and opens the Chrome Web Store installation guide. Its **Add to Chrome** link in `index.html` opens the verified public listing in a new tab. The reminder is hidden in the Chrome extension frame and after a local dismissal; the guide remains accessible in Settings. The guide and README do not offer manual ZIP installation, Developer mode, or Load unpacked.

`src/safari-setup.ts` detects desktop Safari, exposes a setup shortcut and a Settings entry, and opens a labeled native dialog with the copyable canonical Salve URL. Clipboard failures select the address for manual copying. Dismissing the shortcut is local to that browser; the Settings guide remains accessible. The site cannot change Safari preferences or detect whether the user applied them.

The pre-paint wallpaper script restores saved local/Unsplash images, or sets the image to `none` and marks the root as pending. On a fresh session, only the first decoded daily image is painted. Missing API configuration, request failures, or a 12-second initial deadline commit the bundled fallback and invalidate pending selections; a late request cannot swap in another photo. Automatic retries are paused for that local day in the current page; a deliberate photo/theme change can still select a new image. Credits stay hidden until a photo is chosen.

## Local wallpapers

Settings accepts JPG, PNG, WebP and AVIF files up to 15 MB. The browser decodes a still frame, resizes to at most 2560 pixels, and encodes a JPEG under 2,000,000 characters for localStorage (`salve:local-wallpaper`). No file, filename, or metadata is transmitted. Writes must succeed before replacing the current view. The synchronous bootstrap restores the local image before first paint. While active, local images take precedence over cached Unsplash images; selection tracking, status requests, rotation, theme and pin controls are paused. Removing the image restores the prior theme and pin preference. Tabs follow local image changes through storage events. Browser/site storage clearing removes the image.

## Data and fallbacks

- **Weather:** Open-Meteo US ZIP geocoding and current temperature, weather code, and day/night status. ZIP lookup is cached for a week; weather for 15 minutes. Missing ZIP shows **Set your location**. Failed refreshes label saved weather as cached.
- **Daily saint:** [ACoci86/daily-saints](https://github.com/ACoci86/daily-saints), a community-maintained traditional pre-1970 calendar, not an official modern Church calendar. Fetch the local `MM-DD`, validate the response date and names, and cache it for a day. Display the first entry as **Saint Andrew, ora pro nobis**, below the liturgical day and Gospel, in the same size as the Gospel. Clicking the invocation opens a cream-and-red editorial modal with the feast date, portrait, era, legacy, biography, patronage, and Wikipedia link when available. `/api/saint?date=YYYY-MM-DD` loads details on demand. Portraits link to the Commons source and include the author and license from the provider's `IMAGE-CREDITS.md`; uncredited or unavailable images are omitted. Calendar provenance and provider credits are in Settings, not repeated in the modal. If the API fails, `src/data/saints.json` supplies names for all 366 dates (564 entries), verified November 30, 2026; missing biographies show an unavailable message. Some entries are observances rather than individual saints; those are shown without an inappropriate saint invocation. The dataset's MIT license is in `public/licenses/daily-saints.txt`.
- **Liturgical day:** stable [LitCal v5](https://litcal.johnromanodorazio.com/dist/), English US national calendar, civil year. Yearly calendars are cached for a day. The larger center heading shows the seasonal day, such as **Monday of the 1st Week of Advent**, independently of a saint's feast. Use a weekday entry when present; on feast days derive the seasonal week from LitCal's dated anchors (Advent, Baptism, Ash Wednesday and Easter), with Ordinary Time's second part counted back from Advent. Calendar arithmetic uses UTC date-only values to avoid DST and timezone shifts. Keep it plain text, without a liturgical dot.
- **Today's Gospel:** the Catholic Readings API supplies the Gospel reference where available. Its new-tab link opens that local day's official USCCB readings page, which includes the Gospel. If the reference is unavailable, the date-specific link remains. This uses the modern US Mass readings, not the traditional saints calendar; no full Scripture passage is copied.
- **Quotes:** [Catholic Readings API](https://github.com/cpbjr/catholic-readings-api), a community source. Use the matching date's short quote and its supplied attribution when available. When the quote is empty, missing or unavailable, select a deterministic daily verse from the bundled public-domain Douay-Rheims collection, including its Scripture reference. Its Psalm numbering differs from many modern translations. Do not attribute a fallback verse to the displayed saint. Sources remain linked in settings; quote availability does not affect either calendar.
- **Wallpapers:** Unsplash horizontal photos in **Abstract, Christmas, Churches & sacred architecture, Fall, Forests, Mixed nature, Mountains, Ocean, Spring, Summer, Textures, Winter**, sorted alphabetically by displayed name. Search results are not manually curated. Metadata is cached for six hours; current photo and unused pool are saved locally. Refresh restores the saved photo before first paint with no wallpaper transition or default-image flash. Failures keep the current background. Without a key, a licensed, manually selected Luca Bravo landscape is bundled locally; it is not sourced through the API. Credit: [Luca Bravo on Unsplash](https://unsplash.com/@lucabravo). [Unsplash license](https://unsplash.com/license).
- **Fonts:** Google Font pairings: **Inter + Newsreader**, **Lato + Lora**, **Manrope + DM Serif Display**, **DM Sans + Libre Baskerville**, **Source Sans 3 + Crimson Pro**, **Playfair Display + Lato**, **Cormorant Garamond + Inter**, **Bodoni Moda + DM Sans**, **Fraunces + Manrope**, and **EB Garamond + Source Sans 3**. First font: clock; second font: quote. The latter five use serif clock faces with suitable weights and spacing; their UI uses the companion sans-serif. All font files are self-hosted, with SIL Open Font Licenses in `public/fonts/`. Only visible fonts load, and the saved pairing is restored before first paint. The saint biography modal uses Newsreader for its editorial layout.

No geolocation permission is needed. Weather requests transmit the chosen ZIP to the Worker and Open-Meteo; API wallpapers load images from Unsplash. Worker logs and traces are enabled. The hosted page is public, while settings and photo choices stay in each browser. No personal information is embedded in the page.


## Chrome Web Store distribution

Publishing uses a Chrome Web Store developer account with a one-time registration fee and two-step verification. Upload the generated Chrome ZIP, complete the listing assets and single-purpose/privacy declarations, and submit it for review. A public privacy page and a justification for the salve.page host permission should be prepared before submitting. The current implementation displays the hosted site in a cross-origin iframe, isolated from extension APIs. Google’s Manifest V3 policy permits that context, provided reviewers can determine the full functionality and user-data handling. Describe the hosted app and its network services explicitly; do not describe this as a fully offline extension.

The public listing is [Salve New Tab](https://chromewebstore.google.com/detail/salve-new-tab/hpehdhkninjdcphbbiakhhhkahihblcf), item ID `hpehdhkninjdcphbbiakhhhkahihblcf`. The README and app setup guide use that listing for Chrome installation. Registration, payment, and store submissions remain separate from normal Worker deployment; the build scripts generate packages without submitting them to the store.

References: [Registration](https://developer.chrome.com/docs/webstore/register), [Publishing](https://developer.chrome.com/docs/webstore/publish), [Manifest V3 requirements](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements).


## Link previews

The initial HTML contains a canonical title/description, Open Graph metadata for iMessage and other link previews, and a large-image Twitter card. The preview image is the self-hosted `public/salve-share-v1.png` (1731 × 908), featuring the illuminated S logo and Salve branding inside a browser window. All preview URLs use `https://salve.page/`; scrapers do not need JavaScript or a configured browser. The Apple touch icon uses the existing S favicon.

The preview image has a versioned filename and immutable cache headers. For a new design, publish a new filename and update both sets of image metadata, actual width/height, image alt text, and the matching `_headers` rule. Keep the HTML cache revalidating. Messaging clients may retain previews already generated for a URL; changing the page cannot update a previously sent message.

The existing pre-paint `public/wallpaper-init.js` script also selects and preloads the saved font pairing, without adding another parser-blocking request. Font faces use `font-display: block`: the browser briefly waits before drawing text in an unloaded face, with native fallback if loading fails or stalls. There is no page-wide visibility gate or dependency on DOMContentLoaded/FontFaceSet promises; the wallpaper, logo, controls, and layout can render immediately. Font files are cached in the browser for seven days to avoid revalidating them on every new tab. Keep the bootstrap pairing/file map aligned with the self-hosted font definitions when adding pairings.
