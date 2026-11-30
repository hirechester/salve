// Run before first paint, without waiting for the application bundle or APIs.
// Only preload the selected image, so refreshes never display the default first.
(() => {
  let image = null;
  // A new browser has no chosen image yet. Do not paint a fallback that will
  // immediately be replaced by the first daily photo.
  document.documentElement.style.setProperty('--wallpaper-image', 'none');
  try {
    const custom = localStorage.getItem('salve:local-wallpaper');
    if (custom && custom.length <= 2000000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(custom)) {
      image = custom;
      document.documentElement.setAttribute('data-local-wallpaper', '');
      document.documentElement.style.setProperty('--wallpaper-image', `url(${JSON.stringify(image)})`);
    } else {
      const saved = JSON.parse(localStorage.getItem('salve:photo') || 'null');
      const url = new URL(typeof saved?.photo?.url === 'string' ? saved.photo.url : '/', location.origin);
      if (url.protocol === 'https:' && url.hostname === 'images.unsplash.com') {
        image = url.href;
        document.documentElement.style.setProperty('--wallpaper-image', `url(${JSON.stringify(image)})`);
      }
    }
    const settings = JSON.parse(localStorage.getItem('salve:settings') || 'null');
    const fontPairs = ['inter-newsreader', 'lato-lora', 'manrope-dm-serif', 'dm-sans-libre', 'source-sans-crimson', 'playfair-lato', 'cormorant-inter', 'bodoni-dm-sans', 'fraunces-manrope', 'eb-garamond-source-sans'];
    if (fontPairs.includes(settings?.fontPair)) document.documentElement.dataset.fontPair = settings.fontPair;
    if (typeof settings?.dim === 'number' && Number.isFinite(settings.dim)) {
      document.documentElement.style.setProperty('--dim', String(Math.min(65, Math.max(10, settings.dim)) / 100));
    }
  } catch { /* Storage can be unavailable; the bundled background still works. */ }
  if (!image) {
    document.documentElement.setAttribute('data-wallpaper-pending', '');
    return;
  }
  const preload = document.createElement('link');
  preload.rel = 'preload';
  preload.as = 'image';
  preload.href = image;
  document.head.append(preload);
})();
