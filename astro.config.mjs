// @ts-check

import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { defineConfig, fontProviders } from "astro/config";
import { rehypeHeadingIds, unified } from "@astrojs/markdown-remark";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import tailwindcss from "@tailwindcss/vite";
import icon from "astro-icon";

const site = process.env.SITE_URL || "https://suryansh.life";
const base = process.env.BASE_PATH || "/";

// https://astro.build/config
export default defineConfig({
  site,
  base,
  integrations: [
    mdx(),
    sitemap(),
    icon({
      include: {
        mdi: ["*"],
      },
    }),
  ],
  image: {
    domains: ["avatars.githubusercontent.com"],
  },
  markdown: {
    shikiConfig: {
      theme: "css-variables",
    },
    processor: unified({
      rehypePlugins: [
        rehypeHeadingIds,
        [
          rehypeAutolinkHeadings,
          {
            behavior: "prepend",
            properties: {
              className: ["anchor"],
              ariaHidden: "true",
              ariaLabel: "Link to this section",
            },
          },
        ],
      ],
    }),
  },
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: "Fira Sans",
      cssVariable: "--font-lato",
      fallbacks: ["sans-serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Lora",
      cssVariable: "--font-lora",
      fallbacks: ["serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Fira Code",
      cssVariable: "--font-fira-code",
      fallbacks: ["monospace"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Dancing Script",
      cssVariable: "--font-dancing-script",
      fallbacks: ["cursive"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Roboto Flex",
      cssVariable: "--font-flex",
      weights: ["300 900"],
      styles: ["normal"],
      fallbacks: ["sans-serif"],
    },
    {
      provider: fontProviders.fontsource(),
      name: "Fraunces",
      cssVariable: "--font-serif-flex",
      weights: ["300 900"],
      styles: ["normal", "italic"],
      fallbacks: ["serif"],
    },
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
