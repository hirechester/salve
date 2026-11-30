import manifest from '../extension/manifest.json';

export function initializeChromeSetup(closeSettings: () => void) {
  const chromeOnDesktop = /Chrome\//.test(navigator.userAgent)
    && !/Edg|OPR|Mobile|Android/.test(navigator.userAgent);
  if (!chromeOnDesktop) return;

  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const dialog = get<HTMLDialogElement>('chrome-setup-dialog');
  const reminder = get<HTMLButtonElement>('chrome-setup-reminder');
  const address = get<HTMLInputElement>('chrome-extensions-url');
  const status = get<HTMLElement>('chrome-copy-status');
  // The site's framing policy only permits Chrome extension ancestors.
  // Keep install reminders out of the already-installed new-tab experience.
  const installedView = window.self !== window.top;
  const download = get<HTMLAnchorElement>('chrome-extension-download');
  download.href = `/downloads/salve-new-tab-v${manifest.version}.zip`;
  download.download = `salve-new-tab-v${manifest.version}.zip`;
  get<HTMLElement>('chrome-extension-version').textContent = `Version ${manifest.version}`;
  address.value = 'chrome://extensions';
  get<HTMLElement>('chrome-settings-section').hidden = false;
  try { reminder.hidden = installedView || localStorage.getItem('salve:chrome-setup-dismissed') === '1'; }
  catch { reminder.hidden = installedView; }

  function openGuide() {
    closeSettings();
    status.textContent = '';
    dialog.showModal();
  }
  reminder.addEventListener('click', openGuide);
  get<HTMLElement>('chrome-setup-settings').addEventListener('click', openGuide);
  get<HTMLElement>('close-chrome-setup').addEventListener('click', () => dialog.close());
  get<HTMLElement>('chrome-setup-done').addEventListener('click', () => {
    try { localStorage.setItem('salve:chrome-setup-dismissed', '1'); } catch { /* Dismiss for this visit. */ }
    reminder.hidden = true;
    dialog.close();
  });
  get<HTMLElement>('copy-chrome-extensions').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.value);
      status.textContent = 'Copied. Paste it into Chrome’s address bar and press Enter.';
    } catch {
      address.focus();
      address.select();
      status.textContent = 'Copy the selected address, then paste it into Chrome’s address bar.';
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  window.addEventListener('storage', event => {
    if (event.key === 'salve:chrome-setup-dismissed') reminder.hidden = installedView || event.newValue === '1';
  });
}
