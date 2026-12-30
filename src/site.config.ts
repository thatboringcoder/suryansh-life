import authorAvatar from "@/assets/avatar.svg";
import { defineSiteConfig, type SiteConfig } from "@/types/config";

export const siteConfig: SiteConfig = defineSiteConfig({
  site: {
    title: "Suryansh",
    description:
      "Suryansh — student at KIIT University, Bhubaneswar. Notes on learning, machine learning, competitive programming, and a Kaggle quantum AI competition.",
    lang: "en",
    dateLocale: "en-US",
    ogImage: "/og.png",
  },

  author: {
    name: "Suryansh",
    bio: "Crafting Calm Web Spaces.",
    avatar: authorAvatar,
    roles: ["Writer", "Designer", "Web Developer", "Open-Source Enthusiast"],
    socials: [
      {
        href: "https://github.com/thatboringcoder",
        title: "GitHub",
        description: "Open-source projects and code.",
        icon: "mdi:github",
      },
      {
        href: "mailto:suryansh.endless@gmail.com",
        title: "Email",
        description: "Feel free to reach out.",
        icon: "mdi:email",
      },
      {
        href: "/rss.xml",
        title: "RSS",
        description: "Subscribe to new posts.",
        icon: "mdi:rss",
      },
    ],
  },

  navigation: {
    fab: [
      {
        href: "/",
        label: "Home",
        icon: "mdi:home",
      },
      {
        href: "/blog",
        label: "Blog",
        icon: "mdi:book-open-page-variant",
      },
      {
        href: "/projects",
        label: "Projects",
        icon: "mdi:folder-outline",
      },
      {
        href: "/about",
        label: "About",
        icon: "mdi:account-outline",
      },
      {
        href: "/explore",
        label: "Explore",
        icon: "mdi:compass-outline",
      },
    ],
    explore: [
      {
        title: "Showcase",
        description: "Browse my projects and try live demos.",
        href: "/showcase",
      },
      {
        title: "Home",
        description: "The barley opening and the latest notes.",
        href: "/",
      },
      {
        title: "Blog",
        description: "Browse all articles and essays.",
        href: "/blog",
      },
      {
        title: "Projects",
        description: "Public repositories.",
        href: "/projects",
      },
      {
        title: "About Me",
        description: "A short introduction and links.",
        href: "/about",
      },
      {
        title: "Friends",
        description: "Blogs and people worth reading.",
        href: "/friends",
      },
      {
        title: "Tags",
        description: "Explore posts by topic.",
        href: "/tag",
      },
    ],
    friends: [],
    routes: [
      { path: "/", label: "HOME" },
      { path: "/blog", label: "BLOG" },
      { path: "/projects", label: "PROJECTS" },
      { path: "/explore", label: "EXPLORE" },
      { path: "/showcase", label: "SHOWCASE" },
      { path: "/friends", label: "FRIENDS" },
      { path: "/about", label: "ABOUT" },
      { path: "/tag", label: "TAGS" },
    ],
  },

  blog: {
    pageSize: 8,
  },

  commandPalette: {
    enabled: true,
    placeholder: "Search posts, tags, pages, or actions...",
    resultLimit: 18,
    links: [],
  },

  // Set to a Giscus config object to enable comments, or `false` to disable.
  // Example:
  // comments: {
  //   repo: "your-user/your-repo",
  //   repoId: "R_kgDO...",
  //   category: "Announcements",
  //   categoryId: "DIC_kwDO...",
  //   mapping: "pathname",
  //   strict: false,
  //   reactionsEnabled: true,
  //   emitMetadata: false,
  //   inputPosition: "bottom",
  //   lang: "zh-CN",
  //   theme: {
  //     lightCss: "/giscus-light.css",
  //     darkCss: "/giscus-dark.css",
  //     fallbackLight: "light",
  //     fallbackDark: "dark_dimmed",
  //   },
  // },
  comments: false,

  theme: {
    defaultTheme: "system",
    // OKLCH hues tuned to wind_barley: golden-olive barley (102) & dusk horizon rose (14).
    hue: 102,
    tertiaryHue: 14,
  },
});
