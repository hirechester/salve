import { execFileSync } from 'node:child_process';
// Standard-library ZIP creation; the downloadable extension has no dependencies.
execFileSync('python3', ['-c', `import zipfile,pathlib,json,shutil
version = json.loads(pathlib.Path('extension/manifest.json').read_text())['version']
with zipfile.ZipFile('public/salve-new-tab.zip','w',zipfile.ZIP_DEFLATED) as archive:
 for path in sorted(pathlib.Path('extension').iterdir()):
  archive.write(path, path.name)
downloads = pathlib.Path('public/downloads')
downloads.mkdir(exist_ok=True)
shutil.copyfile('public/salve-new-tab.zip', downloads / f'salve-new-tab-v{version}.zip')
`]);
