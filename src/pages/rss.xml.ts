import type { APIRoute } from 'astro';
import { postsIn } from '../lib/post-rules';
import { getPosts } from '../lib/posts';
import { buildRss } from '../lib/seo';
import site from '../lib/site';

export const prerender = true;

export const GET: APIRoute = async ({ site: origin }) => {
  const posts = postsIn(await getPosts(), 'en'); // published English articles only
  const xml = buildRss(origin!.toString(), { name: site.name, description: `Articles by ${site.name} on design systems, design teams and the craft of brand design.` }, posts, 'en');
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
