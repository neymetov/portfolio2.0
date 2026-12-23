import { getCollection, type CollectionEntry } from 'astro:content';
import { readyProblems, sortPosts, visiblePosts, type PostData } from './post-rules';

export interface Post {
  slug: string;
  data: PostData;
  entry: CollectionEntry<'posts'>;
  /** Only ever true while developing: drafts are not in the build. */
  draft: boolean;
}

let warned = false;

/** The articles a visitor can see, newest first. Drafts are left out of every build; `npm run dev` shows them. */
export const getPosts = async ({ includeDrafts = false } = {}): Promise<Post[]> => {
  const entries = await getCollection('posts');
  const posts = entries.map((entry) => ({ slug: entry.id, data: entry.data as PostData, entry, draft: entry.data.status === 'draft' }));
  if (!warned) {
    warned = true;
    for (const post of posts) {
      const problems = post.data.status === 'ready' ? readyProblems(post.data) : [];
      if (problems.length) console.warn(`[blog] "${post.slug}" is Ready but not published: ${problems.join(', ')}`);
    }
  }
  return sortPosts(visiblePosts(posts, { includeDrafts }));
};

/** The same, as the site pages want it: drafts show up only in `npm run dev`. */
export const getSitePosts = () => getPosts({ includeDrafts: import.meta.env.DEV });
