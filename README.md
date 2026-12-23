# Elshan Neymatov — portfolio

Portfolio site (desktop and mobile): Astro 5 on Cloudflare Pages, content managed with Keystatic.

Pages: About (`/`), Works (`/works`), case studies (`/works/[slug]`), Contacts (`/contacts`).

## Development

```sh
npm install
npm run dev      # http://localhost:4321
```

The admin lives at `/keystatic`. Without a cloud project it runs in local mode and writes straight to the files in `src/data/` and `public/images/`.

## Checks and tests

```sh
npm run check         # type check (astro check, unused code included) + unit tests + every media path in content exists
npm run verify        # check + build + every link and file in the built pages exists
npm run test          # unit tests only (tests/, node:test through tsx)
npm run check:links   # after a build: pages in dist/ point only at things that exist
```

## Content

- `src/data/site.json` — texts, accordion, experience, the "some big projects" picks, contacts (edit via Keystatic → Site content).
- `src/data/projects/*.json` — case studies (Keystatic → Projects).
- Schema: `keystatic.config.ts`.

## Deploy (Cloudflare Pages)

```sh
npm run build    # astro check + astro build → dist/
npm run deploy   # build + wrangler pages deploy dist
npm run cf:preview   # serve dist/ locally on the Workers runtime (wrangler 4.86 needs the older compatibility date, set in the script)
```

Cloudflare build settings: build command `npm run build`, output directory `dist`, environment variable `NODE_VERSION=22`.
`wrangler.toml` has `pages_build_output_dir`, so Cloudflare reads the project settings from it.

Unknown addresses return a real 404: `src/pages/404.astro` is built to `dist/404.html`. Without that file Cloudflare Pages
treats the site as a single-page app and answers every unknown address with the home page and status 200.

### Sessions

The site and Keystatic do not use `Astro.session`. `astro.config.mjs` sets `session: { driver: 'memory' }` so the Cloudflare
adapter does not switch on its KV-backed session store, which would need a `SESSION` KV binding. If sessions are ever needed:

```sh
npx wrangler kv namespace create SESSION          # note the id it prints
npx wrangler kv namespace create SESSION --preview
```

then add it to `wrangler.toml` (`[[kv_namespaces]]` with `binding = "SESSION"`, the `id` and the `preview_id`), remove the
`session` option from `astro.config.mjs`, and bind the same namespace in the Pages project (Settings → Bindings → KV namespace).

### Keystatic on the live site

1. Create a project in Keystatic Cloud and connect this GitHub repository.
2. Set `PUBLIC_KEYSTATIC_CLOUD_PROJECT=team/project` (see `.env.example`) in the Cloudflare Pages environment variables.

## Dark theme

About, Works and Contacts follow the device's light/dark setting (the block at the end of `src/styles/global.css`).
Project pages do not: their colours are chosen per project in the admin.

## Cases (projects)

- **Status.** *Ready* (the default, also for old projects without the field) is published. *Draft* hides the project everywhere:
  no card on Works, no page, no place in the "next project" chain. `npm run dev` still shows drafts, with a "Draft" mark.
- **Categories** come from one list, `src/lib/categories.ts`: the admin menu, the filter on Works and the rows on About.
  Add a category there and it can be chosen in the admin; it shows on Works and About once a project uses it.
- **Story blocks** for the landing layout: *Story section* (subheading, text with paragraphs, optional picture with alt text and
  caption, optional link) and *Stats* (2–5 numbers with captions, the same field as in an article). The text is as large as in an article.
- **Alt texts.** Steps of *Pinned image* have an alt field. *Image fan*: one line per image in "Alt texts", in the same order.
  Old records with empty alt texts keep working.
- A draft case with placeholders is `src/data/projects/birds.json` (every gap is marked `[PLACEHOLDER: …]`).

## Blog

Articles live in Keystatic → Content → **Blog posts** (files in `src/data/posts/*.mdoc`). The list is at `/blog`, the three newest
are also on the About page ("from the blog"). There is no tab for the blog in the bottom bar.

- **Status.** *Draft* is the default: the article is not on the site at all (no page, no list, no sitemap or feed). *Ready* publishes it,
  but only when it is complete: a title, a description (up to 160 characters), a cover and the cover's alt text. An incomplete Ready
  article is left out and the build log says why (`[blog] "slug" is Ready but not published: …`).
  `npm run dev` shows drafts with a "Draft" mark.
