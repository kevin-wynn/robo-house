import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

export const collections = {
  blog: defineCollection({
    loader: glob({ base: "./src/content/blog", pattern: "*.{md,mdx}" }),
    // A new file may have no frontmatter yet. Require complete metadata once it does.
    schema: ({ image }) => z.object({
      title: z.string().min(1),
      description: z.string().min(1),
      date: z.coerce.date(),
      draft: z.boolean().default(true),
      art: image().optional(),
      artPortrait: image().optional(),
      artAlt: z.string().optional(),
      artFocus: z.number().min(0).max(100).default(50),
    }).or(z.object({}).strict()),
  }),
};
