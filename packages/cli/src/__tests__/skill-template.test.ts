import { describe, expect, it } from 'vitest';
import { SKILL_TEMPLATE } from '../skill-template.js';

describe('SKILL_TEMPLATE', () => {
  it('never sends management calls with the public project key', () => {
    // Project keys (ap_live_) are refused on every /api/projects/... route, so
    // an agent following the skill must use the company service-account key.
    const managementCalls = SKILL_TEMPLATE.split('curl')
      .slice(1)
      .filter((call) => call.includes('/api/projects/'));
    expect(managementCalls.length).toBeGreaterThan(0);
    for (const call of managementCalls) {
      const header = call.match(/X-API-Key: \$\{(\w+)\}/)?.[1];
      expect(header, call.slice(0, 160)).toBe('LUMITRA_ACCOUNT_KEY');
    }
  });
});
