// After `astro build`: delete from dist/ the pictures that only a draft article uses.
// public/ is copied to dist/ whole, so a draft's cover and share image would otherwise be downloadable by anyone who guesses the address.
// A file stays if anything else (a published article, a project, the site texts, the source code) points at it too.
import { existsSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const dist = join(root, 'dist');
const walk = (dir) => (existsSync(dir) ? readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)])) : []);
const FILE = /\/(?:images|cv)\/[^\s"'<>)\]]+\.[a-z0-9]+/gi;
const refs = (text) => new Set((text.match(FILE) ?? []).map((value) => decodeURI(value)));

const drafts = new Set();
const everythingElse = new Set();
for (const file of walk(join(root, 'src'))) {
  if (!/\.(mdoc|json|ts|astro|css|mjs)$/.test(file)) continue;
  const text = readFileSync(file, 'utf8');
  const isDraftPost = file.includes('/src/data/posts/') && file.endsWith('.mdoc') && !/^status:\s*ready\s*$/m.test(text);
  for (const ref of refs(text)) (isDraftPost ? drafts : everythingElse).add(ref);
}

let removed = 0;
for (const ref of drafts) {
  if (everythingElse.has(ref)) continue;
  const out = join(dist, ref);
  if (existsSync(out)) {
    rmSync(out);
    removed += 1;
  }
}
console.log(`prune-drafts: removed ${removed} file(s) used only by drafts`);
