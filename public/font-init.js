// Prioritize only the saved pairing, before the stylesheet/application arrives.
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
  if (!document.fonts) return;
  root.setAttribute('data-fonts-pending', '');
  const reveal = () => root.removeAttribute('data-fonts-pending');
  // A missing font or a stalled connection must never hide the page indefinitely.
  const timeout = setTimeout(reveal, 2500);
  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const style = getComputedStyle(root);
      const sans = style.getPropertyValue('--font-sans').trim();
      const serif = style.getPropertyValue('--font-serif').trim();
      const clock = style.getPropertyValue('--font-clock').trim() || sans;
      const clockWeight = style.getPropertyValue('--clock-weight').trim() || '200';
      await Promise.all([
        document.fonts.load(`${clockWeight} 100px ${clock}`, '0123456789:'),
        ...[350, 400, 450, 550].map(weight => document.fonts.load(`${weight} 16px ${sans}`)),
        document.fonts.load(`350 24px ${serif}`),
      ]);
    } catch { /* Show readable fallback text if a font fails. */ }
    finally { clearTimeout(timeout); reveal(); }
  }, { once: true });
})();
