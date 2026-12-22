import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwind from "@astrojs/tailwind";
import { defineConfig } from "astro/config";
import postcardPreview from "./workers/postcard/preview.mjs";

// https://astro.build/config
export default defineConfig({
  site: "https://robo-house.com",
  integrations: [
    postcardPreview,
    react(),
    mdx(),
    tailwind({
      applyBaseStyles: false,
    }),
    sitemap(),
  ],
  output: "static",
  devToolbar: { enabled: false },
});
