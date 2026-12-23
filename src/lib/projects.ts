import { isVisibleProject, nextProjectIn, type Category, type Project } from './project-model';

export * from './project-model';

const modules = import.meta.glob<Partial<Omit<Project, 'slug'>>>('../data/projects/*.json', {
  eager: true,
  import: 'default',
});

const everything: Project[] = Object.entries(modules)
  .map(([path, data]) => ({
    slug: path.split('/').pop()!.replace('.json', ''),
    title: '',
    category: 'Branding' as Category,
    order: 0,
    summary: '',
    description: '',
    cover: '',
    coverVideo: '',
    gallery: [],
    landing: { discriminant: false, value: null },
    ...data,
  }))
  .sort((a, b) => Number(a.order) - Number(b.order));

/** Drafts are in no build; `npm run dev` shows them (with a mark). */
export const projects: Project[] = everything.filter((project) => isVisibleProject(project, import.meta.env.DEV));

export const nextProject = (slug: string) => nextProjectIn(projects, slug);
