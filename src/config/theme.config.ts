/**
 * Astro Orbit: the site owner's texts, in one file.
 *
 * Everything a visitor reads that is about you is here: the homepage, the
 * About page, the contact page, the page intros, the sign-off and the
 * newsletter. Your name, email, location and links are in site.config.ts.
 * The demo is filled in for a fictive designer, Alex Morgan; replace the
 * texts with your own.
 *
 * In the longer texts, `[text](url)` becomes a link and `**text**` bold
 * (see lib/rich.ts).
 */

/**
 * The site's language: en, es, fr or nl (src/i18n/<code>.ts). It sets the
 * theme's own words, dates and <html lang>, and the folder posts are read
 * from: src/content/blog/<language>/. Write the texts below in it too.
 * Another language: copy src/i18n/en.ts to src/i18n/<code>.ts and
 * src/i18n/privacy/en.astro to <code>.astro, and translate them.
 */
export const language = 'en';

/**
 * The brand colour, as a hex code such as '#2563eb'. Pick one with any
 * colour picker and paste it here: the site works out the lighter and
 * darker shades from it (src/lib/brand.ts), for the accent words, the
 * travelling ball in the hero, the cards, the share images and the
 * buttons, and checks each shade's contrast in dark and light mode.
 * 'default' is the theme's violet.
 */
export const brandColor: string = 'default';

/**
 * The site opens in dark mode, and visitors can switch to light with the
 * sun/moon button in the header. true makes it dark mode only: the button
 * goes, and the site stores nothing in the visitor's browser (the privacy
 * page says so).
 */
export const darkOnly: boolean = false;

/**
 * The /components page: every design-system component the theme comes
 * with, live, with its description and an example. On for the theme's
 * demo; set it to false for your own site, and the page is only there in
 * `pnpm dev`, for you.
 */
export const showcase: boolean = false;

/** Homepage. */
export const home = {
  /** The page title in the browser tab and in search results. */
  title: 'Suryansh',
  hero: {
    /** The headline's first line. */
    line1: 'Building things',
    /** The second line: before the accent word, the accent word (violet),
     *  and after it. */
    line2: { before: 'that feel', accent: 'thoughtful', after: 'and fast.' },
    intro:
      "I'm Suryansh — trying to make my avocation into my vocation. This is my corner of the web for projects, ideas, and writing.",
  },
  /** The section the droplet lands in. */
  reel: {
    title: 'A fresh start, built to last.',
    blurb: 'A clean home on the web for the software I build and the ideas worth writing down.',
  },
  /** The card the droplet opens into; its words light up as you scroll.
   *  `accent` phrases are set in the brand colour. */
  statement: {
    label: 'What drives me',
    phrases: [
      { text: 'Turning' },
      { text: 'curiosity into craft', accent: true },
      { text: 'and building' },
      { text: 'things that matter', accent: true },
      { text: '— one project and note at a time.' },
    ],
    button: 'More about me',
  },
  projects: {
    title: 'Projects',
    blurb: 'Things I have built, explored, and shipped.',
  },
  blog: {
    title: 'Writing',
    blurb: 'Notes, experiments, and thoughts along the way.',
  },
};

/** The About page. */
export const about = {
  description: 'About Suryansh — developer, builder, and curious tinkerer.',
  hero: {
    title: 'Suryansh',
    intro:
      "I'm Suryansh — trying to make my avocation into my vocation. I like building software, exploring how systems work, and sharing what I learn.",
    /** The facts in the strip at the foot of the hero, up to four. */
    facts: [
      { label: 'Based in', value: 'India' },
      { label: 'GitHub', value: '@thatboringcoder', href: 'https://github.com/thatboringcoder' },
      { label: 'Focus', value: 'Software & Web' },
      { label: 'Status', value: 'Starting fresh' },
    ],
    /** Your photo in the hero: a file in src/assets/about/, imported in
     *  pages/about.astro. Without one, the hero shows your mark on the
     *  violet grid. */
    photoAlt: '',
  },
  /** The years. A year made of digits counts up as it comes into view. */
  timeline: {
    label: 'The path',
    title: 'Curiosity first, always building',
    items: [
      {
        year: 'Start',
        text: 'Picked up coding out of curiosity and never really put it back down.',
      },
      {
        year: 'Build',
        text: 'Tinkering across web apps, mobile tools, networking, and machine learning experiments.',
      },
      {
        year: 'Now',
        text: 'Wiping the slate clean at suryansh.life to document new projects, write better notes, and keep shipping.',
      },
    ],
  },
  craft: {
    title: 'Avocation into',
    accent: 'vocation',
    lead: 'Building for the joy of understanding how things work.',
    text: 'This site is a fresh start — a calm, fast place to share software I care about and write without clutter.',
  },
  work: {
    label: 'Recent work',
    title: 'Selected projects',
  },
  tools: {
    label: 'Tools',
    title: 'What I work with',
    text: 'This site is built with Astro, TypeScript, and Tailwind CSS — fast by default and easy to grow.',
  },
};

/** The page intros. */
export const pages = {
  projects: {
    description: 'Projects by Suryansh.',
    blurb: 'Things I am building and shipping — new work will appear here soon.',
    /** Under "Client" in a project's facts, for a project without a
     *  `client`: your own work, such as a free theme. Empty ('') leaves
     *  the slot out. */
    noClient: 'Personal Project',
  },
  blog: {
    description: 'Writing and notes by Suryansh.',
    blurb: 'Starting fresh — notes, essays, and build logs will live here.',
  },
  contact: {
    description: 'Get in touch with Suryansh.',
    /** The page title; the accent word is set in the accent colour. */
    title: 'Say hello',
    accent: 'hello',
    blurb: 'Have an idea, a question, or just want to connect? Send me a message.',
  },
};

/** The sign-off above the footer on most pages. */
export const signOff = {
  title: ['Say', 'hello.'],
  text: 'Always up for good conversations, interesting ideas, or just saying hi.',
  contactLabel: 'Get in touch',
  /** Shown only when site.config.ts has a WhatsApp link. */
  whatsappLabel: 'WhatsApp me',
};

/** The signup under every post. `show: false` removes it. */
export const newsletter = {
  show: false,
  title: 'New posts by email',
  text: 'Get an email when I publish something new.',
};

/** The line beside the copyright in the footer. */
export const footer = {
  tagline: 'Trying to make my avocation into my vocation',
};
