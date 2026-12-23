import type { APIRoute } from 'astro';
import { isoDate } from '../lib/post-rules';
import { getPosts } from '../lib/posts';
import { projects } from '../lib/projects';
import { buildSitemap } from '../lib/seo';

export const prerender = true;

/* Every public page, and nothing else: no admin, no API, no 404, no draft. */
export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts(); // never includes drafts, not even in development
  const published = projects.filter((project) => (project.status ?? 'ready') === 'ready');
  const entries = [
    { path: '/' },
    { path: '/works' },
    ...published.map((project) => ({ path: `/works/${project.slug}` })),
    ...(posts.length ? [{ path: '/blog', lastmod: isoDate((posts[0].data.updatedAt ?? posts[0].data.publishedAt)) }] : []),
    ...posts.map((post) => ({ path: `/blog/${post.slug}`, lastmod: isoDate(post.data.updatedAt ?? post.data.publishedAt) })),
    { path: '/contacts' },
  ];
  return new Response(buildSitemap(site!.toString(), entries), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
