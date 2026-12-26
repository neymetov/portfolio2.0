import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatDate, isoDate, langOf, nextPostIn, otherPosts, postsIn, readyProblems, sortPosts, tocItems, translationFor, visiblePosts, type PostData } from '../src/lib/post-rules';
import { blogBase, blogText, feedPath, postPath, topicLabel } from '../src/lib/i18n';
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

import { blogPostingJsonLd, buildRss, buildSitemap, hreflangFor, personJsonLd, xmlEscape } from '../src/lib/seo';

test('the sitemap lists absolute, clean addresses with optional dates', () => {
  const xml = buildSitemap('https://example.com/', [{ path: '/' }, { path: '/works/' }, { path: '/blog/a', lastmod: '2026-01-02' }]);
  assert.match(xml, /<loc>https:\/\/example\.com\/<\/loc>/);
  assert.match(xml, /<loc>https:\/\/example\.com\/works<\/loc>/);
  assert.match(xml, /<loc>https:\/\/example\.com\/blog\/a<\/loc><lastmod>2026-01-02<\/lastmod>/);
  assert.ok(!xml.includes('keystatic') && !xml.includes('/api'));
});

test('the feed escapes text and uses the article address as its id', () => {
  const xml = buildRss('https://example.com', { name: 'A & B', description: 'd' }, [{ slug: 'x', data: { title: 'Tom & "Jerry"', description: '<b>', publishedAt: new Date('2026-01-10'), topic: 'Craft' } }]);
  assert.match(xml, /<title>A &amp; B — Blog<\/title>/);
  assert.match(xml, /<title>Tom &amp; &quot;Jerry&quot;<\/title>/);
  assert.match(xml, /<guid isPermaLink="true">https:\/\/example\.com\/blog\/x<\/guid>/);
  assert.match(xml, /<description>&lt;b&gt;<\/description>/);
  assert.equal(xmlEscape(`<&>"'`), '&lt;&amp;&gt;&quot;&apos;');
});

test('structured data holds only what the page shows', () => {
  const person = personJsonLd('https://example.com', { name: 'N', image: '/me.webp', links: ['https://a.example', undefined, ''] });
  assert.deepEqual(person.sameAs, ['https://a.example']);
  assert.equal(person.image, 'https://example.com/me.webp');
  const post = blogPostingJsonLd('https://example.com', { slug: 's', data: data({ updatedAt: new Date('2026-02-01'), topic: 'Craft' }) }, { name: 'N' });
  assert.equal(post['@type'], 'BlogPosting');
  assert.equal(post.datePublished, '2026-01-10');
  assert.equal(post.dateModified, '2026-02-01');
  assert.equal(post.image, 'https://example.com/images/posts/a.webp');
  assert.equal(post.mainEntityOfPage['@id'], 'https://example.com/blog/s');
  assert.equal(blogPostingJsonLd('https://example.com', { slug: 's', data: data() }, { name: 'N' }).dateModified, undefined);
});

import { POST_COLOURS, contrast, mix, resolveTheme } from '../src/lib/theme';

test('body and secondary text keep a 4.5:1 contrast in every ready-made theme and in the article default', () => {
  for (const input of [{ discriminant: 'light' as const }, { discriminant: 'dark' as const }, { discriminant: 'custom' as const, value: POST_COLOURS }]) {
    const theme = resolveTheme(input);
    assert.ok(contrast(theme.text, theme.bg) >= 4.5, `${input.discriminant}: text on page`);
    // the secondary colour is the text colour at 62% over the page
    assert.ok(contrast(mix(theme.bg, theme.text, 0.62), theme.bg) >= 4.5, `${input.discriminant}: secondary text on page`);
    assert.ok(contrast(theme.frameInk, theme.frame) >= 4.5, `${input.discriminant}: title on the frame`);
  }
});

test('the red accent is not text colour: on the light page it does not reach 4.5:1', () => {
  // the reason links are black and underlined in articles
  assert.ok(contrast(POST_COLOURS.accent, POST_COLOURS.bg) < 4.5);
});

import { shareLinks } from '../src/lib/share-links';

test('other articles: the newest ones, never the current one, at most three', () => {
  const list = ['a', 'b', 'c', 'd', 'e'].map((slug) => ({ slug }));
  assert.deepEqual(otherPosts(list, 'a').map((p) => p.slug), ['b', 'c', 'd']);
  assert.deepEqual(otherPosts(list, 'c', 2).map((p) => p.slug), ['a', 'b']);
  assert.deepEqual(otherPosts([{ slug: 'only' }], 'only'), []);
});

