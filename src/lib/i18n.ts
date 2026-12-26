/** The blog is the only part of the site that has two languages. Everything else stays in English. */
export const LANGS = ['en', 'az'] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = 'en';

export const isLang = (value: unknown): value is Lang => value === 'en' || value === 'az';

export const LANG_LABEL: Record<Lang, string> = { en: 'EN', az: 'AZ' };
export const LANG_NAME: Record<Lang, string> = { en: 'English', az: 'Azərbaycanca' };
export const OG_LOCALE: Record<Lang, string> = { en: 'en_US', az: 'az_AZ' };
const DATE_LOCALE: Record<Lang, string> = { en: 'en-GB', az: 'az-Latn-AZ' };

export const blogBase = (lang: Lang) => (lang === 'az' ? '/az/blog' : '/blog');
export const postPath = (lang: Lang, slug: string) => `${blogBase(lang)}/${slug}`;
export const feedPath = (lang: Lang) => (lang === 'az' ? '/az/rss.xml' : '/rss.xml');

/** "23 December 2026" / "23 dekabr 2026": spelled out, so it reads the same everywhere. */
export const formatDate = (date: Date, lang: Lang = DEFAULT_LANG) =>
  date.toLocaleDateString(DATE_LOCALE[lang], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Small labels around an article. Keystatic stores topics in English; the page shows them in the page language. */
export interface BlogText {
  blog: string;
  blogTitle: string;
  blogDescription: string;
  draft: string;
  updated: string;
  by: string;
  contents: string;
  share: string;
  shareGroup: string;
  shareOn: (network: string) => string;
  copyLink: string;
  linkCopied: string;
  caseBehind: string;
  moreArticles: string;
  contactTitle: string;
  contactButton: string;
  telegramChannel: string;
  language: string;
  topics: Record<string, string>;
}

const TEXT: Record<Lang, BlogText> = {
  en: {
    blog: 'Blog',
    blogTitle: 'Blog — Elshan Neymatov',
    blogDescription: 'Notes on design systems, design teams and the craft of brand design, by Elshan Neymatov.',
    draft: 'Draft',
    updated: 'Updated',
    by: 'by',
    contents: 'Contents',
    share: 'Share',
    shareGroup: 'Share this article',
    shareOn: (network) => `Share on ${network}`,
    copyLink: 'Copy link',
    linkCopied: 'Link copied',
    caseBehind: 'The case behind this',
    moreArticles: 'More articles',
    contactTitle: '',
    contactButton: 'Text me →',
    telegramChannel: 'Telegram channel',
    language: 'Language',
    topics: {},
  },
  az: {
    blog: 'Bloq',
    blogTitle: 'Bloq — Elshan Neymatov',
    blogDescription: 'Dizayn sistemləri, dizayn komandaları və brend dizaynı sənəti haqqında qeydlər. Müəllif: Elshan Neymatov.',
    draft: 'Qaralama',
    updated: 'Yenilənib',
    by: 'müəllif:',
    contents: 'Mündəricat',
    share: 'Paylaş',
    shareGroup: 'Bu məqaləni paylaş',
    shareOn: (network) => `${network} üzərindən paylaş`,
    copyLink: 'Linki kopyala',
    linkCopied: 'Link kopyalandı',
    caseBehind: 'Bunun arxasındakı layihə',
    moreArticles: 'Digər məqalələr',
    contactTitle: 'Gəlin birlikdə quraq.',
    contactButton: 'Mənə yazın →',
    telegramChannel: 'Telegram kanalı',
    language: 'Dil',
    topics: { 'Design systems': 'Dizayn sistemləri', Teams: 'Komandalar', Process: 'Proses', Craft: 'Sənətkarlıq' },
  },
};

export const blogText = (lang: Lang): BlogText => TEXT[lang];
export const topicLabel = (lang: Lang, topic?: string | null) => (topic ? TEXT[lang].topics[topic] ?? topic : '');
