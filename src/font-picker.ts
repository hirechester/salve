import { defaults, fontPairs, serifClockPairs, type FontPair } from './shared';

export function createFontPicker(root: HTMLElement) {
  const trigger = root.querySelector<HTMLButtonElement>('[role=combobox]')!;
  const list = root.querySelector<HTMLUListElement>('[role=listbox]')!;
  const field = root.querySelector<HTMLInputElement>('input')!;
  const valueLabel = root.querySelector<HTMLElement>('.pair-preview')!;
  const entries = Object.entries(fontPairs) as [FontPair, string][];
  let selected: FontPair = defaults.fontPair;
  let active = 0;
  let search = '';
  let searchTime = 0;

  function preview(label: string, key: FontPair) {
    const [sans, serif] = label.split(' + ');
    const container = document.createElement('span');
    container.className = 'pair-preview';
    const sansName = document.createElement('span');
    sansName.className = 'pair-sans';
    sansName.textContent = sans;
    sansName.style.fontFamily = `"${sans}", ${serifClockPairs.includes(key) ? 'serif' : 'sans-serif'}`;
    const plus = document.createElement('span');
    plus.className = 'pair-plus';
    plus.textContent = '+';
    const serifName = document.createElement('span');
    serifName.className = 'pair-serif';
    serifName.textContent = serif;
    serifName.style.fontFamily = `"${serif}", ${serifClockPairs.includes(key) ? 'sans-serif' : 'serif'}`;
    container.append(sansName, document.createTextNode(' '), plus, document.createTextNode(' '), serifName);
    return container;
  }

  const options = entries.map(([key, label], index) => {
    const option = document.createElement('li');
    option.id = `font-option-${key}`;
    option.role = 'option';
    option.dataset.value = key;
    option.setAttribute('aria-label', label);
    option.append(preview(label, key));
    const check = document.createElement('span');
    check.className = 'font-picker-check';
    check.textContent = '✓';
    check.setAttribute('aria-hidden', 'true');
    option.append(check);
    option.addEventListener('pointerdown', e => e.preventDefault());
    option.addEventListener('pointermove', () => highlight(index, false));
    option.addEventListener('click', () => choose(index));
    list.append(option);
    return option;
  });

  function setValue(key: FontPair) {
    selected = Object.hasOwn(fontPairs, key) ? key : defaults.fontPair;
    field.value = selected;
    valueLabel.replaceChildren(...preview(fontPairs[selected], selected).childNodes);
    options.forEach((option, index) => option.setAttribute('aria-selected', String(entries[index][0] === selected)));
  }
  function highlight(index: number, scroll = true) {
    active = index;
    options.forEach((option, i) => option.classList.toggle('is-active', i === index));
    if (!list.hidden) {
      trigger.setAttribute('aria-activedescendant', options[index].id);
      if (scroll) options[index].scrollIntoView({ block: 'nearest' });
    }
  }
  function position() {
    const rect = trigger.getBoundingClientRect();
    const dialog = root.closest('dialog')!.getBoundingClientRect();
    const below = Math.min(dialog.bottom, innerHeight) - rect.bottom - 18;
    const above = rect.top - Math.max(dialog.top, 0) - 18;
    const up = below < 250 && above > below;
    root.classList.toggle('opens-up', up);
    list.style.maxHeight = `${Math.max(80, Math.min(300, up ? above : below))}px`;
  }
  function open(index = entries.findIndex(([key]) => key === selected)) {
    list.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    position();
    highlight(index);
  }
  function close() {
    list.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-activedescendant');
    search = '';
  }
  function choose(index: number) {
    setValue(entries[index][0]);
    field.dispatchEvent(new Event('change', { bubbles: true }));
    close();
    trigger.focus({ preventScroll: true });
  }

  trigger.addEventListener('click', () => list.hidden ? open() : close());
  trigger.addEventListener('keydown', event => {
    const key = event.key;
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
      event.preventDefault();
      if (list.hidden) open(key === 'Home' ? 0 : key === 'End' ? entries.length - 1 : undefined);
      else highlight(key === 'Home' ? 0 : key === 'End' ? entries.length - 1 : (active + (key === 'ArrowDown' ? 1 : -1) + entries.length) % entries.length);
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (list.hidden) open(); else choose(active);
    } else if (key === 'Escape' && !list.hidden) {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (key === 'Tab') close();
    else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      search = performance.now() - searchTime < 700 ? search + key.toLowerCase() : key.toLowerCase();
      searchTime = performance.now();
      const index = entries.findIndex(([, label]) => label.toLowerCase().startsWith(search));
      if (index >= 0) { if (list.hidden) open(index); else highlight(index); }
    }
  });
  root.addEventListener('focusout', event => { if (!root.contains(event.relatedTarget as Node | null)) close(); });
  document.addEventListener('pointerdown', event => { if (!root.contains(event.target as Node)) close(); });
  window.addEventListener('resize', () => { if (!list.hidden) position(); });
  setValue(selected);
  return { setValue, close };
}
