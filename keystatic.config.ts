import { collection, config, fields, singleton } from '@keystatic/core';
import { block } from '@keystatic/core/content-components';
import { colour } from './src/keystatic/colour';
import { CATEGORIES } from './src/lib/categories';
import { CASE_COLOURS, POST_COLOURS } from './src/lib/theme';

const cloudProject = import.meta.env.PUBLIC_KEYSTATIC_CLOUD_PROJECT;

const categories = CATEGORIES.map((value) => ({ label: value, value }));

const image = (label: string, directory = 'public/images/projects', publicPath = '/images/projects/') =>
  fields.image({ label, directory, publicPath });

const siteImage = (label: string) => image(label, 'public/images/site', '/images/site/');

const video = (label: string) => fields.file({ label, directory: 'public/images/projects', publicPath: '/images/projects/' });

const chat = (label: string) =>
  fields.object(
    {
      outgoing: fields.text({ label: 'Visitor message', multiline: true }),
      outgoingTime: fields.text({ label: 'Visitor message time' }),
      incoming: fields.text({ label: 'Your reply', multiline: true }),
      incomingTime: fields.text({ label: 'Your reply time' }),
    },
    { label },
  );

const required = { validation: { isRequired: true } } as const;

/* The page colours of a case or an article: a ready-made look, or four colours picked by hand. */
type Colours = typeof CASE_COLOURS;
const themeField = ({ kind, custom }: { kind: 'light' | 'dark' | 'custom'; custom: Colours }) =>
  fields.conditional(
    fields.select({
      label: 'Page colours',
      description: 'Pick a ready-made look or choose four colours by hand. Everything else is derived from them.',
      defaultValue: kind,
      options: [
        { label: 'Light', value: 'light' },
        { label: 'Dark', value: 'dark' },
        { label: 'Custom colours', value: 'custom' },
      ],
    }),
    {
      light: fields.empty(),
      dark: fields.empty(),
      custom: fields.object(
        {
          frame: colour({ label: 'Frame and top bar', defaultValue: custom.frame, description: 'The border around the page and the title bar.' }),
          bg: colour({ label: 'Page background', defaultValue: custom.bg }),
          text: colour({ label: 'Text', defaultValue: custom.text }),
          accent: colour({ label: 'Accent', defaultValue: custom.accent, description: 'Links, numbers and the next-project arrow.' }),
        },
        { label: 'Custom colours' },
      ),
    },
  );

/* two to five numbers with captions: the same field in an article and in a case page */
const statsItems = () =>
  fields.array(
    fields.object({
      value: fields.text({ label: 'Number', validation: { isRequired: true } }),
      label: fields.text({ label: 'Caption', validation: { isRequired: true } }),
    }),
    { label: 'Numbers', itemLabel: (props) => `${props.fields.value.value} ${props.fields.label.value}`.trim() || 'Number', validation: { length: { min: 2, max: 5 } } },
  );

const postImages = { directory: 'public/images/posts', publicPath: '/images/posts/' } as const;

