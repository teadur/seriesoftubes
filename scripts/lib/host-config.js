// What a copy of the game on someone else's address changes, from the environment (docs/SELF-HOSTING.md). The site on
// GitHub Pages sets none of these, and its build is then exactly what it is without this file.
//   SOT_SITE_URL    the copy's own address, e.g. https://tubes.example.org (canonical link, previews, sitemap, sharing)
//   SOT_STATS_URL   a ridiculytics collector of its own; empty: no visit counter at all
//   SOT_RELAY_URL   the Multimode server it offers instead of the project's list, wss://…; empty: it offers none
const OFFICIAL = 'https://seriesoftub.es';

// {site, stats, relay}: undefined where not set, '' where switched off. Throws on anything that is not an address.
function hostConfig(env = process.env) {
  const url = (name, protocols, { path = true } = {}) => {
    const v = env[name] && env[name].trim();
    if (!v) return v;
    let u = null;
    try { u = new URL(v); } catch { /* reported below */ }
    const bad = !u || !protocols.includes(u.protocol) || u.username || u.password || u.search || u.hash || /["'<>\s;,\\]/.test(v);
    if (bad || (!path && u.pathname !== '/')) throw new Error(`${name} '${v}' must be a plain ${protocols.map((p) => p + '//').join(' or ')} address${path ? '' : ' without a path (the game lives at the root)'}`);
    return path ? v.replace(/\/+$/, '') : u.origin;
  };
  return {
    site: url('SOT_SITE_URL', ['https:', 'http:'], { path: false }) || undefined,
    stats: url('SOT_STATS_URL', ['https:', 'http:']),
    relay: url('SOT_RELAY_URL', ['wss:', 'ws:']),
  };
}

// The value baked into the page (src/game/00-core/16-host-config.js), only what is set. "<" cannot occur (checked above).
const PLACEHOLDER = '/*__HOST_CFG__*/{}';
function bakePage(html, cfg) {
  if (!html.includes(PLACEHOLDER)) throw new Error('host config placeholder missing from the page');
  html = html.replace(PLACEHOLDER, () => JSON.stringify(cfg));
  // The addresses in the <head>, before the styles and the game: canonical link, previews, structured data.
  const at = html.indexOf('<style>');
  let head = html.slice(0, at);
  if (cfg.site) head = head.replaceAll(OFFICIAL, cfg.site);
  // Without a counter the page has no business with the host its script comes from.
  if (cfg.stats === '') head = head.replace(/<link rel="preconnect" href="https:\/\/cdn\.jsdelivr\.net"[^>]*>\n/, '');
  return head + html.slice(at);
}

module.exports = { hostConfig, bakePage, OFFICIAL };
