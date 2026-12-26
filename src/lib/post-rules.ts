import { DEFAULT_LANG, formatDate as formatDateIn, type Lang } from './i18n';
import type { ThemeInput } from './theme';

export const TOPICS = ['Design systems', 'Teams', 'Process', 'Craft'] as const;
export type Topic = (typeof TOPICS)[number];
export type PostStatus = 'draft' | 'ready';

/** What an article stores in its front matter (see the `posts` collection in keystatic.config.ts). */
export interface PostData {
  title: string;
  status: PostStatus;
  description: string;
  publishedAt: Date;
  updatedAt?: Date | null;
  topic?: Topic;
  cover?: string | null;
  coverAlt?: string | null;
  shareImage?: string | null;
  theme?: ThemeInput | null;
  relatedProject?: string | null;
  /** The language the article is written in. Older articles have none: English. */
  lang?: Lang;
  /** For a translation: the slug of the article it translates. */
  translationOf?: string | null;
}

export const DESCRIPTION_MAX = 160;

/** Why a "Ready" article cannot be published yet. An empty list means it can. */
export const readyProblems = (data: Pick<PostData, 'title' | 'description' | 'cover' | 'coverAlt'>): string[] => {
  const problems: string[] = [];
  if (!data.title?.trim()) problems.push('no title');
  if (!data.description?.trim()) problems.push('no description');
  else if (data.description.length > DESCRIPTION_MAX) problems.push(`description is ${data.description.length} characters, the limit is ${DESCRIPTION_MAX}`);
  if (!data.cover) problems.push('no cover');
  if (!data.coverAlt?.trim()) problems.push('no cover alt text');
  return problems;
};

/** The articles a visitor can see: Ready and complete. While developing, drafts are shown too (with a mark). */
export const visiblePosts = <T extends { data: PostData }>(posts: readonly T[], { includeDrafts = false } = {}): T[] =>
  posts.filter((post) => (post.data.status === 'ready' && readyProblems(post.data).length === 0) || (includeDrafts && post.data.status === 'draft'));

/** Newest first; the same day falls back to the title so the order never flickers between builds. */
export const sortPosts = <T extends { data: Pick<PostData, 'publishedAt' | 'title'> }>(posts: readonly T[]): T[] =>
  [...posts].sort((a, b) => b.data.publishedAt.getTime() - a.data.publishedAt.getTime() || a.data.title.localeCompare(b.data.title));

/** The article after `slug` in a newest-first list, wrapping to the newest; none when it is the only one. */
export const nextPostIn = <T extends { slug: string }>(list: readonly T[], slug: string): T | undefined => {
  const index = list.findIndex((post) => post.slug === slug);
  if (index === -1 || list.length < 2) return undefined;
  return list[(index + 1) % list.length];
};

/** "23 December 2026" (English) or "23 dekabr 2026" (Azerbaijani): spelled out, so it reads the same everywhere. */
export const formatDate = (date: Date, lang: Lang = DEFAULT_LANG) => formatDateIn(date, lang);
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** The contents list is only worth showing from four second-level headings up. */
export const tocItems = (headings: readonly { depth: number; slug: string; text: string }[]) => {
  const h2 = headings.filter((heading) => heading.depth === 2);
  return h2.length >= 4 ? h2 : [];
};

/** Up to `limit` other articles to offer at the end of an article: the newest ones, never the current one. */
export const otherPosts = <T extends { slug: string }>(list: readonly T[], slug: string, limit = 3): T[] => list.filter((post) => post.slug !== slug).slice(0, limit);

/** The language an article is written in; articles saved before languages existed are English. */
export const langOf = (post: { data: { lang?: Lang } }): Lang => post.data.lang ?? DEFAULT_LANG;

/** The articles written in one language. */
export const postsIn = <T extends { data: { lang?: Lang } }>(list: readonly T[], lang: Lang): T[] => list.filter((post) => langOf(post) === lang);

/** The same article in the other language, when it exists in `list`: either this one names it, or it names this one. */
export const translationFor = <T extends { slug: string; data: { lang?: Lang; translationOf?: string | null } }>(post: T, list: readonly T[]): T | undefined => {
  const mate = post.data.translationOf
    ? list.find((item) => item.slug === post.data.translationOf)
    : list.find((item) => item.data.translationOf === post.slug);
  return mate && langOf(mate) !== langOf(post) ? mate : undefined;
};
