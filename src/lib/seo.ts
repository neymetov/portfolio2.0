import type { PostData } from './post-rules';
import { isoDate } from './post-rules';

/** Characters that must not appear raw inside XML text. */
export const xmlEscape = (text: string) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);

export interface SitemapEntry { path: string; lastmod?: string }

/** sitemap.xml for the given paths. Everything is made absolute with `origin`; there is no trailing slash except the home page. */
export const buildSitemap = (origin: string, entries: readonly SitemapEntry[]) => {
  const base = origin.replace(/\/$/, '');
  const urls = entries.map(({ path, lastmod }) => `  <url><loc>${xmlEscape(base + (path === '/' ? '/' : path.replace(/\/$/, '')))}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
};

export interface FeedItem { slug: string; data: Pick<PostData, 'title' | 'description' | 'publishedAt' | 'updatedAt' | 'topic'> }

/** rss.xml: title, link, date and description of each article. */
export const buildRss = (origin: string, site: { name: string; description: string }, items: readonly FeedItem[]) => {
  const base = origin.replace(/\/$/, '');
  const newest = items[0]?.data;
  const entries = items.map(({ slug, data }) => `    <item>
      <title>${xmlEscape(data.title)}</title>
      <link>${base}/blog/${slug}</link>
      <guid isPermaLink="true">${base}/blog/${slug}</guid>
      <pubDate>${data.publishedAt.toUTCString()}</pubDate>
      <category>${xmlEscape(data.topic ?? '')}</category>
      <description>${xmlEscape(data.description)}</description>
    </item>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(site.name)} — Blog</title>
    <link>${base}/blog</link>
    <description>${xmlEscape(site.description)}</description>
    <language>en</language>
    <atom:link href="${base}/rss.xml" rel="self" type="application/rss+xml" />${newest ? `\n    <lastBuildDate>${(newest.updatedAt ?? newest.publishedAt).toUTCString()}</lastBuildDate>` : ''}
${entries.join('\n')}
  </channel>
</rss>
`;
};

/** Only what a visitor can see on the page: the name, the photo and the links shown in the contacts. */
export const personJsonLd = (origin: string, person: { name: string; image: string; links: (string | undefined)[] }) => ({
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: person.name,
  url: origin.replace(/\/$/, '') + '/',
  image: new URL(person.image, origin).toString(),
  sameAs: person.links.filter((link): link is string => !!link),
});

export const blogPostingJsonLd = (origin: string, post: { slug: string; data: PostData }, author: { name: string }) => {
  const base = origin.replace(/\/$/, '');
  const { data } = post;
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: data.title,
    description: data.description,
    datePublished: isoDate(data.publishedAt),
    ...(data.updatedAt ? { dateModified: isoDate(data.updatedAt) } : {}),
    ...(data.cover ? { image: new URL(data.shareImage || data.cover, origin).toString() } : {}),
    articleSection: data.topic,
    author: { '@type': 'Person', name: author.name, url: `${base}/` },
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${base}/blog/${post.slug}` },
  };
};
