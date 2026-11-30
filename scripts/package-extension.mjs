import { execFileSync } from 'node:child_process';
// Both browser packages use the same wrapper and version. No native Safari app
// is built here; Apple's packager must run with Xcode on a Mac.
execFileSync('python3', ['-c', `import zipfile,pathlib,json,shutil
version = json.loads(pathlib.Path('extension/manifest.json').read_text())['version']
with zipfile.ZipFile('public/salve-new-tab.zip','w',zipfile.ZIP_DEFLATED) as archive:
 for path in sorted(pathlib.Path('extension').iterdir()):
  archive.write(path, path.name)
downloads = pathlib.Path('public/downloads')
downloads.mkdir(exist_ok=True)
shutil.copyfile('public/salve-new-tab.zip', downloads / f'salve-new-tab-v{version}.zip')
with zipfile.ZipFile('public/salve-safari.zip','w',zipfile.ZIP_DEFLATED) as archive:
 for path in sorted(pathlib.Path('extension').iterdir()):
  archive.write(path, f'extension/{path.name}')
 archive.write('docs/SAFARI.md', 'README.md')
 archive.write('scripts/prepare-safari.sh', 'prepare-safari.sh')
shutil.copyfile('public/salve-safari.zip', downloads / f'salve-safari-v{version}.zip')
`]);