- **URL address.** Short, Latin letters. Do not change it after publishing: the link would break.
- **Pictures.** Cover 1600 × 900, WebP or AVIF, up to 300 KB (`npm run check` fails for a published cover above that).
  Share image (optional) 1200 × 630. Pictures inside the text: up to about 2000 px wide, WebP; always fill in the alt text.
  Video: mp4 without sound, up to 1920 px wide, Fast Start (see Media below).
- **Blocks.** Headings (H2 and H3), lists, a quote, links, code and tables are plain text formatting. Own blocks, from the **+** menu:
  *Figure* (picture, alt text, caption, text-column or wide), *Stats* (2–5 numbers with captions), *Callout* (one important thought),
  *Video* (silent, loaded when it comes into view, with a description).
- **Colours.** Each article has its own page colours, like a project (Light, Dark or custom). The default is black frame,
  light grey page, red accent. Red is only used for decoration: links are black and underlined, which keeps the text readable.
- **Contents list.** Appears by itself from four H2 headings.

## Search and AI search

- `sitemap.xml` (every public page; articles carry the date of the last change) and `rss.xml` (published articles) are built with the site.
  Drafts, `/keystatic`, `/api` and the 404 page are never in them. `npm run check:links` fails if a page is missing from the sitemap or a draft leaks.
- `public/robots.txt` keeps the site open, closes `/keystatic` and `/api/`, names `OAI-SearchBot` (ChatGPT search) and has the `Sitemap:` line.
  `GPTBot` (model training) is allowed; to close the site to it, change its `Allow: /` to `Disallow: /`.
- **Cloudflare can override robots.txt.** In the Cloudflare dashboard, under AI Crawl Control (or Security → Bots), make sure
  "Managed robots.txt" and "Block AI bots" are off, or your own file is not what bots get.
- Structured data: a `Person` on the home page (name, photo, social links), a `BlogPosting` on every article. Only what is visible on the page.
  Article pages also carry `og:type=article` with dates and author. Every page has one H1 and a clean canonical address (no `.html`, no trailing slash).
- The whole text of an article is in the built HTML, no JavaScript needed. A cover must be 300 KB or less.

## Media

Big uploads slow the site down. Keystatic stores whatever is uploaded, so after uploading heavy pictures run:

```sh
node scripts/optimize-images.mjs            # report: PNG/JPG over 500 KB and what WebP would save
node scripts/optimize-images.mjs --write    # create the .webp files next to the originals and point src/data at them
```

Originals are kept; delete them once the site looks right. Videos: export from your editor as H.264 mp4 with
"Web optimized / Fast Start" turned on, without sound, up to 1920 px wide (cards and covers are shown much smaller: 960 px is plenty).
If a file was exported without Fast Start, `scripts/faststart.py file.mp4` fixes it without re-encoding.
With ffmpeg installed (`brew install ffmpeg`), `scripts/optimize-videos.sh --write` re-encodes every mp4 over 1.5 MB to `<name>.web.mp4`.

Videos marked as looping covers load their first bytes only; they download fully and play when they come near the screen,
and pause again when they leave it. With "reduce motion" turned on they do not play.

## Updating dependencies

Astro 5, `@astrojs/cloudflare` 12 and wrangler 4.86 are the newest versions that run on Node 20 and deploy to Cloudflare *Pages*.
The remaining `npm audit` findings are fixed only by Astro 6/7 and `@astrojs/cloudflare` 13/14, which need Node 22.12+ (Astro 7: 22.23.4+)
and target Cloudflare *Workers* instead of Pages (a different deploy setup). Before attempting that: upgrade Node, then
Astro, the adapter and wrangler together, move the project to Workers, and re-check `/keystatic`.

## Motion on phones

On touch screens (`!(hover:hover) and (pointer:fine)`, see `lite` in `src/scripts/core.ts`) the animations are lighter: no blur,
about half the durations, the staggers between items are capped, and the next page is fetched while the old one fades out.
A tap on a tab shows the new page after about 0.16 s and it has settled after about 0.7 s (on desktop: 0.36 s and 1.5 s).
New animations should use the helpers `dur()`, `stag()`, `blur()` and `unblur` from `core.ts` so that they follow this rule.

## Notes

- Images edited in Keystatic are stored by field path: `public/images/site/` for Site content and `public/images/projects/<slug>/` for each project. Keystatic renames files on the first save; that is expected.
- The competencies under the About hero are `stories` in `src/data/site.json` (Keystatic → Site content → Competencies): large headings with illustrations from 1024px (`components/Competencies.astro`), an accordion below that.
- `updated-design/` (not committed) holds the approved prototype and handoff the site was rebuilt from.
