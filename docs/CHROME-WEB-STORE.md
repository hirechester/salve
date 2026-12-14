# Publishing Salve on the Chrome Web Store

Copy-ready listing and review details for the existing **Salve New Tab v1.1.0** package. Salve is published at [its Chrome Web Store listing](https://chromewebstore.google.com/detail/salve-new-tab/hpehdhkninjdcphbbiakhhhkahihblcf), item ID `hpehdhkninjdcphbbiakhhhkahihblcf`. User-facing Chrome installation in the README and app uses this verified listing, without manual ZIP or Load unpacked instructions. Store submissions are separate from deploying the hosted Salve app.

## Publisher setup

- Publisher display name: **Ardens Technologies, LLC**.
- Public support/contact email: **help@ardens.app**. Add and verify this address in the developer dashboard; the private Google sign-in account does not need to be the public contact address.
- Publisher privacy is a standing requirement: never publish the owner's home address, personal phone number, personal email, or other private details. Check which fields will be public before enrollment, verification, or submission, including information inherited from a linked Google Payments profile. If a platform requires public contact details, resolve an acceptable business-contact alternative before proceeding.
- Trader declaration depends on the actual business/professional purpose and current requirements; neither an LLC name nor a free price determines it alone. Do not make an inaccurate declaration to avoid disclosure. The user confirmed saving **Non-trader** and deleting the separate public publisher address on December 14, 2026. Do not change that selection without instruction. After the update propagated, the signed-out public listing's Developer section was verified to show **Non-trader** and **help@ardens.app**, with no postal address or phone field/number. Recheck public contact exposure after future publisher-profile changes. Do not copy private contact values into documentation or logs.
- Enable the Google account security checks required by the dashboard.
- Recommended: enable email notifications for review completion and publication. Trusted testers, spotlight, organization publishing, and the store support-hub toggle are optional for this public release.

## Service-account publishing

Chrome Web Store API v2 supports service accounts. The first item and its listing/privacy fields still have to be created in the dashboard; the API can then upload updated packages, submit them for review, and fetch their status.

For future releases, enable **Chrome Web Store API** in a Google Cloud project, create a dedicated service account (no GCP project roles are needed for Chrome Web Store access), and add its email under the publisher’s **Service account** setting. Google currently permits one linked service account per publisher, and it can access all of that publisher’s items. Prefer short-lived credentials through service-account impersonation; that authentication method requires the caller to have Service Account Token Creator authority on the service account. Do not commit credential files or tokens. Use the `https://www.googleapis.com/auth/chromewebstore` scope for upload/publish operations.

The publisher ID is visible in **Publisher → Settings**. Record the extension’s separate item ID after the initial dashboard upload. Keep these IDs distinct. Service-account access does not change the public publisher name and does not bypass Google’s review process.

For this publisher, the linked service account is `salve-chrome-web-store@droid-deployments.iam.gserviceaccount.com` and the publisher ID is `247f380c-1306-449c-bb15-dbc3b3d7532d`. Configure the reusable Cloud Codex environment with:

| Runtime setting | Value |
| --- | --- |
| Secret `CWS_SERVICE_ACCOUNT_JSON` | The complete service-account JSON key, entered only in the environment’s secret settings. |
| Variable `CWS_PUBLISHER_ID` | `247f380c-1306-449c-bb15-dbc3b3d7532d` |
| Variable `CWS_EXTENSION_ID` | `hpehdhkninjdcphbbiakhhhkahihblcf` |

These must be available to runtime commands, not only to environment setup. Alternatively, local maintainers may point `GOOGLE_APPLICATION_CREDENTIALS` to a private JSON key file outside the repository. After the first item exists:

```sh
npm run cws:status
# After a wrapper change, bump the manifest version and build:
npm run build
npm run cws:upload
npm run cws:status
# When the upload is complete and the release is ready for review/publication:
npm run cws:submit
```

`cws:upload` does not submit. `cws:submit` calls the API’s publish method, which submits the revision for review and may publish it automatically after approval under the item’s existing publication settings. Run it only for a release the publisher intends to submit. Tokens are created in memory and credentials are not logged. The script uses Node.js 24’s system CA and environment proxy support.

References: [service-account setup](https://developer.chrome.com/docs/webstore/service-accounts) and [API publishing workflow](https://developer.chrome.com/docs/webstore/using-api).

## Upload and listing fields

| Field | Value |
| --- | --- |
| Package | `public/downloads/salve-new-tab-v1.1.0.zip`, created by `npm run build` |
| Store title | Salve New Tab |
| Version | 1.1.0 |
| Language | English |
| Suggested category | Lifestyle, if available in the dashboard |
| Price | Free; no account or purchase required |
| Website | https://salve.page/ |
| Official URL | https://salve.page/ (domain verified through Google Search Console) |
| Support URL | https://salve.page/support |
| Public contact email | help@ardens.app |
| Privacy policy URL | https://salve.page/privacy |

### Short description

Use the manifest’s description, which is under the store’s 132-character limit:

> A minimal Catholic new tab with a clock, weather, daily Gospel, liturgical calendar, saints, and optional Unsplash backgrounds.

### Detailed description

```text
A quieter beginning, every new tab.

Salve replaces Chrome’s New Tab page with a peaceful Catholic space: beautiful photography, your local time and weather, and a moment for prayer.

YOUR DAY, AT A GLANCE
• A clear clock and local date, with 12- or 24-hour time.
• Optional weather for a US ZIP code, in Fahrenheit or Celsius.
• A daily landscape, seasonal photography, or an image you choose from your own device.

A MOMENT WITH THE CHURCH
• The seasonal day in the modern US Roman Catholic liturgical calendar.
• A link to today’s Gospel and the official USCCB daily readings.
• A traditional daily saint invocation, with a biography and credited portrait when available.
• An attributed daily quote, with Scripture from the Douay-Rheims Bible as a fallback.

MAKE IT YOURS
Choose from 12 wallpaper themes and 10 font pairings. Adjust background dimming, keep a favorite photo, and choose which daily content appears. Customization stays in Settings so your new tab stays quiet.

FREE, WITH NO ACCOUNT
Your preferences stay in this browser. Images you choose from your device are processed and stored locally and are never uploaded. Weather is optional and uses the ZIP code you enter; no browser location permission is required. There are no ads, subscriptions, or account sign-ups.

Salve displays the hosted experience at salve.page inside its Chrome new-tab page, keeping the address bar ready for typing. An internet connection is needed for the hosted page and online features. Salve requests access only to salve.page; it does not request access to your browsing history or other websites.

Daily saints follow the traditional pre-1970 calendar. Liturgical day headings and Gospel links use the modern US calendar, so observances may differ.

Provided by Ardens Technologies, LLC.
Website: https://salve.page/
Privacy: https://salve.page/privacy
Support: help@ardens.app
```

## Privacy practices fields

### Single purpose description

```text
Replace Chrome’s New Tab page with a customizable Catholic daily start page containing the local time and date, optional ZIP-code weather, a wallpaper, the liturgical day, a Gospel link, a traditional saint invocation, and an attributed daily quote.
```

### Host permission justification: https://salve.page/*

```text
Salve’s new-tab document embeds https://salve.page/ in an iframe. Access is limited to this one origin so the embedded site can use its normal first-party storage partition and share the user’s Salve preferences and locally saved wallpaper with a direct visit to salve.page. The extension does not inject content scripts, read other websites, access browsing history, or enumerate tabs. The new-tab override is required for its single purpose.
```

### Hosted content explanation

The dashboard used for this submission does not show a separate remote-code declaration field. Older documentation describes such a field; do not treat its absence as a submission blocker. Include the hosted-iframe explanation in **Test instructions** so reviewers can assess the full functionality. If a dashboard version does present a remote-code question, disclose the hosted page truthfully using the explanation below. Do not claim that all application code is packaged locally.

```text
The packaged newtab.js creates a cross-origin iframe for https://salve.page/. The iframe loads the hosted Salve HTML, CSS, and JavaScript that provide the visible new-tab experience. Remote code runs only in that website’s frame, isolated from extension APIs by the same-origin boundary. The wrapper exposes no chrome.* API bridge, content scripts, message handlers, or privileged execution path. The extension page itself executes only packaged newtab.js, with script-src 'self' and frame-src restricted to https://salve.page. Salve’s full functionality is available without login at https://salve.page/ and is described in the listing and privacy policy. Website updates maintain the same disclosed single purpose. This design preserves Chrome’s new-tab address-bar focus.
```

Google’s [Manifest V3 additional requirements](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements) exempt remote code in contexts isolated from extension APIs, including iframes, while requiring that reviewers can determine the full functionality and that user-data policies are followed. This exemption does not guarantee approval. The [minimum-functionality policy](https://developer.chrome.com/docs/webstore/program-policies/minimum-functionality) also applies; describe and demonstrate the actual customizable new-tab experience rather than presenting Salve as a link launcher. If review requires packaged application functionality, address that feedback before resubmission.

### Data-use disclosures

Review the current dashboard’s category definitions before certifying them. The privacy answers must cover the hosted page as well as the small extension wrapper.

- **Location:** select this category for the optional US ZIP code, derived weather coordinates, and normal IP information processed by hosting/image providers. ZIP and temperature units are sent to Salve; the weather service receives the ZIP/coordinates through the Worker. No precise device location permission is requested.
- **User activity:** select this category for wallpaper theme and photo-selection requests. The dashboard includes clicks in this category; selecting a photo registers that selection with Unsplash. These requests provide the requested wallpaper and Unsplash selection tracking; Salve does not use them for general click analytics, cross-site monitoring, or advertising.
- **Local data:** preferences, cached content, and a user-selected wallpaper stay in browser storage. The local wallpaper, filename, and metadata are never sent to the service. If the dashboard asks about data handled on-device, include these uses; do not describe local images as remotely collected website content.
- **Operational data:** Cloudflare processes request information for hosting, security, rate limiting, logs, and traces. Query-string redaction is enabled. Do not certify that no data is processed merely because Salve has no accounts or analytics scripts.
- Leave personally identifying information, health information, financial/payment information, authentication information, personal communications, web history, and website content unchecked for the current implementation. Salve does not request or collect names, email addresses, passwords, payment details, health data, browsing history, or other tabs’ contents during normal use. A user who emails support voluntarily supplies that email’s contents outside the extension workflow. A local wallpaper is not transmitted as remotely collected website content.
- Check all three required Limited Use certifications: the current implementation uses data only for the disclosed user-facing functionality and necessary operation/security, does not sell user data, does not transfer it outside the approved use cases, and does not use it for unrelated purposes, creditworthiness, or lending.

## Reviewer instructions

Paste these into the dashboard’s **Test instructions** section. They include the hosted-content disclosure even when the Privacy tab does not expose a separate remote-code field.

```text
No login, payment, subscription, API key, or special reviewer account is required. Install the extension and open a new tab. Chrome may ask you to keep the new-tab change; choose Keep it.

The packaged new-tab wrapper displays the hosted HTML, CSS, and JavaScript at https://salve.page/ in a cross-origin iframe. That website frame is isolated from extension APIs, and the wrapper exposes no privileged message bridge. Time, date, the daily liturgical heading, Gospel link, saint invocation, daily quote, and wallpaper are visible on the new-tab page. Internet access is required. Upstream outages may cause built-in content or a fallback wallpaper to appear.

Open the bottom-right Settings button to inspect wallpaper themes, font pairings, dimming, clock format, temperature units, and optional content controls. Enter a US ZIP code such as 10001 and save with Make it mine to enable weather. A custom image is optional and remains only in browser storage. The next-wallpaper control has a 30-second cooldown.

Click the saint invocation for the biography dialog. The Gospel opens USCCB readings in a new tab. Source/photographer credits and the privacy policy are available from the experience. The privacy policy is also public at https://salve.page/privacy. Public support: help@ardens.app.

Source: https://github.com/hirechester/salve
```

## Artwork and final submission

The release kit at `public/downloads/salve-chrome-web-store-v1.1.0.zip` contains the extension ZIP, this submission guide, a copy of the privacy policy, a 128×128 PNG store icon, 1280×800 PNG screenshots of the actual Salve interface, and a 440×280 small promo tile. Extract the kit first; upload its inner extension ZIP. Upload the icon and at least one screenshot; use the new-tab screenshot first and the settings screenshot second. Upload `artwork/small-promo-440x280.png` in the small promo field; the image is also available separately at `https://salve.page/downloads/salve-small-promo-440x280.png`. The existing README screenshots have different dimensions and should not be uploaded as store screenshots. A 1400×560 marquee image and promotional video can be added later.

1. Finish the publisher profile, verify the public contact email, and ensure the trader declaration is accurate. Review all public identity/contact fields before submission; preserve the owner's personal-information privacy requirement.
2. In **Items → New item**, upload the extension ZIP (not the release-kit ZIP or Safari source kit). `manifest.json` must be at the ZIP root.
3. Paste the listing fields, upload the store icon/screenshots, and supply website, support, and privacy links.
4. Complete privacy and permission disclosures, and add the reviewer instructions under **Test instructions**, including the hosted-iframe explanation. Answer any remote-code field if the dashboard provides one.
5. Review the distribution countries and publication controls. Keep pricing free. Save the completed draft and resolve dashboard validation errors.
6. Submit for Google’s review when the publisher is ready. The local release kit and hosted deployment do not submit or publish the store listing.
7. Keep the verified public store URL in the website and README installation guides. Use the existing item ID for updates; Chrome packages remain maintainer release artifacts rather than a user-facing manual installation path.

Google references: [privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy), [image requirements](https://developer.chrome.com/docs/webstore/images), and [user-data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq).
