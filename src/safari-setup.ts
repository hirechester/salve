export function initializeSafariSetup(closeSettings: () => void) {
  const safariOnMac = /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints < 2
    && /Version\/.+Safari\//.test(navigator.userAgent)
    && !/Chrome|Chromium|CriOS|Edg|OPR|FxiOS/.test(navigator.userAgent);
  if (!safariOnMac) return;

  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const dialog = get<HTMLDialogElement>('safari-setup-dialog');
  const reminder = get<HTMLButtonElement>('safari-setup-reminder');
  const address = get<HTMLInputElement>('safari-setup-url');
  const status = get<HTMLElement>('safari-copy-status');
  address.value = 'https://salve.page/';
  get<HTMLElement>('safari-settings-section').hidden = false;
  try { reminder.hidden = localStorage.getItem('salve:safari-setup-dismissed') === '1'; }
  catch { reminder.hidden = false; }

  function openGuide() {
    closeSettings();
    status.textContent = '';
    dialog.showModal();
  }
  reminder.addEventListener('click', openGuide);
  get<HTMLElement>('safari-setup-settings').addEventListener('click', openGuide);
  get<HTMLElement>('close-safari-setup').addEventListener('click', () => dialog.close());
  get<HTMLElement>('safari-setup-done').addEventListener('click', () => {
    try { localStorage.setItem('salve:safari-setup-dismissed', '1'); } catch { /* This visit still stays quiet. */ }
    reminder.hidden = true;
    dialog.close();
  });
  get<HTMLElement>('copy-safari-url').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.value);
      status.textContent = 'Address copied. Paste it into Safari’s Homepage field.';
    } catch {
      address.focus();
      address.select();
      status.textContent = 'Press ⌘C to copy the selected address.';
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  window.addEventListener('storage', event => {
    if (event.key === 'salve:safari-setup-dismissed') reminder.hidden = event.newValue === '1';
  });
}
