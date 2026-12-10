import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  redirects() {
    return [
      { source: '/missions/:slug', destination: '/missions#:slug', permanent: true },
      { source: '/updates/:slug', destination: '/updates#:slug', permanent: true },
      ...Object.entries({
        '/privacy-policy': '/legal/privacy-policy',
        '/terms-of-use': '/legal/terms-of-service',
        '/terms-of-service': '/legal/terms-of-service',
        '/disclaimer': '/legal/copyright',
        '/copyright': '/legal/copyright',
        '/about': '/legal/about-us',
        '/about-us': '/legal/about-us',
        '/contact': '/legal/contact-us',
        '/contact-us': '/legal/contact-us',
        '/editorial-policy': '/legal/about-us#step-2',
        '/data-sources': '/legal/about-us#step-2',
        '/tools/paint-studio': '/tools/paint-customizer',
        '/tools/heightmap-generator': '/tools',
        '/tools/road-planner': '/tools/grade-calculator#earthworks',
        '/tools/control-settings-builder': '/tools/excavator-trainer',
        '/wiki/controls': '/tools/excavator-trainer#control-settings',
        '/wiki/paint-shop': '/tools/paint-customizer',
        '/wiki/road-building': '/guides/complete-beginners-guide#step-6',
        '/wiki/site-editor': '/guides/complete-beginners-guide#step-7',
        '/wiki/system-requirements': '/guides/complete-beginners-guide#step-1',
        '/guides/how-to-make-money': '/guides/complete-beginners-guide#step-5',
        '/guides/how-to-build-roads': '/guides/complete-beginners-guide#step-6',
        '/guides/excavator-controls': '/guides/complete-beginners-guide#step-3',
        '/guides/free-machines-attachments': '/guides/complete-beginners-guide#step-4',
        '/guides/multiplayer-guide': '/guides/complete-beginners-guide#step-7',
        '/guides/mining-guide': '/guides/complete-beginners-guide#step-5',
        '/guides/grade-sticks-guide': '/tools/grade-calculator',
        '/guides/auto-leveling-guide': '/guides/complete-beginners-guide#step-6',
        '/guides/free-attachments-guide': '/wiki/attachments',
        '/guides/machine-painting-guide': '/tools/paint-customizer',
        '/guides/site-editor-guide': '/guides/complete-beginners-guide#step-7',
      }).map(([source, destination]) => ({ source, destination, permanent: true })),
      { source: '/maps', destination: '/interactive-map', permanent: true },
      ...['valley', 'flower-hill', 'badlands', 'community'].map(site => ({
        source: '/maps/' + site,
        destination: '/interactive-map#' + site,
        permanent: true,
      })),
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        condition: { not: "foreign" },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
