import { execFileSync } from 'node:child_process';
// Chrome, Edge, and Safari use the same wrapper and version. No native Safari app
// is built here; Apple's packager must run with Xcode on a Mac.
execFileSync('python3', ['-c', `import zipfile,pathlib,json,shutil
version = json.loads(pathlib.Path('extension/manifest.json').read_text())['version']
with zipfile.ZipFile('public/salve-new-tab.zip','w',zipfile.ZIP_DEFLATED) as archive:
 for path in sorted(pathlib.Path('extension').iterdir()):
  archive.write(path, path.name)
downloads = pathlib.Path('public/downloads')
downloads.mkdir(exist_ok=True)
shutil.copyfile('public/salve-new-tab.zip', downloads / f'salve-new-tab-v{version}.zip')
shutil.copyfile('public/salve-new-tab.zip', 'public/salve-edge.zip')
shutil.copyfile('public/salve-new-tab.zip', downloads / f'salve-edge-v{version}.zip')
with zipfile.ZipFile('public/salve-safari.zip','w',zipfile.ZIP_DEFLATED) as archive:
 for path in sorted(pathlib.Path('extension').iterdir()):
  archive.write(path, f'extension/{path.name}')
 archive.write('docs/SAFARI.md', 'README.md')
 archive.write('scripts/prepare-safari.sh', 'prepare-safari.sh')
shutil.copyfile('public/salve-safari.zip', downloads / f'salve-safari-v{version}.zip')
store_assets = pathlib.Path('docs/store-assets')
required = [('store-icon-128.png', (128, 128)), ('01-new-tab-1280x800.png', (1280, 800)), ('02-settings-1280x800.png', (1280, 800)), ('small-promo-440x280.png', (440, 280))]
if store_assets.exists() and any(store_assets.iterdir()):
 import struct
 for name, size in required:
  data = (store_assets / name).read_bytes()
  if data[:8] != b'\\x89PNG\\r\\n\\x1a\\n' or struct.unpack('>II', data[16:24]) != size:
   raise ValueError(f'Invalid store artwork: {name}; expected PNG {size}')
  if name == 'small-promo-440x280.png' and (data[24] != 8 or data[25] != 2):
   raise ValueError('The small promo must be a 24-bit RGB PNG without alpha')
 shutil.copyfile(store_assets / 'small-promo-440x280.png', downloads / 'salve-small-promo-440x280.png')
 package = f'salve-new-tab-v{version}.zip'
 with zipfile.ZipFile(downloads / f'salve-chrome-web-store-v{version}.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
  archive.write(downloads / package, package)
  archive.write('docs/CHROME-WEB-STORE.md', 'STORE-LISTING-AND-REVIEW.md')
  archive.write('public/privacy.html', 'privacy-policy.html')
  for name, _ in required:
   archive.write(store_assets / name, f'artwork/{name}')
  archive.writestr('START-HERE.txt', f'''Salve New Tab {version} - Chrome Web Store release kit

1. Extract this release kit.
2. In Chrome Web Store Dashboard > Items > New item, upload {package}.
   Upload that extension ZIP only, not this whole release kit or the artwork folder.
3. Use artwork/store-icon-128.png as the store icon.
4. Upload artwork/01-new-tab-1280x800.png and artwork/02-settings-1280x800.png as screenshots.
5. Upload artwork/small-promo-440x280.png in the Small promo tile field.
6. Copy the listing, privacy disclosures, and reviewer instructions from STORE-LISTING-AND-REVIEW.md.

Publisher: Ardens Technologies, LLC
Public contact: help@ardens.app
Website: https://salve.page/
Support: https://salve.page/support
Privacy policy: https://salve.page/privacy

The first store item must be created in the dashboard. A linked service account can automate later releases.
This kit does not submit or publish the listing.
''')
 edge_package = f'salve-edge-v{version}.zip'
 with zipfile.ZipFile(downloads / f'salve-edge-release-v{version}.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
  archive.write(downloads / edge_package, edge_package)
  archive.write('docs/EDGE.md', 'WINDOWS-TEST-AND-PUBLISH.md')
  archive.write('public/privacy.html', 'privacy-policy.html')
  archive.write('extension/icon.png', 'artwork/store-logo-256.png')
  for name, _ in required:
   if name != 'store-icon-128.png':
    archive.write(store_assets / name, f'artwork/{name}')
  archive.writestr('START-HERE.txt', f'''Salve New Tab {version} - Microsoft Edge preview and submission kit

1. Extract this release kit, then extract {edge_package} to a folder you will keep.
2. In Microsoft Edge, open edge://extensions, enable Developer mode, and select Load unpacked.
3. Select the extracted folder containing manifest.json and accept Edge's new-tab confirmation.
4. Complete the Windows checklist in WINDOWS-TEST-AND-PUBLISH.md.
5. Register Ardens Technologies, LLC for the free Microsoft Edge program in Partner Center.
6. When ready for certification, upload only {edge_package}, not this entire release kit.

The kit includes listing copy, permission explanations, hosted-frame disclosure, and artwork.
This is a preview build for Windows testing, not a published Microsoft Edge Add-ons listing.
The wrapper is identical to the shared Chrome package; Microsoft certification is separate.

Website: https://salve.page/
Support: https://salve.page/support
Privacy: https://salve.page/privacy
Public contact: help@ardens.app
''')
`]);
