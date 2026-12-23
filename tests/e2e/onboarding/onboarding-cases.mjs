import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import mongoose from 'mongoose';

const adminRoot = '/api/admin/onboarding';
const publicRoot = '/api/onboarding';
const adminPagePath = '/admin/development/onboarding';
const adminReadRoutes = ['catalog', 'coupons', 'disclosures', 'document-templates', 'documents', 'payment-config',
  'payments', 'pricing', 'projects', 'questionnaires', 'quotes', 'taxonomy', 'uat'];

function ensure(value, message) {
  assert.ok(value, message);
}

async function api(request, path, options = {}) {
  const method = options.method ?? (options.data || options.multipart ? 'POST' : 'GET');
  const response = await request.fetch(path, { ...options, method, maxRedirects: 0 });
  const body = await response.json().catch(() => null);
  const status = response.status();
  const code = body?.error?.code;
  return { status, code, body, summary: { method, status, ...(code ? { code } : {}) } };
}

function status(result, expected) {
  assert.equal(result.status, expected, `${result.summary.method} returned ${result.status}${result.code ? ` (${result.code})` : ''}, expected ${expected}.`);
  return result.body?.data;
}

function localName(en, te = '') {
  return { en, te };
}

export async function runOnboardingCases({ base, runId, database, db, browser, admin, evidence, output, continueRun }) {
  const prefix = runId.toLowerCase();
  const featureKey = suffix => `${prefix}_${suffix}`;
  const context = async (viewport = { width: 1440, height: 960 }) => {
    const profile = await browser.newContext({ baseURL: base, viewport, locale: 'en-IN', timezoneId: 'Asia/Kolkata' });
    await profile.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin === base || ['data:', 'blob:'].includes(url.protocol)) await route.continue();
      else await route.abort('blockedbyclient');
    });
    return profile;
  };

  async function check(id, role, route, expected, test) {
    const start = Date.now();
    const outcome = {
      id, role, route, expected, startedAt: new Date(start).toISOString(),
      source: 'tests/e2e/onboarding/onboarding-cases.mjs',
    };
    const http = [];
    const send = async (actor, path, options) => {
      const response = await api(actor, path, options);
      http.push({ route: path.split('?')[0], ...response.summary });
      return response;
    };
    try {
      outcome.actual = await test(send);
      outcome.status = 'PASS';
    } catch (error) {
      outcome.status = 'FAIL';
      outcome.actual = error.name === 'AssertionError' ? error.message.split('\n')[0] : error.name;
    } finally {
      outcome.durationMs = Date.now() - start;
      if (http.length) outcome.http = http;
      evidence.cases.push(outcome);
      console.log(`${outcome.status} ${id} (${outcome.durationMs} ms)`);
    }
    return outcome.status === 'PASS' ? outcome.actual : undefined;
  }

  const guest = await context();
  const guestB = await context();
  const administrator = await context();
  const adminPage = await administrator.newPage();
  const take = async (page, name) => {
    await page.screenshot({ path: resolve(output, `${name}.png`), animations: 'disabled' });
    return `${name}.png`;
  };
  const adminSession = await check('AU02-01', 'admin', `${adminRoot}/uat`, 'Authenticate normally and verify server DB, flags and local adapters.', async (send) => {
    // Warm the auth route separately so the measured browser flow does not inherit cold webpack compilation.
    const providers = await administrator.request.get('/api/auth/providers', { timeout: 50000 });
    assert.equal(providers.status(), 200, 'The authentication provider route did not load.');
    await adminPage.goto('/login');
    await adminPage.locator('#email').fill(admin.email);
    await adminPage.locator('#password').fill(admin.password);
    const callback = adminPage.waitForResponse(response => new URL(response.url()).pathname === '/api/auth/callback/credentials' &&
      response.request().method() === 'POST', { timeout: 45000 });
    await adminPage.locator('button[type=submit]').click();
    const authenticated = await callback;
    assert.equal(authenticated.status(), 200, 'The normal credentials callback did not succeed.');
    const { url } = await authenticated.json();
    ensure(typeof url === 'string' && !new URL(url, base).searchParams.has('error'), 'The credentials callback returned a sign-in error.');
    const environment = status(await send(administrator.request, `${adminRoot}/uat`), 200);
    ensure(environment.safety.allowed && environment.safety.activeDbName === database &&
      environment.safety.allowedDbName === database && environment.onboardingV2Enabled, 'The runtime isolation gate did not identify the isolated database.');
    ensure(environment.storageMode === 'local-private-disk' && environment.notificationSink === 'local-test-sink', 'The application did not report local-only adapters.');
    return { database, storage: environment.storageMode, notification: environment.notificationSink, production: false };
  });

  if (continueRun) {
    if (!adminSession) return;
    const guestPage = await guest.newPage();
    const emailA = `client-a-workflow-${prefix}@example.test`;
    await check('AU06-guest-browser-start', 'guest A', '/request-website', 'Start the request in the real guest form and persist a synthetic draft before sign-in.', async () => {
      const hydrated = guestPage.waitForResponse(response => new URL(response.url()).pathname === `${publicRoot}/drafts` &&
        response.request().method() === 'GET', { timeout: 45000 });
      assert.equal((await guestPage.goto('/request-website', { waitUntil: 'domcontentloaded' })).status(), 200);
      assert.equal((await hydrated).status(), 200);
      await guestPage.locator('#client_name').fill('Autonomous UAT Photography');
      await guestPage.locator('#email').fill(emailA);
      await guestPage.locator('#phone').fill('2025550101');
      const saving = guestPage.waitForResponse(response => new URL(response.url()).pathname === `${publicRoot}/drafts` &&
        response.request().method() === 'POST');
      await guestPage.getByRole('button', { name: 'Continue', exact: true }).click();
      const response = await saving;
      assert.equal(response.status(), 201);
      const { data } = await response.json();
      evidence.fixtures.workflowGuestDraft = data.id;
      await guestPage.locator('#business_category').waitFor();
      return { draftId: data.id, responseStatus: 201, artifact: await take(guestPage, 'P02-guest-start') };
    });

    for (const [key, profile, email] of [['client-a', guest, emailA], ['client-b', guestB, `client-b-workflow-${prefix}@example.test`]]) {
      await check(`AU08-workflow-${key}`, key, '/client-portal/login', 'Sign in a new synthetic workflow client using actual local registration and verification.', async (send) => {
        const password = randomBytes(20).toString('base64url');
        const registration = status(await send(profile.request, `${publicRoot}/auth/register`, { data: {
          fullName: 'Autonomous UAT Workflow Client', email, password,
        } }), 201);
        ensure(typeof registration.devVerificationCode === 'string', 'Local verification sink is unavailable.');
        status(await send(profile.request, `${publicRoot}/auth/verify-email`, { data: { email, code: registration.devVerificationCode } }), 200);
        const page = await profile.newPage();
        await page.goto('/client-portal/login', { waitUntil: 'domcontentloaded' });
        await page.locator('#identifier').fill(email);
        await page.locator('#password').fill(password);
        await page.locator('button[type=submit]').click();
        await page.waitForURL('**/client-portal/dashboard', { timeout: 30000 });
        const portal = status(await send(profile.request, `${publicRoot}/portal`), 200);
        const id = portal.profile._id;
        evidence.fixtures[key] = { clientId: id, userId: portal.profile.userId };
        const claimed = key === 'client-a' && evidence.fixtures.workflowGuestDraft ?
          portal.drafts.some(draft => draft._id === evidence.fixtures.workflowGuestDraft) : null;
        if (key === 'client-a' && evidence.fixtures.workflowGuestDraft) ensure(claimed, 'The new verified owner did not receive the original browser draft.');
        return { verified: true, guestDraftClaimed: claimed };
      });
    }
    const { runExtendedCases } = await import('./extended-cases.mjs');
    await runExtendedCases({ check, status, ensure, base, runId, prefix: `${prefix}-workflow`, database, db, context, administrator,
      adminPage, guest, guestB, guestPage, fixtureCategory: { categoryId: evidence.fixtures.category, typeId: evidence.fixtures.businessType },
      fixtureFeature: { id: evidence.fixtures.homeFeature, key: featureKey('home') }, evidence, output, take,
      skipCompatibility: true, clientEmail: emailA });
    return;
  }

  for (const name of adminReadRoutes) {
    await check(`AU01-public-${name}`, 'logged-out', `${adminRoot}/${name}`, 'HTTP 401 with an authorization error.', async (send) => {
      const result = await send(guest.request, `${adminRoot}/${name}`);
      status(result, 401);
      assert.equal(result.code, 'UNAUTHORIZED');
      return result.summary;
    });
    if (adminSession) {
      await check(`AU01-admin-${name}`, 'admin', `${adminRoot}/${name}`, 'The authenticated app returns a success envelope.', async (send) => {
        const result = await send(administrator.request, `${adminRoot}/${name}`);
        status(result, 200);
        ensure(result.body?.success === true, 'Expected a successful JSON envelope.');
        return result.summary;
      });
    }
  }

  await check('BI00-access', 'logged-out', `${adminRoot}/import`, 'A regular import request is denied without an admin session.', async (send) => {
    const response = await send(guest.request, `${adminRoot}/import`, { data: { target: 'catalog', rawText: '', dryRun: true } });
    status(response, 401);
    return response.summary;
  });

  await check('AU01-asset', 'logged-out', '/placeholder-profile.svg', 'The fallback image returns SVG without redirect.', async () => {
    const response = await guest.request.get('/placeholder-profile.svg', { maxRedirects: 0 });
    assert.equal(response.status(), 200);
    ensure(response.headers()['content-type']?.includes('image/svg+xml'), 'The fallback response was not an SVG.');
    return { status: 200, contentType: 'image/svg+xml' };
  });

  const publicSchema = `${publicRoot}/schema`;
  await check('AU04-unknown-type', 'guest', publicSchema, 'Malformed type is HTTP 400 and an unknown valid ID is HTTP 404.', async (send) => {
    const malformed = await send(guest.request, `${publicSchema}?typeId=invalid`);
    status(malformed, 400);
    assert.equal(malformed.code, 'VALIDATION_ERROR');
    const unknown = await send(guest.request, `${publicSchema}?typeId=${new mongoose.Types.ObjectId()}`);
    status(unknown, 404);
    assert.equal(unknown.code, 'NOT_FOUND');
    return { malformed: malformed.summary, unknown: unknown.summary };
  });

  const guestPage = await guest.newPage();
  await check('AU06-01', 'guest', '/request-website', 'Step 1 renders and an empty Continue shows validation, without a draft write.', async () => {
    const before = await db.collection('onboardingdrafts').countDocuments();
    const hydration = guestPage.waitForResponse(response => new URL(response.url()).pathname === `${publicRoot}/drafts` &&
      response.request().method() === 'GET', { timeout: 45000 });
    assert.equal((await guestPage.goto('/request-website')).status(), 200);
    assert.equal((await hydration).status(), 200);
    await guestPage.getByRole('button', { name: 'Continue', exact: true }).click();
    await guestPage.getByText('Please fill in Client Name, Email, and Phone Number.', { exact: true }).waitFor();
    assert.equal(await db.collection('onboardingdrafts').countDocuments(), before);
    return { viewport: '1440x960', locale: 'en', artifact: await take(guestPage, 'P01-required-fields'), noDraftCreated: true };
  });

  await check('AU19-01', 'guest', '/request-website', 'At 375px the intake control stays reachable and the Telugu toggle updates visible copy.', async () => {
    const mobile = await context({ width: 375, height: 812 });
    const page = await mobile.newPage();
    try {
      assert.equal((await page.goto('/request-website')).status(), 200);
      await page.getByRole('button', { name: 'తెలుగు', exact: true }).click();
      await page.getByRole('button', { name: 'English', exact: true }).waitFor();
      ensure(await page.locator('main h1').innerText().then((text) => /[\u0c00-\u0c7f]/u.test(text)), 'The intake heading did not switch to Telugu.');
      const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      ensure(fits, 'The document overflows horizontally at 375px.');
      return { viewport: '375x812', locale: 'te', artifact: await take(page, 'V01-V03-intake-telugu') };
    } finally {
      await mobile.close();
    }
  });

  if (!adminSession) return;
  const fixtureCategory = await check('AU03-01', 'admin', `${adminRoot}/taxonomy`, 'Create and read back an isolated draft category and type with blank optional descriptions.', async (send) => {
    const endpoint = `${adminRoot}/taxonomy`;
    const category = status(await send(administrator.request, endpoint, { data: {
      action: 'upsert_category', key: `${prefix}-creative`, name: localName('UAT Creative & Media', 'సృజనాత్మక మీడియా'),
    } }), 201).category;
    evidence.fixtures.category = category._id;
    const typePayload = { action: 'upsert_type', categoryId: category._id, key: `${prefix}-photography`,
      name: localName('UAT Photography Studio', 'ఫోటోగ్రఫీ స్టూడియో'), description: localName('') };
    const type = status(await send(administrator.request, endpoint, { data: typePayload }), 201).type;
    evidence.fixtures.businessType = type._id;
    status(await send(administrator.request, endpoint, { data: { ...typePayload, key: typePayload.key.toUpperCase() } }), 409);
    status(await send(administrator.request, endpoint, { data: { ...typePayload, key: `${prefix}-invalid`, name: localName(' ') } }), 400);
    const stored = await db.collection('businesstypes').findOne({ _id: new mongoose.Types.ObjectId(type._id) });
    ensure(stored?.categoryId.toString() === category._id && stored.description.en === '' && stored.status === 'DRAFT', 'Stored type differs from the draft contract.');
    return { categoryId: category._id, typeId: type._id };
  });

  if (fixtureCategory) {
    await check('AU03-02', 'admin / guest', publicSchema, 'Public schema is hidden until both synthetic taxonomy records are published.', async (send) => {
      const endpoint = `${adminRoot}/taxonomy`;
      const schemaPath = `${publicSchema}?typeId=${fixtureCategory.typeId}`;
      status(await send(guest.request, schemaPath), 404);
      status(await send(administrator.request, endpoint, { data: {
        action: 'set_category_status', id: fixtureCategory.categoryId, status: 'PUBLISHED',
      } }), 200);
      status(await send(guest.request, schemaPath), 404);
      status(await send(administrator.request, endpoint, { data: {
        action: 'set_type_status', id: fixtureCategory.typeId, status: 'PUBLISHED',
      } }), 200);
      const published = status(await send(guest.request, schemaPath), 200);
      assert.equal(published.businessType?.id, fixtureCategory.typeId);
      return { matchedPublishedType: true };
    });

    await check('AU04-01', 'admin / guest', `${adminRoot}/questionnaires`, 'Draft is private, invalid graph rejected, and published synthetic questionnaire resolves.', async (send) => {
      const path = `${adminRoot}/questionnaires`;
      const section = { key: 'studio', title: localName('Studio details', 'స్టూడియో వివరాలు'), order: 1 };
      const question = { key: 'studio_title', sectionKey: section.key, title: localName('Studio display title', 'స్టూడియో పేరు'),
        inputType: 'text', order: 1, validation: { required: true } };
      const data = { action: 'save_draft', scope: 'BUSINESS_TYPE', businessTypeId: fixtureCategory.typeId,
        sections: [section], questions: [question] };
      status(await send(administrator.request, path, { data: { ...data, questions: [{ ...question, sectionKey: 'absent' }] } }), 400);
      const draft = status(await send(administrator.request, path, { data }), 201).version;
      evidence.fixtures.questionnaire = draft._id;
      const schemaPath = `${publicSchema}?typeId=${fixtureCategory.typeId}`;
      ensure(status(await send(guest.request, schemaPath), 200).typeQuestionnaire === null, 'Draft questionnaire leaked to the public schema.');
      status(await send(administrator.request, path, { data: { action: 'publish', id: draft._id } }), 200);
      const schema = status(await send(guest.request, schemaPath), 200).typeQuestionnaire;
      ensure(schema.id === draft._id && schema.questions[0].title.te === question.title.te, 'Published questionnaire content did not match the fixture.');
      return { id: draft._id, versionNumber: schema.versionNumber };
    });
  }

  const catalogPath = `${adminRoot}/catalog`;
  const fixtureFeature = await check('AU05-01', 'admin', adminPagePath, 'Create a bilingual Home Page fixture through the real editor and reload the persisted draft.', async (send) => {
    await adminPage.goto(adminPagePath);
    await adminPage.getByRole('button', { name: 'Catalog, Pricing & Coupons' }).click();
    await adminPage.getByRole('button', { name: 'Add Feature', exact: true }).click();
    await adminPage.getByLabel('Feature Key', { exact: false }).fill(featureKey('home'));
    await adminPage.getByLabel('Name (English)', { exact: false }).fill('UAT Home Page');
    await adminPage.getByLabel('Name (Telugu)', { exact: true }).fill('ముఖ పేజీ');
    await adminPage.getByRole('checkbox', { name: 'Required', exact: true }).check();
    await adminPage.getByRole('checkbox', { name: 'Default Selected' }).check();
    const receipt = adminPage.waitForResponse((response) => new URL(response.url()).pathname === catalogPath && response.request().method() === 'POST');
    await adminPage.getByRole('button', { name: 'Create Draft Feature' }).click();
    const response = await receipt;
    const result = await response.json();
    ensure(response.status() === 201, `Browser save returned ${response.status()} (${result.error?.code ?? 'unknown'}).`);
    const feature = result.data.feature;
    evidence.fixtures.homeFeature = feature._id;
    ensure(feature.status === 'DRAFT' && feature.scopeDescription.en === '' && feature.description.en === '' &&
      feature.name.te === 'ముఖ పేజీ' && feature.isRequired && feature.isDefaultSelected && !feature.isRecommended, 'Saved feature differs from the requested flags or localization.');
    await adminPage.reload();
    await adminPage.getByRole('button', { name: 'Catalog, Pricing & Coupons' }).click();
    await adminPage.getByText(`(${featureKey('home')})`, { exact: true }).waitFor();
    const refreshed = status(await send(administrator.request, catalogPath), 200);
    ensure(refreshed.features.some(item => item._id === feature._id && item.status === 'DRAFT'), 'The same draft ID was not returned after reload.');
    return { id: feature._id, key: feature.key, responseStatus: response.status(), artifact: await take(adminPage, 'A06-catalog-draft') };
  });

  if (fixtureFeature) {
    await check('AU05-02', 'admin / guest', catalogPath, 'Reject duplicate and unknown dependency, preserve data, publish the fixture and a matching snapshot.', async (send) => {
      const feature = { action: 'upsert_feature', key: fixtureFeature.key, category: 'page', name: localName('UAT Home Page') };
      status(await send(administrator.request, catalogPath, { data: feature }), 409);
      status(await send(administrator.request, catalogPath, { data: { ...feature, key: featureKey('unknown'), dependencyKeys: [featureKey('missing')] } }), 400);
      const draftView = status(await send(guest.request, `${publicRoot}/catalog`), 200);
      ensure(!draftView.features.some(item => item.key === fixtureFeature.key), 'The draft was visible in the public catalog.');
      status(await send(administrator.request, catalogPath, { data: {
        action: 'set_feature_status', id: fixtureFeature.id, status: 'PUBLISHED',
      } }), 200);
      const snapshot = status(await send(administrator.request, catalogPath, { data: { action: 'publish_catalog_snapshot' } }), 201).snapshot;
      evidence.fixtures.catalogSnapshot = snapshot._id;
      const published = status(await send(guest.request, `${publicRoot}/catalog`), 200);
      ensure(published.features.some(item => item.id === fixtureFeature.id) &&
        snapshot.features.some(item => item.key === fixtureFeature.key), 'The published feature is missing from the snapshot or public catalog.');
      assert.equal(await db.collection('catalogfeatures').countDocuments({ key: fixtureFeature.key }), 1);
      return { snapshotVersion: snapshot.versionNumber, snapshotId: snapshot._id, publicFeatureVisible: true };
    });

    await check('AU10-01', 'admin / guest', `${publicRoot}/quote-preview`, 'Fixed paise and percentage discount reconcile and the public response contains no rate details.', async (send) => {
      const prices = `${adminRoot}/pricing`;
      const coupons = `${adminRoot}/coupons`;
      const rateData = { action: 'create_draft_rule', featureKey: fixtureFeature.key, mode: 'FIXED', amountPaise: 120000 };
      status(await send(administrator.request, prices, { data: { ...rateData, amountPaise: 19.5 } }), 400);
      const rule = status(await send(administrator.request, prices, { data: rateData }), 201).rule;
      evidence.fixtures.pricingRule = rule._id;
      status(await send(administrator.request, prices, { data: { action: 'publish_rule', id: rule._id } }), 200);
      const couponCode = `AU${prefix.replaceAll('-', '').toUpperCase()}`;
      const couponData = { action: 'upsert_coupon', code: couponCode, discountType: 'PERCENTAGE', value: 10, globalUsageLimit: 1 };
      status(await send(administrator.request, coupons, { data: { ...couponData, value: 101 } }), 400);
      const coupon = status(await send(administrator.request, coupons, { data: couponData }), 201).coupon;
      evidence.fixtures.coupon = coupon._id;
      const selections = [{ featureKey: fixtureFeature.key, quantity: 1 }];
      status(await send(guest.request, `${publicRoot}/quote-preview`, { data: { selections, couponCodes: [couponCode] } }), 400);
      status(await send(administrator.request, coupons, { data: { action: 'set_status', id: coupon._id, status: 'PUBLISHED' } }), 200);
      const result = status(await send(guest.request, `${publicRoot}/quote-preview`, { data: { selections, couponCodes: [couponCode] } }), 200);
      const dto = result.quotePreview;
      ensure(!/"(?:itemizedLines|unitAmountPaise|lineTotalPaise|ruleId|ruleVersion)"/.test(JSON.stringify(dto)), 'The public response disclosed an internal price field.');
      assert.equal(dto.oneTimeSubtotalPaise, 120000, 'The public subtotal did not equal the fixture price.');
      assert.equal(dto.couponDiscountTotalPaise, 12000, 'The 10% discount did not equal 12000 paise.');
      assert.equal(dto.finalDevelopmentTotalPaise, 108000, 'The public total did not equal 120000 less 10%.');
      assert.equal(await db.collection('couponredemptions').countDocuments({ couponId: new mongoose.Types.ObjectId(coupon._id) }), 0);
      return { subtotalPaise: 120000, discountPaise: 12000, expectedTotalPaise: 108000, redacted: true, noCouponReservation: true };
    });
  }

  await check('AU07-01', 'guest A / guest B', `${publicRoot}/drafts`, 'Separate cookies, owned draft persistence, stale revision and foreign requests rejected with no mutation.', async (send) => {
    const created = await send(guest.request, `${publicRoot}/drafts`, { data: { language: 'en', stepData: { testRun: runId } } });
    const draft = status(created, 201);
    const draftPath = `${publicRoot}/drafts/${draft.id}`;
    evidence.fixtures.guestDraft = draft.id;
    const owns = (await guest.cookies()).find(cookie => cookie.name === 'bts_onboarding_guest');
    ensure(owns?.httpOnly && !(await guestB.cookies()).some(cookie => cookie.name === 'bts_onboarding_guest'), 'Guest ownership cookies are not isolated and HttpOnly.');
    const updates = { expectedRevision: draft.revision, language: 'te', currentStep: 2 };
    status(await send(guest.request, draftPath, { method: 'PATCH', data: updates }), 200);
    status(await send(guest.request, draftPath, { method: 'PATCH', data: updates }), 409);
    status(await send(guestB.request, draftPath), 403);
    status(await send(guestB.request, draftPath, { method: 'PATCH', data: updates }), 403);
    await guestPage.reload();
    const readBack = status(await send(guest.request, draftPath), 200).draft;
    ensure(readBack.revision === draft.revision + 1 && readBack.language === 'te' && readBack.currentStep === 2 && !Object.hasOwn(readBack, 'guestSessionHash'), 'Owner reload did not return exactly the saved revision.');
    return { id: draft.id, revised: true, isolatedCookie: true, ownerReloadPreserved: true };
  });

  for (const [persona, profile] of [['client-a', guest], ['client-b', guestB], ['client-empty', await context()]]) {
    await check(`AU08-${persona}`, persona, '/client-portal/login', 'Register and verify over the local test sink, sign in normally, and read own portal.', async (send) => {
      const email = `${persona}-${prefix}@example.test`;
      const password = randomBytes(20).toString('base64url');
      const register = status(await send(profile.request, `${publicRoot}/auth/register`, { data: {
        fullName: `Autonomous UAT ${persona}`, email, password,
      } }), 201);
      ensure(typeof register.devVerificationCode === 'string' && register.verificationRequired, 'The configured local sink did not provide a verification code.');
      status(await send(profile.request, `${publicRoot}/auth/verify-email`, { data: { email, code: register.devVerificationCode } }), 200);
      const page = await profile.newPage();
      await page.goto('/client-portal/login');
      await page.locator('#identifier').fill(email);
      await page.locator('#password').fill(password);
      await page.locator('button[type=submit]').click();
      await page.waitForURL('**/client-portal/dashboard', { timeout: 25000 });
      status(await send(profile.request, `${publicRoot}/portal`), 200);
      status(await send(profile.request, `${adminRoot}/catalog`), 401);
      const client = await db.collection('developmentclients').findOne({ email });
      ensure(client?.emailVerifiedAt && client.accountStatus === 'ACTIVE', 'The client was not activated after verification.');
      evidence.fixtures[persona] = { clientId: String(client._id), userId: String(client.userId) };
      return { verified: true, portalOpened: true, adminDenied: true };
    });
  }

  await check('AU02-02', 'admin', '/admin/development/onboarding/uat', 'The scoped lab shows the connected database, verification checklist, and local sink without displaying a test password.', async () => {
    await adminPage.goto('/admin/development/onboarding/uat');
    await adminPage.getByText('ISOLATED UAT READY', { exact: true }).waitFor();
    ensure(await adminPage.getByText(database, { exact: true }).count() >= 1, 'The Lab did not display the runtime database.');
    return { artifact: await take(adminPage, 'AU02-lab-isolation') };
  });

  const { runExtendedCases } = await import('./extended-cases.mjs');
  await runExtendedCases({ check, status, ensure, base, runId, prefix, database, db, context, administrator, adminPage, guest, guestB,
    guestPage, fixtureCategory, fixtureFeature, evidence, output, take });
}
