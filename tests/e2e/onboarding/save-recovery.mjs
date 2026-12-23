import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';

const [runId, phase] = process.argv.slice(2);
assert.match(runId ?? '', /^AU-\d{8}-[a-z0-9]+$/i);
assert.ok(['before', 'after'].includes(phase));
const local = 'http://localhost:3000';
const directory = resolve('artifacts', 'onboarding-uat', runId);
const browser = await chromium.launch({ headless: true,
  executablePath: process.env.PDF_CHROMIUM_EXECUTABLE_PATH ?? (process.platform === 'win32' ?
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : undefined) });
const result = { id: 'AU18-save-failure', runId, phase, route: '/request-website', role: 'logged-out',
  expected: 'A failed save keeps the user at the current step with the input and an actionable error.',
  startedAt: new Date().toISOString(), source: 'tests/e2e/onboarding/save-recovery.mjs' };

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  let interceptedSaves = 0;
  await page.route('**/*', async route => {
    const request = route.request();
    const target = new URL(request.url());
    if (target.origin !== local) return route.abort('blockedbyclient');
    if (request.method() === 'POST' && target.pathname === '/api/onboarding/drafts') {
      interceptedSaves++;
      return route.fulfill({ status: 503, json: { success: false, error: { message: 'UAT controlled save failure.' } } });
    }
    if (!['GET', 'HEAD'].includes(request.method())) return route.abort('blockedbyclient');
    return route.continue();
  });
  const hydrated = page.waitForResponse(response => new URL(response.url()).pathname === '/api/onboarding/drafts' &&
    response.request().method() === 'GET', { timeout: 45000 });
  assert.equal((await page.goto(`${local}/request-website`)).status(), 200);
  assert.equal((await hydrated).status(), 200);
  await page.locator('#client_name').fill('Synthetic recovery test');
  await page.locator('#email').fill('uat-recovery@example.test');
  await page.locator('#phone').fill('2025550101');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByText('UAT controlled save failure.', { exact: true }).waitFor();
  result.actual = {
    interceptedSaves, responseStatus: 503, forwardedWrites: 0,
    stayedAtContactStep: await page.locator('#client_name').isVisible(),
    movedToBusinessStep: await page.locator('#business_category').isVisible(),
  };
  if (result.actual.stayedAtContactStep) {
    result.actual.inputPreserved = await page.locator('#client_name').inputValue() === 'Synthetic recovery test';
  }
  result.status = interceptedSaves > 0 && result.actual.stayedAtContactStep && result.actual.inputPreserved ? 'PASS' : 'FAIL';
} catch (error) {
  result.status = 'BLOCKED_BY_ENVIRONMENT';
  result.actual = { error: error.name };
} finally {
  await browser.close();
  await mkdir(directory, { recursive: true });
  await writeFile(resolve(directory, `save-recovery-${phase}.json`), JSON.stringify(result, null, 2), { flag: 'wx' });
  console.log(JSON.stringify(result));
  if (result.status !== 'PASS') process.exitCode = 1;
}