test('share links carry the address and the title, safely encoded', () => {
  const links = shareLinks('https://example.com/blog/a b?x=1&y=2', 'Tom & "Jerry"');
  const byId = Object.fromEntries(links.map((l) => [l.id, l.href]));
  assert.deepEqual(links.map((l) => l.id), ['linkedin', 'x', 'telegram', 'whatsapp', 'facebook']);
  assert.ok(byId.linkedin.includes(encodeURIComponent('https://example.com/blog/a b?x=1&y=2')));
  assert.ok(byId.x.includes('text=Tom%20%26%20%22Jerry%22'));
  assert.ok(byId.whatsapp.startsWith('https://wa.me/?text=Tom%20%26%20%22Jerry%22%20https'));
  assert.ok(links.every((l) => l.href.startsWith('https://') && !/\s|"/.test(l.href)));
});

test('articles without a language are English; the lists never mix languages', () => {
  const list = [post('a'), post('b', { lang: 'az' }), post('c', { lang: 'en' })];
  assert.equal(langOf(list[0]), 'en');
  assert.deepEqual(postsIn(list, 'en').map((p) => p.slug), ['a', 'c']);
  assert.deepEqual(postsIn(list, 'az').map((p) => p.slug), ['b']);
});

test('a translation pair is found from both sides, and only across languages', () => {
  const list = [post('en-a'), post('az-a', { lang: 'az', translationOf: 'en-a' }), post('lonely'), post('az-b', { lang: 'az', translationOf: 'missing' }), post('same', { translationOf: 'en-a' })];
  assert.equal(translationFor(list[0], list)?.slug, 'az-a');
  assert.equal(translationFor(list[1], list)?.slug, 'en-a');
  assert.equal(translationFor(list[2], list), undefined);
  assert.equal(translationFor(list[3], list), undefined); // points at an article that is not published
  assert.equal(translationFor(list[4], list), undefined); // same language: not a translation
});

test('addresses, dates and labels follow the language', () => {
  assert.equal(blogBase('en'), '/blog');
  assert.equal(blogBase('az'), '/az/blog');
  assert.equal(postPath('az', 'x'), '/az/blog/x');
  assert.equal(feedPath('az'), '/az/rss.xml');
  assert.equal(formatDate(new Date('2026-12-24'), 'en'), '24 December 2026');
  assert.equal(formatDate(new Date('2026-12-24'), 'az'), '24 dekabr 2026');
  assert.equal(topicLabel('az', 'Craft'), 'Sənətkarlıq');
  assert.equal(topicLabel('en', 'Craft'), 'Craft');
  assert.ok(blogText('az').shareOn('X').includes('X'));
});

test('hreflang lists every version plus x-default (English), and nothing for a lone page', () => {
  assert.deepEqual(hreflangFor({ en: '/blog/a' }), []);
  assert.deepEqual(hreflangFor({ az: '/az/blog/a' }), []);
  assert.deepEqual(hreflangFor({ en: '/blog/a', az: '/az/blog/b' }), [
    { lang: 'en', path: '/blog/a' },
    { lang: 'az', path: '/az/blog/b' },
    { lang: 'x-default', path: '/blog/a' },
  ]);
});

test('the sitemap carries the language alternates of a page', () => {
  const xml = buildSitemap('https://example.com', [{ path: '/blog/a', alternates: hreflangFor({ en: '/blog/a', az: '/az/blog/b' }) }, { path: '/works' }]);
  assert.match(xml, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/);
  assert.match(xml, /<xhtml:link rel="alternate" hreflang="az" href="https:\/\/example\.com\/az\/blog\/b"\/>/);
  assert.match(xml, /hreflang="x-default" href="https:\/\/example\.com\/blog\/a"/);
  assert.ok(!buildSitemap('https://example.com', [{ path: '/' }]).includes('xhtml'));
});

test('the Azerbaijani feed and structured data point at /az/blog', () => {
  const item = { slug: 'x', data: { title: 'T', description: 'd', publishedAt: new Date('2026-01-10'), topic: 'Craft' as const, lang: 'az' as const } };
  const xml = buildRss('https://example.com', { name: 'N', blogName: 'Bloq', description: 'd' }, [item], 'az');
  assert.match(xml, /<title>N — Bloq<\/title>/);
  assert.match(xml, /<link>https:\/\/example\.com\/az\/blog\/x<\/link>/);
  assert.match(xml, /<language>az<\/language>/);
  assert.match(xml, /href="https:\/\/example\.com\/az\/rss\.xml"/);
  const ld = blogPostingJsonLd('https://example.com', { slug: 'x', data: data({ lang: 'az' }) }, { name: 'N' });
  assert.equal(ld.inLanguage, 'az');
  assert.equal(ld.mainEntityOfPage['@id'], 'https://example.com/az/blog/x');
});
