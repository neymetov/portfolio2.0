import { component, defineMarkdocConfig, nodes } from '@astrojs/markdoc/config';

/* How the article's Markdoc becomes HTML. The tags match the components in keystatic.config.ts. */
export default defineMarkdocConfig({
  nodes: {
    // no <article> wrapper around the text: the pictures and numbers need to be direct children of the text grid
    document: { ...nodes.document, render: null },
    heading: { ...nodes.heading, render: component('./src/components/blog/Heading.astro') },
    table: { ...nodes.table, render: component('./src/components/blog/Table.astro') },
    image: { ...nodes.image, render: component('./src/components/blog/Img.astro') },
    link: { ...nodes.link, render: component('./src/components/blog/Link.astro') },
  },
  tags: {
    figure: {
      render: component('./src/components/blog/Figure.astro'),
      attributes: { src: { type: String, required: true }, alt: { type: String, required: true }, caption: { type: String }, width: { type: String } },
    },
    stats: {
      render: component('./src/components/blog/StatsTag.astro'),
      attributes: { items: { type: Array, required: true } },
    },
    callout: {
      render: component('./src/components/blog/Callout.astro'),
      attributes: { text: { type: String, required: true } },
    },
    video: {
      render: component('./src/components/blog/PostVideo.astro'),
      attributes: { src: { type: String, required: true }, poster: { type: String }, description: { type: String, required: true } },
    },
  },
});
