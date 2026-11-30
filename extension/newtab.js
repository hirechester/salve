const salveUrl = 'https://salve.page/';

if (location.protocol === 'safari-web-extension:') {
  // Safari uses its own new-tab selection; direct navigation keeps site storage
  // in the normal first-party context there.
  location.replace(salveUrl);
} else {
  // Keep Chrome's native new-tab document and omnibox focus. Redirecting the
  // top-level page navigates away from the new tab and loses that behavior.
  const frame = document.createElement('iframe');
  frame.title = 'Salve new tab';
  frame.src = salveUrl;
  frame.allow = 'clipboard-write';
  frame.addEventListener('load', () => { document.getElementById('fallback').hidden = true; });
  document.body.append(frame);
}
