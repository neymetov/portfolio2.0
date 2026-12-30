import type { ThemeInput } from './theme';

import { CATEGORIES, type Category } from './categories';

export const categories = CATEGORIES;
export type { Category };

export interface GalleryItem {
  image: string;
  video: string;
  alt: string;
  wide: boolean;
}

export type Block =
  | { discriminant: 'hero'; value: { video: string; poster: string; title: string; showSub?: boolean; sub: string } }
  | { discriminant: 'intro'; value: { text: string; meta: { label: string; value: string }[] } }
  | { discriminant: 'zoom'; value: { image: string; alt: string } }
  | { discriminant: 'pinned'; value: { title: string; video?: string; poster?: string; steps: { image?: string; alt?: string; heading: string; text: string }[] } }
  | { discriminant: 'fan'; value: { title: string; images: string[]; alts?: string } }
  | { discriminant: 'wide'; value: { image?: string; video?: string; alt: string; caption: string } }
  | { discriminant: 'text'; value: { text: string } }
  | { discriminant: 'section'; value: { heading: string; text: string; image?: string; alt?: string; caption?: string; linkLabel?: string; linkHref?: string } }
  | { discriminant: 'stats'; value: { title?: string; items: { value: string; label: string }[] } }
  | { discriminant: 'reels'; value: { title: string; videos: { video: string; poster: string }[] } }
  | { discriminant: 'gallery'; value: { images: { image: string; alt: string }[] } };

export type ProjectStatus = 'draft' | 'ready';

export interface Project {
  slug: string;
  /** Missing means ready: the projects written before the status existed stay published. */
  status?: ProjectStatus;
  title: string;
  category: Category;
  order: number;
  summary: string;
  description: string;
  cover: string;
  shareImage?: string;
  coverVideo: string;
  gallery: GalleryItem[];
  landing: { discriminant: boolean; value: { theme: ThemeInput; blocks: Block[] } | null };
}

/** The project shown after `slug` in the list (wrapping around). `undefined` when the slug is unknown or there is
 *  no other project to go to, so a page never links to itself or to an arbitrary first project. */
export const nextProjectIn = <T extends { slug: string }>(list: readonly T[], slug: string): T | undefined => {
  const index = list.findIndex((project) => project.slug === slug);
  if (index === -1 || list.length < 2) return undefined;
  return list[(index + 1) % list.length];
};

/** Which projects a visitor sees: the ready ones (and the drafts too while developing). */
export const isVisibleProject = (project: Pick<Project, 'status'>, includeDrafts = false) => (project.status ?? 'ready') === 'ready' || includeDrafts;

/** The categories that have at least one visible project, in the order of the master list: no empty filters on Works. */
export const usedCategories = (list: readonly Pick<Project, 'category'>[]): Category[] => categories.filter((category) => list.some((project) => project.category === category));