export default config({
  storage: cloudProject ? { kind: 'cloud' } : { kind: 'local' },
  ...(cloudProject ? { cloud: { project: cloudProject } } : {}),
  ui: {
    brand: { name: 'Elshan Neymatov' },
    navigation: {
      Content: ['site', 'projects', 'posts'],
    },
  },
  singletons: {
    site: singleton({
      label: 'Site content',
      path: 'src/data/site',
      format: { data: 'json' },
      schema: {
        name: fields.text({ label: 'Name' }),
        heroLead: fields.text({ label: 'Hero statement', multiline: true }),
        heroAccent: fields.text({ label: 'Hero accent (pink)' }),
        careerStart: fields.date({
          label: 'Career start',
          description: 'The "years of experience" number is counted from this date and grows by itself every year.',
          defaultValue: '2013-09-01',
          validation: { isRequired: true },
        }),
        cv: fields.file({
          label: 'CV file (PDF)',
          description: 'The "Download CV" button stays a "coming soon" hint until a file is uploaded.',
          directory: 'public/cv',
          publicPath: '/cv/',
        }),
        stories: fields.array(
          fields.object({
            title: fields.text({ label: 'Title' }),
            text: fields.text({ label: 'Text', multiline: true }),
            art: fields.select({
              label: 'Illustration (desktop)',
              defaultValue: 'knight',
              options: [
                { label: 'Compass', value: 'compass' },
                { label: 'Knight', value: 'knight' },
                { label: 'Bridge', value: 'bridge' },
                { label: 'Folder', value: 'folder' },
              ],
            }),
          }),
          { label: 'Competencies (About)', itemLabel: (props) => props.fields.title.value || 'Item' },
        ),
        experience: fields.array(
          fields.object({
            year: fields.text({ label: 'Year' }),
            company: fields.text({ label: 'Company' }),
            role: fields.text({ label: 'Role' }),
            text: fields.text({ label: 'Period', description: 'e.g. Jul 2020 – Nov 2023 · 3 yrs 5 mos', multiline: true }),
            photo: siteImage('Logo'),
            color: fields.text({ label: 'Brand color (hex)', description: 'Colour of the timeline while this job is active, e.g. #0704d7' }),
          }),
          { label: 'Experience', itemLabel: (props) => props.fields.company.value || 'Company' },
        ),
        featuredProjects: fields.array(
          fields.relationship({ label: 'Project', collection: 'projects', validation: { isRequired: true } }),
          {
            label: 'Some big projects (up to 3, shown in this order)',
            description: 'Pick the projects for the "some big projects" block on About. Drag to change the order.',
            itemLabel: (props) => props.value || 'Choose a project',
            validation: { length: { max: 3 } },
          },
        ),
        meetupText: fields.text({ label: 'Meetups description', multiline: true }),
        meetupPhotos: fields.array(siteImage('Photo'), {
          label: 'Meetups photos (5 work best)',
          itemLabel: () => 'Photo',
        }),
        showCta: fields.checkbox({ label: 'Show the closing block ("Let\'s build it together")', description: 'The coloured panel with a button to Contacts, above the footer on the About page. Off by default.', defaultValue: false }),
        ctaTitle: fields.text({ label: 'Closing block title' }),
        contactTitle: fields.text({ label: 'Contacts headline' }),
        contactAccent: fields.text({ label: 'Contacts headline accent (pink)' }),
        contactText: fields.text({ label: 'Contacts text', multiline: true }),
        whatsapp: fields.text({ label: 'WhatsApp link or number', description: 'A full link, e.g. https://wa.me/username, or digits with country code, e.g. 994501234567' }),
        telegram: fields.text({ label: 'Telegram username', description: 'Without @' }),
        telegramChannel: fields.text({ label: 'Telegram channel link', description: 'The full link, e.g. https://t.me/yourchannel. The "Telegram channel" button on the blog appears when this is filled in.' }),
        whatsappChat: chat('WhatsApp chat preview'),
        telegramChat: chat('Telegram chat preview'),
        socials: fields.array(
          fields.object({
            label: fields.text({ label: 'Network' }),
            url: fields.text({ label: 'URL' }),
          }),
          { label: 'Social networks', itemLabel: (props) => props.fields.label.value || 'Network' },
        ),
      },
    }),
  },
  collections: {
    projects: collection({
      label: 'Projects',
      path: 'src/data/projects/*',
      slugField: 'title',
      format: { data: 'json' },
      columns: ['title', 'category', 'status', 'order'],
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        status: fields.select({
          label: 'Status',
          description: 'Draft: not on the site at all (no card on Works, no page). Ready: published.',
          defaultValue: 'ready',
          options: [
            { label: 'Ready', value: 'ready' },
            { label: 'Draft', value: 'draft' },
          ],
        }),
        category: fields.select({ label: 'Category', defaultValue: 'Branding', options: [...categories] }),
        order: fields.integer({ label: 'Order', defaultValue: 1 }),
        summary: fields.text({ label: 'Short description (cards)', multiline: true }),
        description: fields.text({ label: 'Description (case page)', multiline: true }),
        cover: image('Cover image'),
        shareImage: fields.image({
          label: 'Share image (link preview)',
          description: 'Shown when the project link is sent in a messenger or social network. 1200 × 630 JPG or WebP under 1 MB works best. If empty, the cover or hero image is used (GIFs and very large files are skipped).',
          directory: 'public/images/projects',
          publicPath: '/images/projects/',
        }),
        coverVideo: video('Cover video (mp4, optional: replaces the image on /works)'),
        gallery: fields.array(
          fields.object({
            image: image('Image'),
            video: video('Video (mp4, optional)'),
            alt: fields.text({ label: 'Alt text' }),
            wide: fields.checkbox({ label: 'Full width (16:9)', defaultValue: false }),
          }),
          { label: 'Gallery (simple case template)', itemLabel: (props) => props.fields.alt.value || 'Image' },
        ),
        landing: fields.conditional(
          fields.checkbox({ label: 'Use the landing layout (theme + blocks)', defaultValue: false }),
          {
            false: fields.empty(),
            true: fields.object(
              {
                theme: themeField({ kind: 'dark', custom: CASE_COLOURS }),
                blocks: fields.blocks(
                  {
                    hero: {
                      label: 'Hero (video or image)',
                      schema: fields.object({
                        video: fields.file({ label: 'Video (mp4)', description: 'Best at 1920 × 1080. The hero always fits the width of the page and takes the proportions of this file.', directory: 'public/images/projects', publicPath: '/images/projects/' }),
                        poster: fields.image({ label: 'Poster / image', description: 'Best at 1920 × 1080. Used as the hero when there is no video.', directory: 'public/images/projects', publicPath: '/images/projects/' }),
                        title: fields.text({ label: 'Title', ...required }),
                        showSub: fields.checkbox({ label: 'Show description', defaultValue: true }),
                        sub: fields.text({ label: 'Description' }),
                      }),
                    },
                    intro: {
                      label: 'Intro (statement + facts)',
                      schema: fields.object({
                        text: fields.text({ label: 'Statement', multiline: true, ...required }),
                        meta: fields.array(
                          fields.object({ label: fields.text({ label: 'Label' }), value: fields.text({ label: 'Value' }) }),
                          { label: 'Facts', itemLabel: (props) => props.fields.label.value || 'Fact', validation: { length: { max: 4 } }, description: 'Up to four: client, scope, role, year.' },
                        ),
                      }),
                    },
                    zoom: {
                      label: 'Zoom image',
                      schema: fields.object({
                        image: fields.image({ label: 'Image', directory: 'public/images/projects', publicPath: '/images/projects/', validation: { isRequired: true } }),
                        alt: fields.text({ label: 'Alt text' }),
                      }),
                    },
                    pinned: {
                      label: 'Pinned image with steps',
                      schema: fields.object({
                        title: fields.text({ label: 'Title' }),
                        video: fields.file({ label: 'Reel video (mp4, optional)', description: 'Vertical 1080 × 1920. When set, it plays on the left while the steps scroll on the right, and the step images are not used.', directory: 'public/images/projects', publicPath: '/images/projects/' }),
                        poster: fields.image({ label: 'Reel poster (optional)', description: 'Shown until the video loads.', directory: 'public/images/projects', publicPath: '/images/projects/' }),
                        steps: fields.array(
                          fields.object({
                            image: fields.image({ label: 'Image (shown in a square, any picture)', description: 'Not needed when the block has a reel video.', directory: 'public/images/projects', publicPath: '/images/projects/' }),
                            alt: fields.text({ label: 'Image alt text', description: 'What the picture shows, for people who cannot see it.' }),
                            heading: fields.text({ label: 'Heading', ...required }),
                            text: fields.text({ label: 'Text', multiline: true }),
                          }),
                          { label: 'Steps', itemLabel: (props) => props.fields.heading.value || 'Step', validation: { length: { min: 1 } } },
                        ),
                      }),
                    },
                    fan: {
                      label: 'Image fan',
                      schema: fields.object({
                        title: fields.text({ label: 'Title' }),
                        images: fields.array(image('Image'), { label: 'Images (any format)', itemLabel: () => 'Image', validation: { length: { min: 1 } } }),
                        alts: fields.text({ label: 'Alt texts', description: 'One line per image, in the same order as the images above. A blank line means "no description".', multiline: true }),
                      }),
                    },
                    wide: {
                      label: 'Wide image or video',
                      schema: fields.object({
                        image: fields.image({ label: 'Image', description: 'Shown when there is no video. With a video it is the poster until the video loads.', directory: 'public/images/projects', publicPath: '/images/projects/' }),
                        video: fields.file({ label: 'Video (mp4, optional)', description: 'Plays silently on a loop in place of the image. Keep it web-optimised (Fast Start).', directory: 'public/images/projects', publicPath: '/images/projects/' }),
                        alt: fields.text({ label: 'Alt text' }),
                        caption: fields.text({ label: 'Caption' }),
                      }),
                    },
                    text: {
                      label: 'Text',
                      schema: fields.object({
                        text: fields.text({ label: 'Text', description: 'Same size as the Intro statement, in a wider block. A new line starts a new paragraph.', multiline: true, validation: { isRequired: true } }),
                      }),
                    },
                    section: {
                      label: 'Story section (subheading + text)',
                      schema: fields.object({
                        heading: fields.text({ label: 'Subheading', validation: { isRequired: true } }),
                        text: fields.text({ label: 'Text', description: 'A new line starts a new paragraph. Same size as an article.', multiline: true, validation: { isRequired: true } }),
                        image: fields.image({ label: 'Picture (optional)', directory: 'public/images/projects', publicPath: '/images/projects/' }),
                        alt: fields.text({ label: 'Picture alt text', description: 'Required when there is a picture.' }),
                        caption: fields.text({ label: 'Picture caption' }),
                        linkLabel: fields.text({ label: 'Link text (optional)', description: 'For example "Write to me".' }),
                        linkHref: fields.text({ label: 'Link address', description: 'For example /contacts' }),
                      }),
                    },
                    stats: {
                      label: 'Stats (numbers)',
                      schema: fields.object({
                        title: fields.text({ label: 'Title (optional)' }),
                        items: statsItems(),
                      }),
                    },
                    reels: {
                      label: 'Reels video (1080 × 1920)',
                      schema: fields.object({
                        title: fields.text({ label: 'Title (optional)' }),
                        videos: fields.array(
                          fields.object({
                            video: fields.file({ label: 'Video (mp4)', description: 'Vertical, 1080 × 1920 (9:16). Plays silently on a loop.', directory: 'public/images/projects', publicPath: '/images/projects/', validation: { isRequired: true } }),
                            poster: fields.image({ label: 'Poster (optional)', description: 'Shown until the video loads.', directory: 'public/images/projects', publicPath: '/images/projects/' }),
                          }),
                          { label: 'Videos (1 to 3)', itemLabel: () => 'Reel', validation: { length: { min: 1, max: 3 } } },
                        ),
                      }),
                    },
                    gallery: {
                      label: 'Image gallery',
                      schema: fields.object({
                        images: fields.array(
                          fields.object({
                            image: fields.image({ label: 'Image', directory: 'public/images/projects', publicPath: '/images/projects/', validation: { isRequired: true } }),
                            alt: fields.text({ label: 'Alt text' }),
                          }),
                          {
                            label: 'Images',
                            description: 'Two columns: 2 images make one row side by side, 4 make a 2 × 2 grid, 6 make 2 × 3.',
                            itemLabel: (props) => props.fields.alt.value || 'Image',
                            validation: { length: { min: 2, max: 6 } },
                          },
                        ),
                      }),
                    },
                  },
                  { label: 'Blocks' },
                ),
              },
              { label: 'Landing' },
            ),
          },
        ),
      },
    }),
    posts: collection({
      label: 'Blog posts',
      path: 'src/data/posts/*',
      slugField: 'title',
      format: { contentField: 'content' },
      entryLayout: 'content',
      columns: ['title', 'lang', 'status', 'publishedAt'],
      schema: {
        title: fields.slug({
          name: { label: 'Title', validation: { isRequired: true } },
          slug: {
            label: 'URL address',
            description: 'Short, in Latin letters. Do not change it after the article is published: the link would break.',
            validation: { pattern: { regex: /^[a-z0-9]+(-[a-z0-9]+)*$/, message: 'Lowercase Latin letters, digits and single hyphens only' } },
          },
        }),
        lang: fields.select({
          label: 'Language',
          description: 'English articles live at /blog, Azerbaijani ones at /az/blog. Pick the language the text is written in.',
          defaultValue: 'en',
          options: [
            { label: 'English', value: 'en' },
            { label: 'Azerbaijani (Azərbaycanca)', value: 'az' },
          ],
        }),
        translationOf: fields.relationship({
          label: 'Translation of',
          description: 'Only for a translation: choose the article this one translates. Then the language switch appears on both and search engines learn they are the same article. Leave empty for an article that has no pair.',
          collection: 'posts',
        }),
        status: fields.select({
          label: 'Status',
          description: 'Draft: not on the site at all. Ready: published, with its cover, alt text and description filled in. Each language version has its own status.',
          defaultValue: 'draft',
          options: [
            { label: 'Draft', value: 'draft' },
            { label: 'Ready', value: 'ready' },
          ],
        }),
        description: fields.text({
          label: 'Description',
          description: 'One or two sentences for the list, search results and link previews. Up to 160 characters.',
          multiline: true,
          validation: { isRequired: true, length: { max: 160 } },
        }),
        publishedAt: fields.date({ label: 'Published', defaultValue: { kind: 'today' }, validation: { isRequired: true } }),
        updatedAt: fields.date({ label: 'Updated', description: 'Only when the text changed in a meaningful way.' }),
        topic: fields.select({
          label: 'Topic',
          defaultValue: 'Design systems',
          options: ['Design systems', 'Teams', 'Process', 'Craft'].map((value) => ({ label: value, value })),
        }),
        cover: fields.image({ label: 'Cover', description: '1600 × 900, WebP or AVIF, under 300 KB. Required for Ready.', ...postImages }),
        coverAlt: fields.text({ label: 'Cover alt text', description: 'What the cover shows. Required for Ready.' }),
        shareImage: fields.image({ label: 'Share image (link preview)', description: '1200 × 630. If empty, the cover is used.', ...postImages }),
        theme: themeField({ kind: 'custom', custom: POST_COLOURS }),
        relatedProject: fields.relationship({ label: 'Related project', description: 'Shown under the article as "The case behind this".', collection: 'projects' }),
        content: fields.markdoc({
          label: 'Article',
          extension: 'mdoc',
          options: {
            heading: [2, 3],
            bold: true,
            italic: true,
            code: true,
            blockquote: true,
            orderedList: true,
            unorderedList: true,
            table: true,
            link: true,
            divider: true,
            codeBlock: true,
            image: { ...postImages },
          },
          components: {
            figure: block({
              label: 'Figure',
              description: 'A picture with a caption; wide ones step out of the text column.',
              schema: {
                src: fields.image({ label: 'Image', ...postImages, validation: { isRequired: true } }),
                alt: fields.text({ label: 'Alt text', description: 'Describe what the picture shows.', validation: { isRequired: true } }),
                caption: fields.text({ label: 'Caption' }),
                width: fields.select({
                  label: 'Width (no effect: pictures always match the text column)',
                  defaultValue: 'text',
                  options: [
                    { label: 'Text column', value: 'text' },
                    { label: 'Wide', value: 'wide' },
                  ],
                }),
              },
            }),
            stats: block({
              label: 'Stats',
              description: 'Two to five numbers with captions.',
              schema: { items: statsItems() },
            }),
            callout: block({
              label: 'Callout',
              description: 'One important thought.',
              schema: { text: fields.text({ label: 'Text', multiline: true, validation: { isRequired: true } }) },
            }),
            video: block({
              label: 'Video',
              description: 'Plays silently on a loop, loaded when it comes into view.',
              schema: {
                src: fields.file({ label: 'Video (mp4)', ...postImages, validation: { isRequired: true } }),
                poster: fields.image({ label: 'Poster (optional)', ...postImages }),
                description: fields.text({ label: 'Description', description: 'What the video shows, for people who cannot see it.', validation: { isRequired: true } }),
              },
            }),
          },
        }),
      },
    }),
  },
});
