import { execFileSync } from 'node:child_process';
// Standard-library ZIP creation; the downloadable extension has no dependencies.
execFileSync('python3', ['-c', `import zipfile,pathlib
with zipfile.ZipFile('public/salve-new-tab.zip','w',zipfile.ZIP_DEFLATED) as archive:
 for path in sorted(pathlib.Path('extension').iterdir()):
  archive.write(path, path.name)
`]);
