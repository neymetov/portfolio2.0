import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from './i18n';
import { langOf, postsIn, readyProblems, sortPosts, visiblePosts, type PostData } from './post-rules';

export interface Post {
  slug: string;
  data: PostData;
  entry: CollectionEntry<'posts'>;
  /** Only ever true while developing: drafts are not in the build. */
  draft: boolean;
}

let warned = false;

/** The articles a visitor can see, newest first, in every language (use `postsIn` to pick one). Drafts are left out of every build; `npm run dev` shows them. */
export const getPosts = async ({ includeDrafts = false } = {}): Promise<Post[]> => {
  const entries = await getCollection('posts');
  const posts = entries.map((entry) => ({ slug: entry.id, data: entry.data as PostData, entry, draft: entry.data.status === 'draft' }));
  if (!warned) {
    warned = true;
    for (const post of posts) {
      const problems = post.data.status === 'ready' ? readyProblems(post.data) : [];
      if (problems.length) console.warn(`[blog] "${post.slug}" is Ready but not published: ${problems.join(', ')}`);
      const target = post.data.translationOf;
      if (target) {
        const mate = posts.find((item) => item.slug === target);
        if (!mate) console.warn(`[blog] "${post.slug}" says it translates "${target}", which does not exist`);
        else if (langOf(mate) === langOf(post)) console.warn(`[blog] "${post.slug}" and "${target}" are in the same language, so they are not a pair`);
      }
    }
  }
  return sortPosts(visiblePosts(posts, { includeDrafts }));
};

/** The same, as the site pages want it: drafts show up only in `npm run dev`. */
export const getSitePosts = () => getPosts({ includeDrafts: import.meta.env.DEV });

/** The pages of one language's blog: its list and every article. With no published article in that language there is nothing to build. */
export const blogStaticPaths = async (lang: Lang) => {
  const posts = postsIn(await getSitePosts(), lang);
  if (!posts.length) return [];
  return [
    { params: { slug: undefined }, props: { slug: undefined as string | undefined } },
    ...posts.map((post) => ({ params: { slug: post.slug }, props: { slug: post.slug as string | undefined } })),
  ];
};
