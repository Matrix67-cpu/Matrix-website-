import { existsSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, dirname, isDirectory } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const failures = [];
let checkedReferences = 0;
let checkedScripts = 0;

function fail(message) { failures.push(message); }
function read(path) {
  try { return readFileSync(resolve(root, path), 'utf8'); }
  catch { fail(`Missing required file: ${path}`); return ''; }
}
function exists(path) {
  try { return existsSync(resolve(root, path)); } catch { return false; }
}
function localPath(reference, fromFile) {
  const clean = reference.split(/[?#]/, 1)[0];
  if (!clean || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(clean)) return null;
  let decoded = clean;
  try { decoded = decodeURIComponent(clean); } catch {}
  const base = decoded.startsWith('/') ? root : resolve(root, dirname(fromFile));
  return resolve(base, decoded.replace(/^\/+/, ''));
}
function checkReference(reference, fromFile) {
  if (!reference || reference.startsWith('#') || /^(?:data:|blob:|javascript:|mailto:|tel:)/i.test(reference)) return;
  const target = localPath(reference, fromFile);
  if (!target) return;
  checkedReferences++;
  if (!existsSync(target)) fail(`Broken local asset reference in ${fromFile}: ${reference}`);
}

// Required application shell and its supporting files.
const required = [
  'index.html', 'social.html', 'config.js', 'sw.js',
  'manifest.webmanifest', 'social-enhancements.js', 'media-channels.js',
  'icons/matrix-logo.webp', 'icons/matrix-icon-192.svg'
];
for (const file of required) if (!exists(file)) fail(`Missing required application file: ${file}`);

// Internal operational documentation and build configuration must not be public assets.
const ignore = read('.assetsignore');
for (const file of ['MATRIX-FINAL-README.txt', 'README-GOOGLE-ONLY.txt', '.github/**', 'database/**', 'supabase/**', 'wrangler.jsonc']) {
  if (!ignore.includes(file)) fail(`.assetsignore must exclude ${file}`);
}

// Never allow private backend credentials into browser-delivered source.
const publicFiles = ['index.html', 'social.html', 'config.js', 'sw.js', 'social-enhancements.js', 'media-channels.js'];
const secretPatterns = [
  /SUPABASE_SERVICE_ROLE/i,
  /\bservice_role\b/i,
  /sb_secret_[A-Za-z0-9_-]+/i,
  /GOOGLE_CLIENT_SECRET/i,
  /SENTRY_AUTH_TOKEN/i,
  /POSTHOG_PERSONAL_API_KEY/i,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/
];
for (const file of publicFiles) {
  const source = read(file);
  for (const pattern of secretPatterns) {
    if (pattern.test(source)) fail(`Potential private credential pattern ${pattern} found in public file: ${file}`);
  }
}

// Check every local script/link/image reference in the primary pages.
for (const file of ['index.html', 'social.html']) {
  const html = read(file);
  const tags = html.match(/<(?:script|link|img|source|video|audio)\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const attr = tag.match(/\b(?:src|href)\s*=\s*(["'])(.*?)\1/i);
    if (attr) checkReference(attr[2].trim(), file);
  }

  // Parse-check inline JavaScript using the same Node runtime used by Workers Builds.
  const blocks = html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi);
  let blockIndex = 0;
  for (const block of blocks) {
    const attrs = block[1] || '';
    if (/\bsrc\s*=/i.test(attrs)) continue;
    const type = attrs.match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase() || '';
    if (type && !['text/javascript', 'application/javascript', 'module'].includes(type)) continue;
    const code = block[2].trim();
    if (!code) continue;
    const extension = type === 'module' ? '.mjs' : '.js';
    const temp = resolve(tmpdir(), `matrix-inline-${process.pid}-${file.replace(/\W/g, '')}-${blockIndex++}${extension}`);
    try {
      writeFileSync(temp, code, 'utf8');
      const result = spawnSync(process.execPath, ['--check', temp], { encoding: 'utf8' });
      checkedScripts++;
      if (result.status !== 0) fail(`Inline script syntax error in ${file}:\n${result.stderr || result.stdout || 'node --check failed'}`);
    } finally {
      try { rmSync(temp, { force: true }); } catch {}
    }
  }
}

// Parse-check standalone JavaScript files without executing browser code.
for (const file of ['config.js', 'sw.js', 'social-enhancements.js', 'media-channels.js']) {
  if (!exists(file)) continue;
  const result = spawnSync(process.execPath, ['--check', resolve(root, file)], { encoding: 'utf8' });
  checkedScripts++;
  if (result.status !== 0) fail(`JavaScript syntax error in ${file}:\n${result.stderr || result.stdout || 'node --check failed'}`);
}

// Verify the PWA manifest and every pre-cached app-shell asset.
try { JSON.parse(read('manifest.webmanifest')); }
catch (error) { fail(`Invalid manifest.webmanifest: ${error.message}`); }
const serviceWorker = read('sw.js');
const appShell = serviceWorker.match(/const\s+APP_SHELL\s*=\s*\[([\s\S]*?)\]\s*;/);
if (!appShell) fail('Could not find the APP_SHELL asset list in sw.js.');
else {
  const assets = [...appShell[1].matchAll(/["']([^"']+)["']/g)].map(match => match[1]);
  for (const asset of assets) {
    const target = localPath(asset, 'sw.js');
    if (target && !existsSync(target)) fail(`PWA app-shell asset does not exist: ${asset}`);
  }
}

if (failures.length) {
  console.error('MATRIX quality gate failed:');
  for (const failure of failures) console.error(` - ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`MATRIX quality gate passed: ${required.length} required files, ${checkedReferences} local references, ${checkedScripts} JavaScript syntax checks, manifest and PWA cache validated.`);
}
