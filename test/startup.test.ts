import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fontPairs } from '../src/shared.ts';

const bootstrap = readFileSync(new URL('../public/wallpaper-init.js', import.meta.url), 'utf8');

// Font downloads, the app bundle, and DOM ready never complete in this fixture.
// Startup must still restore the saved view without hiding any of the interface.
function start(pair: string, storageBlocked = false) {
  const wallpaper = 'https://images.unsplash.com/photo-test';
  const styles = new Map<string, string>();
  const links: { href: string; as: string; crossOrigin?: string }[] = [];
  const root = {
    dataset: {} as Record<string, string>,
    style: { setProperty: (key: string, value: string) => styles.set(key, value) },
    setAttribute: (name: string) => assert.notEqual(name, 'data-fonts-pending'),
  };
  const forbiddenWait = () => { throw new Error('Font loading must not gate page rendering'); };
  runInNewContext(bootstrap, {
    URL,
    location: { origin: 'https://salve.page' },
    document: {
      documentElement: root,
      createElement: () => ({}),
      head: { append: (link: typeof links[number]) => {
        if (link.as === 'font' && !storageBlocked) assert.match(styles.get('--wallpaper-image') || '', /photo-test/);
        links.push(link);
      } },
      addEventListener: forbiddenWait,
      fonts: { load: forbiddenWait },
    },
    setTimeout: forbiddenWait,
    localStorage: { getItem: (key: string) => {
      if (storageBlocked) throw new Error('Storage unavailable');
      if (key === 'salve:settings') return JSON.stringify({ fontPair: pair });
      if (key === 'salve:photo') return JSON.stringify({ photo: { url: wallpaper } });
      return null;
    } },
  });
  return { root, links };
}

test('all saved pairings preload real local fonts without delaying the saved wallpaper or UI', () => {
  for (const pair of Object.keys(fontPairs)) {
    const { root, links } = start(pair);
    assert.equal(root.dataset.fontPair, pair);
    const fonts = links.filter(link => link.as === 'font');
    assert.ok(fonts.length >= 2);
    for (const font of fonts) {
      assert.equal(font.crossOrigin, 'anonymous');
      assert.ok(existsSync(new URL(`../public${font.href}`, import.meta.url)), font.href);
    }
  }
});

test('invalid settings and unavailable storage still preload the default without a visibility gate', () => {
  for (const blocked of [false, true]) {
    assert.equal(start('__proto__', blocked).root.dataset.fontPair, 'inter-newsreader');
  }
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /src="\/font-init\.js"/);
  assert.doesNotMatch(css, /data-fonts-pending/);
});
