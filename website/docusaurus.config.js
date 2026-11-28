// @ts-check
import {themes as prismThemes} from 'prism-react-renderer';

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'MyDiecast',
  tagline: 'Offline AI Collection Manager for Diecast Scale-Model Enthusiasts',
  favicon: 'img/logo.png',

  url: 'https://narioinc.github.io',
  baseUrl: '/MyDiecast/',

  organizationName: 'narioinc',
  projectName: 'MyDiecast',

  onBrokenLinks: 'throw',
  onBrokenMarkdownLinks: 'throw',

  markdown: {
    mermaid: true,
  },
  themes: ['@docusaurus/theme-mermaid'],

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: './sidebars.js',
          editUrl: 'https://github.com/narioinc/MyDiecast/tree/main/website/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      colorMode: {
        defaultMode: 'dark',
        respectPrefersColorScheme: true,
      },
      navbar: {
        title: 'MyDiecast',
        logo: {
          alt: 'MyDiecast Logo',
          src: 'img/logo.png',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'docsSidebar',
            position: 'left',
            label: 'Documentation',
          },
          {
            to: '/docs/guides/adding-cars',
            label: 'User Guide',
            position: 'left',
          },
          {
            to: '/docs/getting-started/installation',
            label: 'Build & Install',
            position: 'left',
          },
          {
            href: 'https://github.com/narioinc/MyDiecast',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Guides',
            items: [
              {
                label: 'Overview',
                to: '/docs/intro',
              },
              {
                label: 'Adding & Scanning Cars',
                to: '/docs/guides/adding-cars',
              },
              {
                label: 'Smart Search & Visual Match',
                to: '/docs/guides/smart-search',
              },
            ],
          },
          {
            title: 'Developers',
            items: [
              {
                label: 'Build from Source',
                to: '/docs/getting-started/installation',
              },
              {
                label: 'Box-Art AI & Brands',
                to: '/docs/guides/box-art-ai',
              },
              {
                label: 'Architecture',
                to: '/docs/architecture/overview',
              },
            ],
          },
          {
            title: 'Project',
            items: [
              {
                label: 'GitHub Repository',
                href: 'https://github.com/narioinc/MyDiecast',
              },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} MyDiecast Contributors. Released under the MIT License.`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
      },
    }),
};

export default config;
