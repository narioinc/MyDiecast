/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  docsSidebar: [
    'intro',
    {
      type: 'category',
      label: 'Getting Started',
      collapsed: false,
      items: ['getting-started/installation'],
    },
    {
      type: 'category',
      label: 'Features & User Guides',
      collapsed: false,
      items: [
        'guides/adding-cars',
        'guides/box-art-ai',
        'guides/smart-search',
        'guides/backups-and-settings',
      ],
    },
    {
      type: 'category',
      label: 'Developer Reference',
      collapsed: false,
      items: ['architecture/overview'],
    },
  ],
};

export default sidebars;
