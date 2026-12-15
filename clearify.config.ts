import { defineConfig } from '@marlinjai/clearify';

export default defineConfig({
  name: 'Analytics Platform',
  docsDir: './docs/public',
  // Pages are served by the docs hub under /analytics (see basePath below).
  siteUrl: 'https://docs.lumitra.co',
  hubProject: {
    hubUrl: 'https://docs.lumitra.co',
    hubName: 'Lumitra Docs',
    description: 'Hosted analytics for websites: pageviews, click heatmaps, session replay, A/B experiments and feature flags',
    status: 'active',
    icon: '📈',
    tags: ['analytics', 'heatmap', 'replay'],
    group: 'Apps',
  },
  sections: [
    { label: 'Documentation', docsDir: './docs/public', basePath: '/analytics' },
    {
      label: 'Internal',
      docsDir: './docs/internal',
      basePath: '/internal',
      draft: true,
    },
    // Internal-only, like Internal: shown in `clearify dev` and on the
    // internal docs site (internal-docs.lumitra.co), never in a public build.
    { label: 'Plans', docsDir: './docs/plans', basePath: '/plans', draft: true },
    { label: 'Agent plans', docsDir: './docs/superpowers', basePath: '/agent-plans', draft: true },
    { label: 'Decisions', docsDir: './docs/decisions', basePath: '/decisions', draft: true },
  ],
  mermaid: {
    strategy: 'client',
  },
});
