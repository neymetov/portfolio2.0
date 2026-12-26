import type { APIRoute } from 'astro';
import { blogBase, postPath } from '../lib/i18n';
import { isoDate, langOf, postsIn, translationFor } from '../lib/post-rules';
import { getPosts } from '../lib/posts';
import { projects } from '../lib/projects';
import { buildSitemap, hreflangFor, type SitemapEntry } from '../lib/seo';

export const prerender = true;

/* Every public page, and nothing else: no admin, no API, no 404, no draft. */
export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts(); // never includes drafts, not even in development
  const published = projects.filter((project) => (project.status ?? 'ready') === 'ready');
  const modified = (post: (typeof posts)[number]) => isoDate(post.data.updatedAt ?? post.data.publishedAt);
  const en = postsIn(posts, 'en');
  const az = postsIn(posts, 'az');
  const lists: SitemapEntry[] = [];
  const listVersions = { ...(en.length ? { en: blogBase('en') } : {}), ...(az.length ? { az: blogBase('az') } : {}) };
  for (const [lang, list] of [['en', en], ['az', az]] as const) {
    if (list.length) lists.push({ path: blogBase(lang), lastmod: modified(list[0]), alternates: hreflangFor(listVersions) });
  }
  const articles: SitemapEntry[] = posts.map((post) => {
    const lang = langOf(post);
    const mate = translationFor(post, posts);
    return {
      path: postPath(lang, post.slug),
      lastmod: modified(post),
      alternates: mate ? hreflangFor({ [lang]: postPath(lang, post.slug), [langOf(mate)]: postPath(langOf(mate), mate.slug) }) : [],
    };
  });
  const entries: SitemapEntry[] = [
    { path: '/' },
    { path: '/works' },
    ...published.map((project) => ({ path: `/works/${project.slug}` })),
    ...lists,
    ...articles,
    { path: '/contacts' },
  ];
  return new Response(buildSitemap(site!.toString(), entries), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
