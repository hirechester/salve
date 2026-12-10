# Chrome Web Store artwork

- `store-icon-128.png`: the existing Salve extension icon rendered at 128×128 pixels.
- `01-new-tab-1280x800.png`: a full-bleed capture of the built Salve app, with live daily content and optional weather for the example US ZIP code 10001.
- `02-settings-1280x800.png`: the same session with Settings open from the top.
- `small-promo-440x280.png`: opaque 24-bit RGB promotional artwork, exported at exactly 440×280 pixels. Generated using the existing illuminated-S logo and Salve’s alpine landscape style, with the brand, “A quieter beginning.” tagline, and “A Catholic new tab.” descriptor. This is promotional artwork rather than an app screenshot.

The screenshots use the bundled `public/wallpaper.jpg`, selected through Salve’s own local-image control. This is the Luca Bravo Unsplash landscape credited in the development guide, not a private user upload. The captures show the actual interface without retouching or mocked feature data; the only browser preference supplied for capture was the America/New_York timezone. No browser chrome is included.

`npm run build` validates the PNG dimensions and adds these assets to the generated Chrome Web Store release kit. It also publishes the small promo separately at `/downloads/salve-small-promo-440x280.png` and checks its opaque 24-bit RGB format. Refresh the screenshots when the visible interface changes; they should continue to match the delivered experience.
