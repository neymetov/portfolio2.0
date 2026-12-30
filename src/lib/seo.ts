import type { PostData } from './post-rules';
import { feedPath, blogBase, postPath, type Lang } from './i18n';
import { isoDate, langOf } from './post-rules';

/** Characters that must not appear raw inside XML text. */
export const xmlEscape = (text: string) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);

export interface SitemapAlternate { lang: string; path: string }
export interface SitemapEntry { path: string; lastmod?: string; /** Other language versions of this page (include the page itself), and `x-default`. */ alternates?: SitemapAlternate[] }

const clean = (base: string, path: string) => base + (path === '/' ? '/' : path.replace(/\/$/, ''));

/** sitemap.xml for the given paths. Everything is made absolute with `origin`; there is no trailing slash except the home page. */
export const buildSitemap = (origin: string, entries: readonly SitemapEntry[]) => {
  const base = origin.replace(/\/$/, '');
  const urls = entries.map(({ path, lastmod, alternates }) => {
    const links = (alternates ?? []).map((alt) => `<xhtml:link rel="alternate" hreflang="${alt.lang}" href="${xmlEscape(clean(base, alt.path))}"/>`).join('');
    return `  <url><loc>${xmlEscape(clean(base, path))}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}${links}</url>`;
  });
  const xhtml = entries.some((entry) => entry.alternates?.length) ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${xhtml}>\n${urls.join('\n')}\n</urlset>\n`;
};

/** The language versions of one page, for `hreflang`: each version, plus `x-default` pointing at the English one. */
export const hreflangFor = (versions: Partial<Record<Lang, string>>): SitemapAlternate[] => {
  const langs = (Object.keys(versions) as Lang[]).filter((lang) => versions[lang]);
  if (langs.length < 2) return [];
  const list: SitemapAlternate[] = langs.map((lang) => ({ lang, path: versions[lang]! }));
  list.push({ lang: 'x-default', path: versions.en ?? versions[langs[0]]! });
  return list;
};

export interface FeedItem { slug: string; data: Pick<PostData, 'title' | 'description' | 'publishedAt' | 'updatedAt' | 'topic' | 'lang'> }

/** rss.xml (English) or az/rss.xml: title, link, date and description of each article. */
export const buildRss = (origin: string, site: { name: string; description: string; blogName?: string }, items: readonly FeedItem[], lang: Lang = 'en') => {
  const base = origin.replace(/\/$/, '');
  const newest = items[0]?.data;
  const entries = items.map(({ slug, data }) => `    <item>
      <title>${xmlEscape(data.title)}</title>
      <link>${base}${postPath(lang, slug)}</link>
      <guid isPermaLink="true">${base}${postPath(lang, slug)}</guid>
      <pubDate>${data.publishedAt.toUTCString()}</pubDate>
      <category>${xmlEscape(data.topic ?? '')}</category>
      <description>${xmlEscape(data.description)}</description>
    </item>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(site.name)} — ${xmlEscape(site.blogName ?? 'Blog')}</title>
    <link>${base}${blogBase(lang)}</link>
    <description>${xmlEscape(site.description)}</description>
    <language>${lang}</language>
    <atom:link href="${base}${feedPath(lang)}" rel="self" type="application/rss+xml" />${newest ? `\n    <lastBuildDate>${(newest.updatedAt ?? newest.publishedAt).toUTCString()}</lastBuildDate>` : ''}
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
    ...(data.updatedAt && isoDate(data.updatedAt) !== isoDate(data.publishedAt) ? { dateModified: isoDate(data.updatedAt) } : {}),
    ...(data.cover ? { image: new URL(data.cover, origin).toString() } : {}),
    articleSection: data.topic,
    author: { '@type': 'Person', name: author.name, url: `${base}/` },
    inLanguage: langOf(post),
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${base}${postPath(langOf(post), post.slug)}` },
  };
};
