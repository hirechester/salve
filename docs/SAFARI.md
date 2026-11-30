# Salve in Safari on Mac

The same Salve page works in Chrome and Safari. Both receive the latest features from the hosted app; preferences and uploaded wallpapers stay separately in each browser.

## Set it up once

Open Salve in Safari on your Mac and click **Use Salve for new tabs**. The guide includes a **Copy address** button, the setup steps below, and a screenshot of Safari’s General settings. Select the screenshot to view it at full size. **Got it** hides the page shortcut; the guide remains available under **Salve Settings → At home in Safari**.

Safari can open Salve for every new tab using its built-in Homepage option:

1. Open **Safari → Settings → General**.
2. Set **Homepage** to **https://salve.page/**.
3. Set **New tabs open with** to **Homepage**.
4. Optionally set **New windows open with** to **Homepage**, too.
5. Open a new tab, then choose your wallpaper, font, and weather location in Salve's Settings.

This is the recommended everyday setup. It needs no extension, developer mode, Xcode, or App Store listing. See [Apple's Homepage instructions](https://support.apple.com/guide/safari/change-your-homepage-ibrw1020/mac).

## Optional Safari extension source kit

If you prefer an extension, [download the Safari source kit](https://salve.page/salve-safari.zip) and unzip it into a permanent folder. It contains the shared Salve extension, this guide, and `prepare-safari.sh`. It is source for local installation or packaging on a Mac, not a signed app installer.

### Temporary installation

If your Safari version offers **Settings → Developer → Add Temporary Extension**, select the kit's **extension** folder (the one containing `manifest.json`). Enable developer features in Safari's Advanced settings if the Developer tab is hidden, and follow Safari's prompt for unsigned extensions. Enable Salve in **Settings → Extensions**, then select **Salve New Tab** in **General → New tabs open with**.

Temporary extensions expire after 24 hours or when Safari quits. Use the Homepage setup above for a persistent daily setup. [Apple's local-extension instructions](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension) describe the available options for your version.

### Create a macOS app with Xcode

For a native extension host, install the full Xcode app on your Mac. In Terminal, change to the extracted kit folder and run:

```sh
bash prepare-safari.sh
```

The script uses Apple's Safari web extension packager (or its older converter name) to generate a macOS project under `build/safari`. It leaves existing output folders intact. To choose a different destination:

```sh
bash prepare-safari.sh /path/to/a/new/project-folder
```

Open the generated Xcode project. For a local development build, choose **Sign to Run Locally** for both the app and extension targets, then build and run the macOS app. Follow Apple's instructions to allow unsigned extensions in Safari, enable Salve under **Settings → Extensions**, and select it in **General → New tabs open with**. Safari resets its unsigned-extension setting when it quits.

Sharing a signed app requires Apple's signing and distribution steps. See [Apple's packaging guide](https://developer.apple.com/documentation/safariservices/packaging-a-web-extension-for-safari). The source kit does not contain certificates or a prebuilt Mac app.

## Keeping both browsers current

Daily features come from the same hosted page, so website updates appear in both browsers automatically. The Safari extension redirects a new tab to Salve. The Chrome extension embeds the hosted page so the address bar keeps its normal new-tab focus. Neither bundles a separate copy of the app. The shared manifest grants host access only to `https://salve.page/*`.

Chrome and Safari packages share the icon, description, redirect, manifest, and extension version. When those files change, update the installed extension files and reload the extension (or rebuild the Safari host app). Keep the source kit's extension folder in place: the generated Xcode project references it. If you distribute a native app update, also update the app and extension version/build values in Xcode.

This guide covers **Safari on Mac**. It does not provide an iPhone or iPad app or a mobile extension installer.
