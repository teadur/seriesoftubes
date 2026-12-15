#!/usr/bin/env node
// Builds the game and serves it: what the self-hosting image runs (docker/site.Dockerfile, docs/SELF-HOSTING.md). The
// build takes about a second, so the SOT_* settings apply whenever the server starts. seriesoftub.es itself is
// GitHub Pages and never runs this (docs/adr/0001-github-pages-only.md).
//
//   node scripts/serve-site.js        PORT (8080), HOST (0.0.0.0), OUT and the build's own settings from the environment
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { execFileSync } = require('node:child_process');
const { listFiles } = require('./lib/page');

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json; charset=utf-8',
  xml: 'application/xml; charset=utf-8', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', ico: 'image/x-icon', woff2: 'font/woff2' };
const TEXT = /\.(html|js|json|webmanifest|xml|txt|svg|ico)$/;

// Every file of the site in memory by its URL path: only these can ever be served. Compressed once, when first asked.
function siteFiles(dir) {
  return new Map(listFiles(dir).map((f) => {
    const body = fs.readFileSync(path.join(dir, f)), z = {};
    return ['/' + f, { body, type: TYPES[path.extname(f).slice(1)] || 'application/octet-stream', tag: crypto.createHash('sha256').update(body).digest('base64url').slice(0, 22),
      as: (enc) => z[enc] ||= enc === 'br' ? zlib.brotliCompressSync(body, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } }) : zlib.gzipSync(body), text: TEXT.test(f) }];
  }));
}

function handler(files) {
  return (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { allow: 'GET, HEAD' }); res.end(); return; }
    let p;
    try { p = decodeURIComponent(req.url.split('?')[0]); } catch { p = ''; }
    const hit = files.get(p === '/' ? '/index.html' : p), f = hit || files.get('/404.html');
    const enc = f.text ? ['br', 'gzip'].find((e) => new RegExp(`\\b${e}\\b(?!\\s*;\\s*q=0(\\.0*)?\\s*(,|$))`).test(req.headers['accept-encoding'] || '')) : null;
    const etag = `"${f.tag}${enc ? '-' + enc : ''}"`;
    // no-cache: kept, but checked each time (an ETag's round trip), so a new version shows at once. Offline is sw.js's job.
    const h = { 'content-type': f.type, 'cache-control': 'no-cache', etag, vary: 'accept-encoding', 'x-content-type-options': 'nosniff' };
    if (hit && (req.headers['if-none-match'] || '').split(/\s*,\s*/).some((t) => t.replace(/^W\//, '') === etag)) { res.writeHead(304, h); res.end(); return; }
    const body = enc ? f.as(enc) : f.body;
    if (enc) h['content-encoding'] = enc;
    res.writeHead(hit ? 200 : 404, { ...h, 'content-length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
}

module.exports = { siteFiles, handler };

if (require.main === module) {
  const OUT = process.env.OUT || path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tubes-site-')), 'site');
  try { execFileSync(process.execPath, [path.join(__dirname, 'build.js')], { stdio: 'inherit', env: { ...process.env, OUT } }); } catch { process.exit(1); }
  const server = http.createServer(handler(siteFiles(path.resolve(__dirname, '..', OUT))));
  server.listen(Number(process.env.PORT || 8080), process.env.HOST || '0.0.0.0', () => console.log(`Serving Series of Tubes on port ${server.address().port}`));
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { server.close(() => process.exit(0)); server.closeIdleConnections(); });
}
