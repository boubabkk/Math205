import { test as base, expect } from '@playwright/test';

// Fails any test whose page logs a console error or throws. Font requests are
// ignored when offline (they are not part of the app).
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text()) && !/ERR_(TUNNEL|NAME|INTERNET|PROXY)/.test(m.text())) errors.push('console: ' + m.text()); });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await use(page);
    expect(errors, 'no console errors').toEqual([]);
  },
});
export { expect };
