// Checks that nothing points at a file or page that does not exist.
//
//   node scripts/check-site.mjs assets   content (src/data) and source code -> files in public/   (no build needed)
//   node scripts/check-site.mjs links    built pages in dist/ -> other pages and files             (run after a build)
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const root = process.cwd();
const mode = process.argv[2];
const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });

const missing = [];
const note = (from, target) => missing.push(`${from.replace(root + '/', '')}  ->  ${target}`);

if (mode === 'assets') {
  const FILE = /^\/(images|fonts|cv)\/.+\.[a-z0-9]+$|^\/(og-default\.jpg|favicon\.svg)$/i;
  const check = (from, value) => {
    if (FILE.test(value) && !existsSync(join(root, 'public', decodeURI(value)))) note(from, value);
  };
  for (const file of walk(join(root, 'src/data')).filter((f) => f.endsWith('.json'))) {
    const visit = (value) => {
      if (typeof value === 'string') check(file, value);
      else if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === 'object') Object.values(value).forEach(visit);
    };
    visit(JSON.parse(readFileSync(file, 'utf8')));
  }
  // articles: every picture and video they name, and the weight of the covers of published ones
  const postDir = join(root, 'src/data/posts');
  if (existsSync(postDir)) {
    for (const file of walk(postDir).filter((f) => f.endsWith('.mdoc'))) {
      const text = readFileSync(file, 'utf8');
      for (const match of text.matchAll(/\/(?:images|fonts|cv)\/[^\s"')\]}]+\.[a-z0-9]+/gi)) check(file, match[0]);
      const status = /^status:\s*(\w+)/m.exec(text)?.[1];
      const cover = /^cover:\s*(\S+)/m.exec(text)?.[1];
      if (status === 'ready' && cover && existsSync(join(root, 'public', cover)) && statSync(join(root, 'public', cover)).size > 300 * 1024) {
        note(file, `${cover} is over 300 KB (covers of published articles must be 300 KB or less)`);
      }
    }
  }
  for (const file of walk(join(root, 'src')).filter((f) => /\.(astro|ts|tsx|css)$/.test(f))) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(/['"(](\/(?:images|fonts|cv)\/[^'")\s${]+\.[a-z0-9]+|\/og-default\.jpg|\/favicon\.svg)['")]/gi)) check(file, match[1]);
  }
  for (const file of ['keystatic.config.ts']) {
    // Keystatic directories must exist as public folders so uploads land where the site reads them
    for (const match of readFileSync(join(root, file), 'utf8').matchAll(/directory: '(public\/[^']+)'/g)) {
      if (!existsSync(join(root, match[1]))) note(file, match[1] + ' (upload folder)');
    }
  }
} else if (mode === 'links') {
  const dist = join(root, 'dist');
  if (!existsSync(dist)) {
    console.error('dist/ not found: run `npm run build` first');
    process.exit(2);
  }
  const OPEN = ['/keystatic', '/api/', '/cdn-cgi/']; // served by the worker, not present as files
  const exists = (path) => {
    const clean = decodeURI(path.split('#')[0].split('?')[0]).replace(/\/+$/, '') || '/';
    if (OPEN.some((p) => clean === p.replace(/\/$/, '') || clean.startsWith(p))) return true;
    if (extname(clean)) return existsSync(join(dist, clean));
    return existsSync(join(dist, clean, 'index.html')) || existsSync(join(dist, clean + '.html'));
  };
  // a draft article must leave no trace in what visitors can get: no page, no title, no address in any public file
  const postDir = join(root, 'src/data/posts');
  if (existsSync(postDir)) {
    const publicFiles = walk(dist).filter((f) => !f.includes('/_worker.js/') && /\.(html|xml|txt|json|js|css)$/.test(f));
    for (const file of walk(postDir).filter((f) => f.endsWith('.mdoc'))) {
      const text = readFileSync(file, 'utf8');
      if (/^status:\s*ready\s*$/m.test(text)) continue;
      const slug = file.split('/').pop().replace(/\.mdoc$/, '');
      const title = /^title:\s*(.+)$/m.exec(text)?.[1]?.trim().replace(/^["']|["']$/g, '');
      for (const dir of ['blog', 'az/blog']) if (existsSync(join(dist, dir, slug + '.html'))) note(file, `draft has a page: dist/${dir}/${slug}.html`);
      for (const out of publicFiles) {
        const body = readFileSync(out, 'utf8');
        if (new RegExp(`/blog/${slug}(?![a-z0-9-])`).test(body) || (title && body.includes(title))) note(out, `mentions the draft "${slug}"`);
      }
    }
  }
  // search: every public page is in the sitemap and only those; robots.txt points to it and keeps the admin closed
  const pages = walk(dist).filter((f) => f.endsWith('.html') && !f.endsWith('/404.html')).map((f) => '/' + f.slice(dist.length + 1).replace(/\.html$/, '').replace(/^index$/, ''));
  const sitemapFile = join(dist, 'sitemap.xml');
  if (!existsSync(sitemapFile)) note(dist, 'sitemap.xml is missing');
  else {
    const locs = [...readFileSync(sitemapFile, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    for (const page of pages) if (!locs.includes(page)) note(sitemapFile, `does not list ${page}`);
    for (const loc of locs) if (!pages.includes(loc)) note(sitemapFile, `lists ${loc}, which is not a built page`);
    for (const loc of locs) if (/keystatic|^\/api/.test(loc)) note(sitemapFile, `lists ${loc}`);
  }
  if (!existsSync(join(dist, 'rss.xml'))) note(dist, 'rss.xml is missing');
  const robots = existsSync(join(dist, 'robots.txt')) ? readFileSync(join(dist, 'robots.txt'), 'utf8') : '';
  if (!/^Sitemap:\s*https:\/\/\S+\/sitemap\.xml/m.test(robots)) note(dist, 'robots.txt has no Sitemap line');
  if (!/OAI-SearchBot/.test(robots)) note(dist, 'robots.txt does not name OAI-SearchBot');
  if (!/Disallow:\s*\/keystatic/.test(robots)) note(dist, 'robots.txt does not close /keystatic');

  // languages: the blog has English (/blog) and Azerbaijani (/az/blog); a page says which one it is, and language pairs point at each other
  const pagePath = (file) => '/' + file.slice(dist.length + 1).replace(/\.html$/, '').replace(/^index$/, '');
  const htmlOf = new Map(walk(dist).filter((f) => f.endsWith('.html')).map((f) => [pagePath(f), readFileSync(f, 'utf8')]));
  const alternatesOf = (html) => [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], new URL(m[2]).pathname]);
  for (const file of walk(dist).filter((f) => f.endsWith('.html'))) {
    const html = readFileSync(file, 'utf8');
    const here = pagePath(file);
    const lang = /<html lang="([^"]+)"/.exec(html)?.[1];
    const expected = here === '/az' || here.startsWith('/az/') ? 'az' : 'en';
    if (lang !== expected) note(file, `<html lang="${lang}"> but the page is in "${expected}"`);
    const alternates = alternatesOf(html);
    if (alternates.length) {
      if (!alternates.some(([code, path]) => code === expected && path === here)) note(file, 'hreflang does not list the page itself');
      if (!alternates.some(([code]) => code === 'x-default')) note(file, 'hreflang has no x-default');
      for (const [code, path] of alternates) {
        const other = htmlOf.get(path);
        if (!other) note(file, `hreflang ${code} points at ${path}, which is not a built page`);
        else if (code !== 'x-default' && !alternatesOf(other).some(([, back]) => back === here)) note(file, `hreflang ${code} -> ${path}, but that page does not link back`);
      }
    }
    // one H1 per page
    const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
    if (h1 !== 1) note(file, `has ${h1} <h1> elements, it must have exactly one`);
    // the canonical address and og:url are what search engines and messengers keep: never a file name
    for (const match of html.matchAll(/<link rel="canonical" href="([^"]+)"|<meta property="og:url" content="([^"]+)"/g)) {
      const url = match[1] ?? match[2];
      if (/\.html($|\?)/.test(url) || (new URL(url).pathname !== '/' && url.endsWith('/'))) note(file, `canonical/og:url should be a clean address: ${url}`);
    }
    for (const match of html.matchAll(/\s(?:href|src|data-src|poster)="([^"]+)"/g)) {
      const value = match[1];
      if (!value.startsWith('/') || value.startsWith('//')) continue;
      if (!exists(value)) note(file, value);
    }
  }
} else {
  console.error('usage: node scripts/check-site.mjs assets|links');
  process.exit(2);
}

if (missing.length) {
  console.error(`${missing.length} broken reference(s):\n` + [...new Set(missing)].join('\n'));
  process.exit(1);
}
console.log(`check-site ${mode}: ok`);
