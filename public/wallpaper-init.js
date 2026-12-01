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

// Prioritize the saved pairing without delaying page rendering or hiding the UI.
(() => {
  const pairs = {
    'inter-newsreader': ['inter-latin', 'newsreader-latin'],
    'lato-lora': ['lato-300-latin', 'lato-400-latin', 'lora-400-700-latin'],
    'manrope-dm-serif': ['manrope-200-800-latin', 'dmserifdisplay-400-latin'],
    'dm-sans-libre': ['dmsans-100-1000-latin', 'librebaskerville-400-latin'],
    'source-sans-crimson': ['sourcesans3-200-900-latin', 'crimsonpro-200-900-latin'],
    'playfair-lato': ['playfairdisplay-400-900-latin', 'lato-300-latin', 'lato-400-latin'],
    'cormorant-inter': ['cormorantgaramond-300-700-latin', 'inter-latin'],
    'bodoni-dm-sans': ['bodonimoda-400-900-latin', 'dmsans-100-1000-latin'],
    'fraunces-manrope': ['fraunces-100-900-latin', 'manrope-200-800-latin'],
    'eb-garamond-source-sans': ['ebgaramond-400-800-latin', 'sourcesans3-200-900-latin'],
  };
  let pair = 'inter-newsreader';
  try {
    const saved = JSON.parse(localStorage.getItem('salve:settings') || 'null');
    if (Object.hasOwn(pairs, saved?.fontPair)) pair = saved.fontPair;
  } catch { /* Default pairing when storage is unavailable. */ }
  const root = document.documentElement;
  root.dataset.fontPair = pair;
  for (const file of pairs[pair]) {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'font';
    link.type = 'font/woff2';
    link.crossOrigin = 'anonymous';
    link.href = `/fonts/${file}.woff2`;
    document.head.append(link);
  }
})();
