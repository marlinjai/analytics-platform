import { defineConfig } from '@marlinjai/clearify';

export default defineConfig({
  name: 'Analytics Platform',
  docsDir: './docs',
  hubProject: {
    hubUrl: 'https://docs.lumitra.co',
    hubName: 'ERP Suite',
    description: 'Self-hosted analytics, heatmaps, and session replay',
    status: 'development',
    icon: '📈',
    tags: ['analytics', 'heatmap', 'replay'],
    group: 'Applications',
  },
  sections: [
    { label: 'Documentation', docsDir: './docs/public' },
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
