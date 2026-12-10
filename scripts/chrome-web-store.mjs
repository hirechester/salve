import { readFile } from 'node:fs/promises';
import { sign } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const scope = 'https://www.googleapis.com/auth/chromewebstore';
const tokenUrl = 'https://oauth2.googleapis.com/token';
const command = process.argv[2];

function usage() {
  console.log(`Chrome Web Store API v2 publishing for an existing Salve store item.

Commands:
  npm run cws:status   Read upload/review/publication status.
  npm run cws:upload   Upload the current version's built extension ZIP.
  npm run cws:submit   Submit the uploaded revision for review and publication.

Required environment:
  CWS_PUBLISHER_ID          Publisher ID from the developer dashboard.
  CWS_EXTENSION_ID          32-letter item ID from the first dashboard upload.
  CWS_SERVICE_ACCOUNT_JSON  Service-account JSON supplied as a runtime secret.

Alternatively, GOOGLE_APPLICATION_CREDENTIALS can point to a private key file
outside the repository. Credentials and tokens are never printed. Create the
first item, listing, and privacy disclosures in the dashboard before using
these commands. Build before upload; Google requires a new manifest version
for subsequent package uploads. Submit follows the item's publication settings
and can publish automatically after approval.`);
}

async function accountCredentials() {
  let source = process.env.CWS_SERVICE_ACCOUNT_JSON;
  if (!source && process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    source = await readFile(process.env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8');
  }
  if (!source) throw new Error('Set CWS_SERVICE_ACCOUNT_JSON as a runtime secret, or GOOGLE_APPLICATION_CREDENTIALS to a key file outside the repository.');
  let account;
  try { account = JSON.parse(source); }
  catch { throw new Error('The service-account credential is not valid JSON. Its contents have not been printed.'); }
  if (account.type !== 'service_account' || typeof account.client_email !== 'string' || typeof account.private_key !== 'string') {
    throw new Error('The credential must be a Google service-account JSON key with client_email and private_key fields.');
  }
  return account;
}

async function accessToken() {
  const account = await accountCredentials();
  const issued = Math.floor(Date.now() / 1000);
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iss: account.client_email, scope, aud: tokenUrl, iat: issued, exp: issued + 3600 })}`;
  let signature;
  try { signature = sign('RSA-SHA256', Buffer.from(unsigned), account.private_key).toString('base64url'); }
  catch { throw new Error('The service-account private key could not sign the authentication request.'); }
  const response = await fetch(tokenUrl, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`Google service-account authentication failed (HTTP ${response.status}). Check the key, account status, and runtime clock.`);
  const result = await response.json();
  if (typeof result.access_token !== 'string') throw new Error('Google did not return an access token.');
  return result.access_token;
}

async function main() {
  if (process.argv.includes('--help') || !command) { usage(); return; }
  if (!['status', 'upload', 'submit'].includes(command)) throw new Error('Use status, upload, or submit; pass --help for setup instructions.');
  const publisher = process.env.CWS_PUBLISHER_ID;
  const item = process.env.CWS_EXTENSION_ID;
  if (!publisher || !/^[a-zA-Z0-9-]+$/.test(publisher)) throw new Error('Set CWS_PUBLISHER_ID to the publisher ID shown in Settings.');
  if (!item || !/^[a-p]{32}$/.test(item)) throw new Error('Set CWS_EXTENSION_ID to the 32-letter item ID assigned by the first dashboard upload.');

  let packageBytes;
  let version;
  if (command === 'upload') {
    ({ version } = JSON.parse(await readFile(new URL('extension/manifest.json', root), 'utf8')));
    const packageUrl = new URL(`public/downloads/salve-new-tab-v${version}.zip`, root);
    try { packageBytes = await readFile(packageUrl); }
    catch { throw new Error(`Build the extension first with npm run build. Expected ${fileURLToPath(packageUrl)}.`); }
  }

  const token = await accessToken();
  const itemPath = `v2/publishers/${encodeURIComponent(publisher)}/items/${encodeURIComponent(item)}`;
  const action = command === 'status' ? 'fetchStatus' : command === 'upload' ? 'upload' : 'publish';
  const url = `https://chromewebstore.googleapis.com/${command === 'upload' ? 'upload/' : ''}${itemPath}:${action}`;
  const response = await fetch(url, {
    method: command === 'status' ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${token}`, ...(command === 'upload' ? { 'Content-Type': 'application/zip' } : {}) },
    ...(packageBytes ? { body: packageBytes } : {}),
    signal: AbortSignal.timeout(command === 'upload' ? 120000 : 30000),
  });
  if (!response.ok) throw new Error(`Chrome Web Store ${command} failed (HTTP ${response.status}). Check API enablement, the linked service account, item/publisher IDs, package version, and completed dashboard fields.`);
  const result = await response.json();
  console.log(JSON.stringify({ command, ...(version ? { version } : {}), result }, null, 2));
  if (command === 'upload') console.log('Upload does not submit or publish. Check cws:status before running cws:submit.');
}

main().catch(error => {
  // Authentication responses, private keys, signed JWTs, and access tokens must
  // never be included in command output.
  console.error(`Chrome Web Store: ${error.message}`);
  process.exitCode = 1;
});
