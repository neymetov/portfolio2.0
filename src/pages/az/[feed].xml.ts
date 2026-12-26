import type { APIRoute } from 'astro';
import { blogText } from '../../lib/i18n';
import { postsIn } from '../../lib/post-rules';
import { getPosts } from '../../lib/posts';
import { buildRss } from '../../lib/seo';
import site from '../../lib/site';

export const prerender = true;

/* /az/rss.xml exists only once there is a published Azerbaijani article. */
export async function getStaticPaths() {
  return postsIn(await getPosts(), 'az').length ? [{ params: { feed: 'rss' } }] : [];
}

export const GET: APIRoute = async ({ site: origin }) => {
  const posts = postsIn(await getPosts(), 'az');
  const text = blogText('az');
  const xml = buildRss(origin!.toString(), { name: site.name, blogName: text.blog, description: text.blogDescription }, posts, 'az');
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
