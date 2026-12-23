import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatDate, isoDate, nextPostIn, readyProblems, sortPosts, tocItems, visiblePosts, type PostData } from '../src/lib/post-rules';
import { parseImageSize } from '../src/lib/image-size';

const data = (over: Partial<PostData> = {}): PostData => ({
  title: 'A title', status: 'ready', description: 'Short.', publishedAt: new Date('2026-01-10'), cover: '/images/posts/a.webp', coverAlt: 'A cover', ...over,
});
const post = (slug: string, over: Partial<PostData> = {}) => ({ slug, data: data({ title: slug, ...over }) });

test('drafts never reach a build, they only show while developing', () => {
  const list = [post('draft', { status: 'draft' }), post('ready')];
  assert.deepEqual(visiblePosts(list).map((p) => p.slug), ['ready']);
  assert.deepEqual(visiblePosts(list, { includeDrafts: true }).map((p) => p.slug), ['draft', 'ready']);
});

test('a Ready article that is not complete is not published', () => {
  const list = [post('no-cover', { cover: null }), post('no-alt', { coverAlt: '  ' }), post('no-description', { description: '' }), post('ok')];
  assert.deepEqual(visiblePosts(list).map((p) => p.slug), ['ok']);
  assert.deepEqual(readyProblems(data({ cover: null })), ['no cover']);
  assert.deepEqual(readyProblems(data({ coverAlt: null })), ['no cover alt text']);
  assert.match(readyProblems(data({ description: 'x'.repeat(161) }))[0], /161 characters/);
  assert.deepEqual(readyProblems(data()), []);
});

test('a draft is never published, even when it looks complete', () => {
  assert.deepEqual(visiblePosts([post('d', { status: 'draft' })]), []);
});

test('articles are sorted newest first, and the same day by title', () => {
  const list = [post('b', { publishedAt: new Date('2026-02-01') }), post('a', { publishedAt: new Date('2026-02-01') }), post('old', { publishedAt: new Date('2025-12-31') }), post('new', { publishedAt: new Date('2026-03-01') })];
  assert.deepEqual(sortPosts(list).map((p) => p.slug), ['new', 'a', 'b', 'old']);
  assert.deepEqual(list.map((p) => p.slug), ['b', 'a', 'old', 'new']); // the input is not changed
});

test('the next article wraps and is explicit about unknown slugs', () => {
  const list = [{ slug: 'a' }, { slug: 'b' }];
  assert.equal(nextPostIn(list, 'a')?.slug, 'b');
  assert.equal(nextPostIn(list, 'b')?.slug, 'a');
  assert.equal(nextPostIn(list, 'zzz'), undefined);
  assert.equal(nextPostIn([{ slug: 'only' }], 'only'), undefined);
});

test('dates are spelled out in UTC', () => {
  assert.equal(formatDate(new Date('2026-12-23')), '23 December 2026');
  assert.equal(isoDate(new Date('2026-12-23T00:00:00Z')), '2026-12-23');
});

test('the contents list needs four second-level headings', () => {
  const h = (depth: number, n: number) => ({ depth, slug: `s${n}`, text: `S${n}` });
  assert.equal(tocItems([h(2, 1), h(2, 2), h(2, 3), h(3, 4)]).length, 0);
  assert.equal(tocItems([h(2, 1), h(2, 2), h(3, 3), h(2, 4), h(2, 5)]).length, 4);
});

test('picture sizes are read from the file header', () => {
  const png = new Uint8Array(40); png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0); png.set([0, 0, 6, 64], 16); png.set([0, 0, 3, 132], 20);
  assert.deepEqual(parseImageSize(png), { width: 1600, height: 900 });
  const gif = new Uint8Array(40); gif.set([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x40, 0x06, 0x84, 0x03], 0);
  assert.deepEqual(parseImageSize(gif), { width: 1600, height: 900 });
  assert.equal(parseImageSize(new Uint8Array(40)), null);
});
