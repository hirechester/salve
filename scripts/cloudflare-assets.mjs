// Used by the connected Cloudflare deployment flow. Upload-session credentials
// arrive over stdin and remain in memory. Normal CLI deployments use `npm run deploy`.
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { extname, join } from 'node:path';

const root = '.cloudflare/output/v1/workers/default';
const assets = join(root, 'assets');
const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain', '.zip': 'application/zip' };
async function walk(dir, prefix = '') {
  const list = [];
  for (const file of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, file.name), name = `${prefix}/${file.name}`;
    if (file.isDirectory()) list.push(...await walk(path, name));
    else if (!['_headers', '_redirects'].includes(file.name)) {
      const bytes = await readFile(path);
      list.push({ name, path, hash: createHash('sha256').update(bytes).digest('hex').slice(0, 32), size: bytes.length });
    }
  }
  return list;
}
const files = await walk(assets);
if (process.argv[2] === 'manifest') {
  console.log(JSON.stringify(Object.fromEntries(files.map(f => [f.name, { hash: f.hash, size: f.size }]))));
} else if (process.argv[2] === 'bundle') {
  console.log(JSON.stringify({ code: await readFile(join(root, 'bundle/index.js'), 'utf8'), headers: await readFile(join(assets, '_headers'), 'utf8') }));
} else if (process.argv[2] === 'upload') {
  process.stderr.write('Ready for upload session on stdin (input is hidden).\n');
  const readline = await import('node:readline');
  const lines = readline.createInterface({ input: process.stdin });
  const [line] = await new Promise(resolve => lines.once('line', line => resolve([line])));
  lines.close();
  const session = JSON.parse(line);
  let completion = session.jwt;
  for (const bucket of session.buckets) {
    const body = new FormData();
    for (const hash of bucket) {
      const f = files.find(f => f.hash === hash);
      if (!f) throw new Error('Asset hash not found in local build');
      body.append(hash, new Blob([(await readFile(f.path)).toString('base64')], { type: mime[extname(f.name)] || 'application/octet-stream' }), f.name.slice(1));
    }
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${session.accountId}/workers/assets/upload?base64=true`, { method: 'POST', headers: { Authorization: `Bearer ${session.jwt}` }, body });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(`Asset upload failed: ${response.status} ${JSON.stringify(data.errors)}`);
    if (data.result?.jwt) completion = data.result.jwt;
  }
  console.log(JSON.stringify({ jwt: completion }));
} else throw new Error('Use manifest, bundle, or upload');
