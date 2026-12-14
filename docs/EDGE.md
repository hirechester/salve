# Salve for Microsoft Edge

[Back to Salve](../README.md)

The supported Edge setup is now a built-in startup/Home-page settings guide. Edge extension and store work remains abandoned; the extension preparation below is archived reference only. Do not resume registration, troubleshooting, support requests, publishing, extension validation, or alternate extension installation unless explicitly requested.

## Startup and Home page

Open [Salve](https://salve.page/) in desktop Edge and choose **Use Salve in Edge**, or reopen **Set up Edge start page** in Salve's Settings. Copy the address, then open Edge's **Settings → Start, home, and new tab page**. Under **On startup**, choose **Open custom sites** and add `https://salve.page/`; older versions use **When Edge starts → Open these pages → Add a new page**. To configure the Home shortcut, search Edge Settings for **home button**, enable it, and enter the same custom address.

This is a website-only guide with no extension, Microsoft registration, or browser-setting permissions. It does not replace every new tab. See Microsoft's [startup-page instructions](https://support.microsoft.com/en-us/edge/change-your-browser-home-page); the managed-device [NewTabPageLocation policy](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies/NewTabPageLocation) is not a regular personal-browser setting and is not part of this guide.

## Archived extension research

Microsoft’s extension store is [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/). Publishers manage submissions in [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview). Registration for the **Microsoft Edge extension program is free**; it is separate from Chrome Web Store registration.

## Archived preview build

Salve’s Edge preview uses the same Manifest V3 wrapper and **v1.1.0** version as Chrome. The wrapper displays `https://salve.page/` in its new-tab iframe, with host access limited to that origin. Edge uses the same `chrome-extension:` scheme, so the site’s current framing policy already permits it.

The Edge ZIP contains the unchanged shared extension files, with `manifest.json` at its root. There is no native Windows executable to compile. The package has no Chrome-specific name or description and no `update_url` or `key` field to remove for Edge.

This preview was prepared for Windows validation but has not been tested in Edge on Windows or submitted to Microsoft. No public Salve listing exists on Edge Add-ons. The owner abandoned Edge work after Partner Center blocked registration. The instructions below are historical reference, not an active testing or publication plan.

## Downloads

| File | Purpose |
| --- | --- |
| [Edge extension ZIP v1.1.0](https://salve.page/downloads/salve-edge-v1.1.0.zip) | Extract for local Edge testing; upload this ZIP to Partner Center after validation. |
| [Windows test and submission kit v1.1.0](https://salve.page/downloads/salve-edge-release-v1.1.0.zip) | Extension ZIP, these instructions, privacy-policy copy, logo, screenshots, and small promotional tile. |

The build command is `npm run build`. Packaging uses the shared version from `extension/manifest.json`, so Edge and Chrome do not drift. Future wrapper changes require a version bump and separate store submissions; hosted app updates reach the embedded page directly.

## Test the existing store release in Edge

[Microsoft documents installing Chrome Web Store extensions in Edge](https://support.microsoft.com/en-us/edge/add-turn-off-or-remove-extensions-in-microsoft-edge). This route uses the already published Salve package and requires no Microsoft publisher enrollment or additional Microsoft publisher contact details. It does not create an Edge Add-ons listing or establish Microsoft certification, and it does not change the Chrome listing's existing publisher disclosures.

1. In desktop **Microsoft Edge**, open [Salve's Chrome Web Store listing](https://chromewebstore.google.com/detail/salve-new-tab/hpehdhkninjdcphbbiakhhhkahihblcf).
2. Select **Get extension** in Edge's banner or **Get** on the page. Some versions may show **Add to Chrome** instead.
3. If prompted to **Allow extensions from other stores**, select **Allow**. Review the permissions and confirm **Add extension**. The other-stores setting is also available at `edge://extensions`.
4. Open a new tab. If Edge disables the new-tab override, open `edge://extensions`, review its warning, and enable Salve.
5. Run the validation checklist below. Remove any unpacked Salve copy first so two copies do not compete for the new-tab page.

## Windows installation for testing

1. Install or update the stable version of **Microsoft Edge**.
2. Download the Edge extension ZIP above and extract it into a folder you will keep on the computer. If you downloaded the release kit, extract its inner `salve-edge-v1.1.0.zip` as well.
3. Open `edge://extensions` in Edge’s address bar.
4. Enable **Developer mode**, then choose **Load unpacked**.
5. Select the extracted folder containing `manifest.json`.
6. Open a new tab. Accept Edge’s confirmation for Salve to control the new-tab page if prompted. If Edge disables the extension, review its warning and enable Salve on the extensions page.

This is a developer testing workflow. The existing Chrome Web Store package can also be tested using the preceding section. Remove the unpacked copy before validating a store version, so two copies do not compete for the new-tab override.

## Windows validation checklist

Record the Windows version, Edge version, and whether Edge’s tracking-prevention settings were left at their default. Use a fresh regular Edge profile with no other new-tab extensions.

- **New tabs:** `Ctrl+T` and the new-tab button both show Salve. Typing immediately goes into Edge’s address bar. Check again after closing and reopening Edge.
- **Saved settings:** choose a font pairing, clock format, dimming, and daily-content options, then save. Open another tab and restart Edge; those preferences should persist.
- **Direct visits:** visit `https://salve.page/` in the same Edge profile and verify that saved preferences and wallpapers are shared with the extension view. Note any storage or tracking-prevention warnings.
- **Custom wallpaper:** choose a local image, reload, open another new tab, and restart Edge. It should remain in place. Removing it should return to online/bundled wallpapers.
- **Online content:** enter a US ZIP code, save, and check the weather. Check the liturgical heading, Gospel link, saint dialog, and photographer links. Confirm external links open in a separate tab.
- **Wallpaper controls:** check pinning and the next-photo control, including its 30-second cooldown. If a source is unavailable, the bundled or cached view should remain usable.
- **Presentation:** inspect the Settings and saint dialogs at normal Windows display scaling and at any higher scaling you use. Check text, scrolling, and close buttons.
- **Removal:** remove Salve at `edge://extensions` and confirm Edge’s normal new-tab behavior returns. Site preferences may remain at salve.page until site data is cleared.

The hosted app deliberately does not show Chrome installation reminders in Edge. An installed Edge new-tab view should not show an unrelated Chrome setup prompt.

## Publisher privacy before Edge Add-ons enrollment

Never enter or publish the owner's home address, personal phone, or personal email as public publisher contact information. The user has no separate business mailing address or business phone and does not plan to obtain either. Do not make the release depend on buying them or waiting for a support response.

The current enrollment form explicitly says the **Contact address** is shown to customers in the developer profile. Microsoft's [publishing guide](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension#step-5-enter-properties-describing-the-extension) separately identifies the publisher name, website, and support contact as public listing fields. The absence of an address in one existing extension's listing data does not establish that enrollment information is private in every profile or region.

Switching to **Individual** is not a verified privacy solution. In [Microsoft's response to issue #719](https://github.com/microsoft/MicrosoftEdge-Extensions/issues/719#issuecomment-5292474001), a maintainer said they were unaware of a mechanism for Individual accounts to completely hide required public contact information. They did not give blanket approval for virtual offices or other non-residential addresses. [Issue #980](https://github.com/microsoft/MicrosoftEdge-Extensions/issues/980) reports the same customer-visible address wording even with Individual selected. Individual/Company enrollment is separate from Chrome's Trader/Non-trader declaration, and Microsoft says the account type cannot be changed after enrollment.

No enrollment configuration meeting the owner's constraints was verified. The owner abandoned Edge extension/store work, including alternate extension installation routes, and later reopened only the startup/Home-page website guide above. A newly discovered enrollment option is not authorization to resume extension/store work. Do not complete enrollment with personal details just to reach a later preview.

## Archived publisher registration and submission notes

1. Resolve the publisher privacy requirements above before enrollment. If an acceptable route is established, follow Microsoft’s [Edge developer registration guide](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/create-dev-account). Publishing on behalf of **Ardens Technologies, LLC** uses accurate company information; do not select a different account type merely to bypass disclosure requirements. Some registration choices cannot be changed after enrollment.
2. Complete Partner Center’s requested verification only after confirming that personal details will not become public. The approved public support contact is **help@ardens.app**.
3. After the Windows checklist passes, create a new extension in the Edge workspace and upload **`salve-edge-v1.1.0.zip`**. Do not upload the whole release kit, Safari kit, or an extracted folder.
4. Set the intended availability to **Public**, with the desired markets. Salve is free, with no account, subscription, or in-app purchase. The app is English; weather supports US ZIP codes, and the liturgical/Gospel content follows the modern US calendar.
5. Complete the listing, permission/privacy declarations, and certification testing notes below. Review Microsoft’s current prompts; their wording may differ from Chrome’s.
6. Upload the listing artwork, save the draft, resolve validation messages, and submit for certification when ready.
7. After approval, record Microsoft’s extension ID and public Edge Add-ons URL. Then add the Edge store install link to the README and app’s Edge-specific setup flow. Do not reuse Chrome’s store ID as an Edge ID.

## Listing fields

| Field | Value |
| --- | --- |
| Name | Salve New Tab |
| Publisher | Ardens Technologies, LLC |
| Language | English (United States) |
| Suggested category | The closest productivity/customization category available in Partner Center |
| Website | https://salve.page/ |
| Support URL | https://salve.page/support |
| Privacy URL | https://salve.page/privacy |
| Public contact | help@ardens.app |
| Short description | A minimal Catholic new tab with a clock, weather, daily Gospel, liturgical calendar, saints, and optional Unsplash backgrounds. |

### Detailed description

```text
A quieter beginning, every new tab.

Salve replaces Microsoft Edge’s New Tab page with a peaceful Catholic space: beautiful photography, your local time and weather, and a moment for prayer.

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

Salve displays the hosted experience at salve.page inside its new-tab page, keeping the address bar ready for typing. An internet connection is needed for the hosted page and online features. Salve requests access only to salve.page; it does not request access to your browsing history or other websites.

Daily saints follow the traditional pre-1970 calendar. Liturgical day headings and Gospel links use the modern US calendar, so observances may differ.

Provided by Ardens Technologies, LLC.
Website: https://salve.page/
Support: https://salve.page/support
Privacy: https://salve.page/privacy
Contact: help@ardens.app
```

### Single purpose

```text
Replace Microsoft Edge’s New Tab page with a customizable Catholic daily start page showing the local time and date, a wallpaper, optional US ZIP-code weather, the liturgical day, a Gospel link, a traditional saint invocation, and an attributed daily quote.
```

### Host permission justification

```text
Salve requests access only to https://salve.page/* so that its hosted page, embedded in the extension’s new-tab iframe, can use its normal first-party browser storage. This allows the user’s Salve preferences and locally saved wallpaper to be shared between new tabs and direct visits to salve.page. The extension does not inject content scripts, read or modify other websites, access browsing history, or enumerate tabs.
```

### Hosted-content disclosure and certification notes

Include the hosted-content architecture in the certification notes even if Partner Center does not show a separate remote-code field. Do not represent Salve as a fully bundled or offline app, or assume that Chrome approval guarantees Microsoft approval. Microsoft’s Manifest V3 guidance prohibits remotely hosted code executing in the extension context; this package keeps its extension script local and loads the website in a separate cross-origin frame. Disclose that distinction for certification. If Microsoft requires the app itself to be packaged, address that requirement before resubmission.

```text
No login, payment, API key, subscription, or special reviewer account is required. Install Salve New Tab and open a new tab. Accept the new-tab change if Edge prompts.

The packaged newtab.js creates a cross-origin iframe for https://salve.page/. The iframe loads the website’s HTML, CSS, and JavaScript, isolated from extension APIs. The wrapper exposes no privileged message bridge, content scripts, or extension API execution path. The extension page itself executes only its packaged newtab.js. Its CSP permits scripts only from the extension and frames only from https://salve.page. The hosted app is available without signing in at https://salve.page/.

Open the bottom-right Settings button to inspect wallpaper themes, font pairings, dimming, clock format, temperature units, and daily content controls. Enter a US ZIP code such as 10001 and save with Make it mine to enable weather. Custom wallpaper images remain in browser storage. The next-photo control has a 30-second cooldown. Click the saint invocation for its biography; the Gospel opens USCCB readings in a separate tab. Internet access is required; upstream outages may show cached or bundled content.

Support: https://salve.page/support
Privacy: https://salve.page/privacy
Contact: help@ardens.app
Source: https://github.com/hirechester/salve
```

### Data and artwork

Disclose optional ZIP-code weather and normal IP information under **Location**, and wallpaper selection requests under **User activity** when those categories are offered. Uploaded wallpapers and preferences remain local; the source code does not read other sites, history, personal communications, payments, or authentication data. The privacy policy describes hosting, API requests, and provider use. Answer all required data-use certifications according to that policy and the actual Windows-validated behavior.

The release kit includes `artwork/store-logo-256.png`, two 1280×800 app screenshots, and `artwork/small-promo-440x280.png`. Microsoft accepts a square listing logo at least 128×128 pixels, with 300×300 recommended; the included 256×256 original is within the accepted size range. The screenshot and small-promo dimensions match Microsoft’s documented requirements. The screenshots show the shared hosted app without browser chrome; inspect the Windows results before deciding whether to replace them with new Edge captures.

References: [Chrome-to-Edge porting](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/developer-guide/port-chrome-extension), [local installation for testing](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/getting-started/extension-sideloading), [publisher registration](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/create-dev-account), [publishing](https://learn.microsoft.com/en-us/microsoft-edge/extensions-chromium/publish/publish-extension), and [store policies](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies).
