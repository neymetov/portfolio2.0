/** The one list of project categories: the admin menu, the filter on Works and the rows on About all come from here. */
export const CATEGORIES = ['Branding', 'Print', 'Illustration', 'Design systems'] as const;
export type Category = (typeof CATEGORIES)[number];
