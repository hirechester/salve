export function initializeEdgeSetup(closeSettings: () => void) {
  const edgeOnDesktop = /Edg\//.test(navigator.userAgent)
    && !/Mobile|Android/.test(navigator.userAgent);
  if (!edgeOnDesktop) return;

  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const dialog = get<HTMLDialogElement>('edge-setup-dialog');
  const reminder = get<HTMLButtonElement>('edge-setup-reminder');
  const address = get<HTMLInputElement>('edge-setup-url');
  const status = get<HTMLElement>('edge-copy-status');
  const dismissedKey = 'salve:edge-setup-dismissed';
  const installedView = window.self !== window.top;
  address.value = 'https://salve.page/';
  get<HTMLElement>('edge-settings-section').hidden = false;
  try { reminder.hidden = installedView || localStorage.getItem(dismissedKey) === '1'; }
  catch { reminder.hidden = installedView; }

  function openGuide() {
    closeSettings();
    status.textContent = '';
    dialog.showModal();
  }
  reminder.addEventListener('click', openGuide);
  get<HTMLElement>('edge-setup-settings').addEventListener('click', openGuide);
  get<HTMLElement>('close-edge-setup').addEventListener('click', () => dialog.close());
  get<HTMLElement>('edge-setup-done').addEventListener('click', () => {
    try { localStorage.setItem(dismissedKey, '1'); } catch { /* Dismiss for this visit. */ }
    reminder.hidden = true;
    dialog.close();
  });
  get<HTMLElement>('copy-edge-url').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.value);
      status.textContent = 'Address copied. Paste it into Edge’s startup or Home page setting.';
    } catch {
      address.focus();
      address.select();
      const shortcut = /Macintosh|Mac OS X/.test(navigator.userAgent) ? '⌘C' : 'Ctrl+C';
      status.textContent = `Press ${shortcut} to copy the selected address.`;
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  window.addEventListener('storage', event => {
    if (event.key === dismissedKey || event.key === null) reminder.hidden = installedView || event.newValue === '1';
  });
}
