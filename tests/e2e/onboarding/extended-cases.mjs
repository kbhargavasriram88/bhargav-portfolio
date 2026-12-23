import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import mongoose from 'mongoose';

const adminRoot = '/api/admin/onboarding';
const publicRoot = '/api/onboarding';
const intake = '/request-website';

export async function runExtendedCases({ check, status, ensure, runId, prefix, db, context, administrator,
  adminPage, guest, guestB, guestPage, fixtureCategory, fixtureFeature, evidence, output, take,
  skipCompatibility = false, clientEmail = `client-a-${prefix}@example.test` }) {
  if (!skipCompatibility) {
    const compatibility = await context();
    const publicPage = await compatibility.newPage();
    for (const path of ['/', '/portfolio', '/video-editor', '/video-editor/client-portal/login', intake,
    '/portfolio/request-website', '/request-website/legacy', '/client-portal/login']) {
    await check(`AU20-${path.replaceAll('/', '-').slice(1) || 'root'}`, 'logged-out', path,
      'Public URL loads the real page without redirect to a different origin or a fatal browser error.', async () => {
        const pageErrors = [];
        const recordError = error => pageErrors.push(error.name);
        publicPage.on('pageerror', recordError);
        try {
          const response = await publicPage.goto(path, { waitUntil: 'domcontentloaded', timeout: 30000 });
          assert.equal(response?.status(), 200);
          ensure(await publicPage.title(), 'Expected a document title.');
          assert.equal(new URL(publicPage.url()).pathname, path);
          assert.equal(pageErrors.length, 0, 'Uncaught page errors were observed.');
          return { status: response.status(), viewport: '1440x960', locale: 'en-IN' };
        } finally {
          publicPage.off('pageerror', recordError);
        }
      });
    }
    await compatibility.close();
  } else {
    await check('AU08-workflow-session', 'verified client A', `${publicRoot}/portal`,
      'The sign-in issued a verified session and the original guest draft was claimed by the same browser.', async (send) => {
        const portal = status(await send(guest.request, `${publicRoot}/portal`), 200);
        ensure(portal.profile?.email === clientEmail, 'The verified session belongs to a different client.');
        evidence.fixtures['client-a'] = { clientId: portal.profile._id, userId: portal.profile.userId };
        const claimed = portal.drafts.some(draft => draft._id === evidence.fixtures.workflowGuestDraft);
        ensure(claimed, 'The portal did not list the claimed browser draft.');
        return { verified: true, guestDraftClaimed: true };
      });
  }

  await check('AU02-checklist', 'admin', `${adminRoot}/uat`, 'A run-scoped checklist entry persists and an unknown run has no reset authority.', async (send) => {
    const path = `${adminRoot}/uat`;
    const dry = await send(administrator.request, path, { data: { action: 'dry_run_reset', runId: `${runId}-unregistered` } });
    status(dry, 404);
    status(await send(administrator.request, path, { data: {
      action: 'update_checklist', runId, itemId: 'A06', status: 'NOT_RUN', note: 'Synthetic autonomous evidence recorded separately.',
    } }), 200);
    const result = status(await send(administrator.request, `${path}?runId=${runId}`), 200);
    ensure(result.checklist.some(entry => entry.itemId === 'A06' && entry.status === 'NOT_RUN'), 'The selected run did not retain its checklist entry.');
    return { unknownRun: dry.summary, runChecklistPersisted: true, noResetExecuted: true };
  });

  await check('AU21-rollback', 'test-owned database session', 'MongoDB replica-set transaction', 'An intentionally aborted write never becomes visible.', async () => {
    const session = db.client.startSession();
    const id = new mongoose.Types.ObjectId();
    const sentinel = db.collection('autonomousuattransactions');
    try {
      session.startTransaction();
      await sentinel.insertOne({ _id: id, runId, purpose: 'synthetic rollback sentinel' }, { session });
      await session.abortTransaction();
      assert.equal(await sentinel.countDocuments({ _id: id }), 0);
      return { rollbackObserved: true, committedSentinels: 0 };
    } finally {
      await session.endSession();
    }
  });

  await check('AU12-test-configuration', 'admin', `${adminRoot}/payment-config`, 'Store only a synthetic placeholder without a QR or account.', async (send) => {
    const path = `${adminRoot}/payment-config`;
    const created = status(await send(administrator.request, path, { data: {
      payeeLabel: 'TEST ONLY - synthetic payee', upiHandleOrAccountLabel: 'TEST ONLY - no account',
      instructionsEn: 'TEST ONLY. No money should be sent.', instructionsTe: 'పరీక్ష కోసం మాత్రమే.',
      isPlaceholderTestConfig: true, qrAssetId: null, enabled: true,
    } }), 201).config;
    evidence.fixtures.paymentConfig = created._id;
    const saved = status(await send(administrator.request, path), 200).configs[0];
    ensure(saved._id === created._id && saved.isPlaceholderTestConfig && !saved.qrAssetId, 'The saved configuration was not the safe test placeholder.');
    return { id: saved._id, active: saved.enabled, testOnly: true, qrAsset: false };
  });

  const importPath = `${adminRoot}/import`;
  if (fixtureCategory && fixtureFeature) {
    await check('AU05-edit-archive', 'admin / guest', `${adminRoot}/catalog`, 'Edit a separate dependent draft, publish and archive it, and preserve the earlier snapshot.', async (send) => {
      const path = `${adminRoot}/catalog`;
      const fields = { action: 'upsert_feature', key: `${prefix}_archivable`, category: 'page',
        name: { en: 'UAT Archivable Page', te: '' }, dependencyKeys: [fixtureFeature.key] };
      const child = status(await send(administrator.request, path, { data: fields }), 201).feature;
      evidence.fixtures.archivableFeature = child._id;
      const edited = status(await send(administrator.request, path, { data: {
        ...fields, id: child._id, description: { en: 'Synthetic revised description.', te: '' },
      } }), 200).feature;
      ensure(edited.description.en === 'Synthetic revised description.' && edited.dependencyKeys.includes(fixtureFeature.key), 'The saved dependency or edit was lost.');
      status(await send(administrator.request, path, { data: { action: 'set_feature_status', id: child._id, status: 'PUBLISHED' } }), 200);
      const previous = (await db.collection('catalogversions').findOne({}, { sort: { versionNumber: -1 } }))?.checksum;
      const snapshot = status(await send(administrator.request, path, { data: { action: 'publish_catalog_snapshot' } }), 201).snapshot;
      evidence.fixtures.archivableSnapshot = snapshot._id;
      status(await send(administrator.request, path, { data: { action: 'set_feature_status', id: child._id, status: 'ARCHIVED' } }), 200);
      const current = status(await send(guest.request, `${publicRoot}/catalog`), 200);
      ensure(!current.features.some(item => item.key === fields.key), 'Archived feature is still exposed in the public catalog.');
      const history = await db.collection('catalogversions').findOne({ _id: new mongoose.Types.ObjectId(snapshot._id) });
      ensure(history?.features.some(item => item.key === fields.key) && history.checksum === snapshot.checksum && previous !== snapshot.checksum,
        'Archived feature changed or vanished from the immutable publication snapshot.');
      return { edited: child._id, publicAfterArchive: false, publishedHistoryPreserved: true };
    });

    const draftKey = `${prefix}_import_page`;
    const imports = [
      { id: 'BI01', target: 'questionnaire', collection: 'questionnaireversions',
        csv: 'sectionKey,sectionTitleEn,key,titleEn,titleTe,inputType,required\nau_studio,Test Studio,services,Studio service?,స్టూడియో సేవలు?,text,false',
        businessTypeId: fixtureCategory.typeId },
      { id: 'BI02', target: 'taxonomy', collection: 'businesscategories',
        csv: `kind,key,categoryKey,nameEn,nameTe,descriptionEn,sortOrder\ncategory,${prefix}-import,,UAT Import,పరీక్ష,,1\ntype,${prefix}-import-type,${prefix}-import,UAT Type,రకం,,1` },
      { id: 'BI03', target: 'catalog', collection: 'catalogfeatures',
        csv: `key,category,billingGroup,nameEn,nameTe,descriptionEn,isRequired,isRecommended,dependencyKeys\n${draftKey},page,ONE_TIME_DEVELOPMENT,UAT Import Page,పరీక్ష పేజీ,,false,false,` },
      { id: 'BI04', target: 'pricing', collection: 'pricingruleversions',
        csv: `featureKey,mode,scope,businessTypeKey,tierKey,amountInr,recurringPeriod,discountEligible\n${fixtureFeature.key},FIXED,GLOBAL,,,9.25,NONE,true` },
    ];
    for (const sample of imports) {
      await check(`${sample.id}-CSV`, 'admin', importPath, 'Multipart CSV parses without writes, then commits only isolated drafts.', async (send) => {
        const buffer = Buffer.from(sample.csv, 'utf8');
        const name = `${runId}-${sample.target}.csv`;
        await writeFile(resolve(output, name), buffer);
        const collection = db.collection(sample.collection);
        const before = await collection.countDocuments();
        const multipart = {
          target: sample.target, ...(sample.businessTypeId ? { businessTypeId: sample.businessTypeId } : {}),
          file: { name, mimeType: 'text/csv', buffer },
        };
        const preview = status(await send(administrator.request, importPath, { multipart: { ...multipart, dryRun: 'true' } }), 200);
        ensure(preview.dryRun && preview.parsed?.ok, 'The synthetic CSV preview did not validate.');
        assert.equal(await collection.countDocuments(), before, 'The preview wrote to the database.');
        const committed = await send(administrator.request, importPath, { multipart: { ...multipart, dryRun: 'false' } });
        ensure([200, 201].includes(committed.status) && committed.body?.success, `Import returned ${committed.status} (${committed.code ?? 'unknown'}).`);
        assert.equal(await collection.countDocuments(), before + 1, 'Expected exactly one target record to be added.');
        const stored = await collection.findOne({}, { sort: { _id: -1 } });
        assert.equal(stored?.status, 'DRAFT');
        if (sample.target === 'pricing') assert.equal(stored?.amountPaise, 925);
        evidence.fixtures[`${sample.id}-csv`] = { collection: sample.collection, id: String(stored._id) };
        return { format: 'CSV', fixture: name, previewWriteCount: 0, committed: committed.body.data.committed };
      });
    }

    await check('BI03-UI', 'admin', '/admin/development/onboarding', 'Download the current catalog sample and preview a synthetic CSV through the real file control without writes.', async () => {
      await adminPage.goto('/admin/development/onboarding');
      await adminPage.getByRole('button', { name: 'Bulk Import (PDF / File)', exact: true }).click();
      await adminPage.getByLabel('Import target').selectOption('catalog');
      const pending = adminPage.waitForEvent('download');
      await adminPage.getByRole('button', { name: 'Download Sample CSV' }).click();
      const download = await pending;
      assert.equal(download.suggestedFilename(), 'sample-catalog.csv');
      const samplePath = resolve(output, 'downloaded-catalog-sample.csv');
      await download.saveAs(samplePath);
      const [header] = (await readFile(samplePath, 'utf8')).split(/\r?\n/);
      const buffer = Buffer.from(`${header}\n${prefix}_upload,page,ONE_TIME_DEVELOPMENT,UAT Upload,పరీక్ష,,false,false,`);
      const before = await db.collection('catalogfeatures').countDocuments();
      await adminPage.locator('#bulk-import-file').setInputFiles({ name: 'uat-upload.csv', mimeType: 'text/csv', buffer });
      const response = adminPage.waitForResponse(r => new URL(r.url()).pathname === importPath && r.request().method() === 'POST');
      await adminPage.getByRole('button', { name: 'Preview & Validate' }).click();
      const preview = await response;
      assert.equal(preview.status(), 200);
      await adminPage.getByText('Parsed Preview (CSV)', { exact: true }).waitFor();
      assert.equal(await db.collection('catalogfeatures').countDocuments(), before);
      return { sample: 'downloaded-catalog-sample.csv', artifact: await take(adminPage, 'BI03-catalog-preview'), previewWriteCount: 0 };
    });
  }

  if (!fixtureCategory || !fixtureFeature || !evidence.fixtures['client-a']) return;
  let submitted = await check('AU06-02', 'verified client A', intake, 'Complete the real intake through submission and verify the saved request record.', async (send) => {
    await guestPage.goto(intake, { waitUntil: 'domcontentloaded' });
    const back = guestPage.getByRole('button', { name: 'Back', exact: true });
    // The existing guest fixture intentionally saved in Telugu. Re-enter in English for the workflow assertions.
    const english = guestPage.getByRole('button', { name: 'English', exact: true });
    const localization = await Promise.race([
      english.waitFor({ timeout: 6000 }).then(() => 'te').catch(() => false),
      guestPage.getByRole('button', { name: 'తెలుగు', exact: true }).waitFor({ timeout: 6000 }).then(() => 'en').catch(() => false),
    ]);
    if (localization === 'te') await english.click();
    if (!(await guestPage.locator('#client_name').isVisible()) && await back.isVisible()) await back.click();
    await guestPage.locator('#client_name').fill('Autonomous UAT Photography');
    await guestPage.locator('#email').fill(clientEmail);
    await guestPage.locator('#phone').fill('2025550101');
    const next = guestPage.getByRole('button', { name: 'Continue', exact: true });
    await next.click();
    await guestPage.locator('#business_category').selectOption(fixtureCategory.categoryId);
    await guestPage.locator('#business_type').selectOption(fixtureCategory.typeId);
    await guestPage.locator('#business_name').fill('UAT Photography Studio');
    await next.click();
    const studio = guestPage.getByLabel('Studio display title', { exact: false });
    await studio.fill('UAT Studio');
    await next.click();
    await guestPage.getByText('UAT Home Page', { exact: true }).first().waitFor();
    const featureCapture = await take(guestPage, 'P04-published-run-feature');
    await next.click();
    await guestPage.locator('#start_date').waitFor();
    await next.click();
    const submit = guestPage.getByRole('button', { name: 'Submit Requirements', exact: true });
    await submit.waitFor();
    const request = guestPage.waitForResponse(response => /\/api\/onboarding\/requests\/[^/]+\/submit$/.test(new URL(response.url()).pathname) &&
      response.request().method() === 'POST');
    await submit.click();
    const response = await request;
    assert.equal(response.status(), 201, `Submission returned ${response.status()}.`);
    const { data } = await response.json();
    const saved = await db.collection('websiterequests').findOne({ _id: new mongoose.Types.ObjectId(data.requestId) });
    ensure(saved?.clientId.toString() === evidence.fixtures['client-a'].clientId && saved.currentRequestVersionId, 'The request does not have the expected owner or immutable version.');
    evidence.fixtures.websiteRequest = data.requestId;
    const portal = status(await send(guest.request, `${publicRoot}/portal`), 200);
    ensure(portal.requests?.some(item => String(item._id) === String(data.requestId)), 'The submitted request is not in the authenticated portal.');
    return { id: data.requestId, status: response.status(), artifacts: [featureCapture, await take(guestPage, 'P07-submission')] };
  });

  if (!submitted) {
    submitted = await check('AU11-api-precondition', 'verified client A', `${publicRoot}/requests/[id]/submit`,
      'Independently exercise authorized request submission over the real API for downstream tests.', async (send) => {
        const draft = status(await send(guest.request, `${publicRoot}/drafts`, { data: {
          categoryId: fixtureCategory.categoryId, businessTypeId: fixtureCategory.typeId,
          stepData: { client_name: 'Autonomous UAT Client A', business_name: 'Synthetic photography', phone: '2025550101' },
          answers: { studio_title: 'UAT Studio' },
        } }), 201);
        evidence.fixtures.apiFallbackDraft = draft.id;
        status(await send(guest.request, `${publicRoot}/drafts/${draft.id}`, { method: 'PATCH', data: {
          expectedRevision: draft.revision, currentStep: 6, questionnaireVersionId: evidence.fixtures.questionnaire,
          catalogVersionId: evidence.fixtures.catalogSnapshot, selectedFeatures: [{ featureKey: fixtureFeature.key, quantity: 1 }],
        } }), 200);
        const path = `${publicRoot}/requests/${draft.id}/submit`;
        const options = { data: {}, headers: { 'idempotency-key': `${runId}-submit-api` } };
        const result = status(await send(guest.request, path, options), 201);
        const stored = await db.collection('websiterequests').findOne({ _id: new mongoose.Types.ObjectId(result.requestId) });
        ensure(stored?.clientId.toString() === evidence.fixtures['client-a'].clientId && stored.currentRequestVersionId,
          'API submission omitted its owner or immutable version.');
        evidence.fixtures.apiFallbackRequest = result.requestId;
        return { id: result.requestId, submittedOverApi: true, browserJourneyCovered: false };
      });
  }
  if (!submitted) return;
  const quote = await check('AU11-issue-accept', 'admin / verified clients A and B', `${adminRoot}/quotes`, 'Issue a synthetic quote, gate payment information, and allow only the owner to accept.', async (send) => {
    const issued = status(await send(administrator.request, `${adminRoot}/quotes`, { data: {
      requestId: submitted.id, selections: [{ featureKey: fixtureFeature.key, quantity: 1 }],
      termsVersion: 'uat-test-only', termsSummary: 'Synthetic test only. No binding agreement and no payment.',
    } }), 201).quoteVersion;
    evidence.fixtures.quote = issued._id;
    const quotePath = `${publicRoot}/quotes/versions/${issued._id}`;
    const gate = await send(guest.request, `${quotePath}/payment-instructions`);
    ensure([400, 403, 409].includes(gate.status), 'Unaccepted quote exposed payment instructions.');
    const declaration = { scopeReviewed: true, termsAccepted: true, advanceAcknowledged: true, typedName: 'Autonomous UAT Client A' };
    status(await send(guestB.request, `${quotePath}/accept`, { data: declaration }), 403);
    status(await send(guest.request, `${quotePath}/accept`, { data: { ...declaration, termsAccepted: false } }), 400);
    status(await send(guest.request, `${quotePath}/accept`, { data: declaration, headers: { 'idempotency-key': `${runId}-accept` } }), 200);
    const persisted = await db.collection('quoteversions').findOne({ _id: new mongoose.Types.ObjectId(issued._id) });
    assert.equal(persisted?.state, 'ACCEPTED');
    const instructions = await send(guest.request, `${quotePath}/payment-instructions`);
    status(instructions, 200);
    return { id: issued._id, accepted: true, preAcceptanceStatus: gate.status, postAcceptanceStatus: instructions.status,
      advance: persisted.pricingSnapshot?.advanceDuePaise };
  });

  if (!quote?.advance) return;
  await check('AU09-visibility', 'admin / verified clients A and B', `${publicRoot}/portal`, 'Own line items are redacted until approval and hidden again after revocation.', async (send) => {
    const requestPath = `${publicRoot}/requests/${submitted.id}/disclosure`;
    const adminPath = `${adminRoot}/disclosures`;
    const readVisibility = async (actor) => {
      const portal = status(await send(actor, `${publicRoot}/portal`), 200);
      return portal.quoteVersions.find(item => item.id === quote.id)?.pricing;
    };
    const initial = await readVisibility(guest.request);
    ensure(initial?.visibilityMode === 'CATEGORY_SUMMARY_ONLY' && !initial.itemizedLines, 'The initial portal pricing was not redacted.');
    const requested = await send(guest.request, requestPath, { data: { reason: 'Synthetic UAT disclosure review' } });
    ensure([200, 201].includes(requested.status), `Disclosure request returned ${requested.status}.`);
    status(await send(guestB.request, requestPath), 403);
    const disclosure = await db.collection('pricingdisclosures').findOne({ requestId: new mongoose.Types.ObjectId(submitted.id) });
    ensure(disclosure?.state === 'PENDING', 'The disclosure did not persist in pending state.');
    evidence.fixtures.disclosure = String(disclosure._id);
    status(await send(administrator.request, adminPath, { data: { id: String(disclosure._id), decision: 'APPROVED', adminNote: 'Synthetic review approval' } }), 200);
    const approved = await readVisibility(guest.request);
    ensure(approved?.visibilityMode === 'ITEMIZED' && approved.itemizedLines?.length > 0 && !approved.itemizedLines[0].ruleId,
      'The approved owner did not receive the intended redacted itemized DTO.');
    assert.equal(await readVisibility(guestB.request), undefined);
    status(await send(administrator.request, adminPath, { data: { id: String(disclosure._id), decision: 'REVOKED', adminNote: 'End synthetic review' } }), 200);
    ensure(!(await readVisibility(guest.request))?.itemizedLines, 'Revocation did not reapply redaction.');
    return { approvedOwnerReceivedItemization: true, unrelatedClientReceivedNone: true, revocationRedacted: true };
  });

  const proof = await check('AU12-asset-ownership', 'verified clients A and B', `${publicRoot}/payments`, 'Store a synthetic proof privately, reject a normal foreign read, and leave it pending review.', async (send) => {
    const path = `${publicRoot}/payments/${quote.id}/evidence`;
    const buffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aA1sAAAAASUVORK5CYII=', 'base64');
    const payload = { multipart: { proofFile: { name: 'synthetic-proof.png', mimeType: 'image/png', buffer },
      transactionReference: `TEST-NO-FUNDS-${runId}`, reportedAmountPaise: String(quote.advance), method: 'OTHER' } };
    const result = await send(guest.request, path, payload);
    status(result, 201);
    const evidenceRow = await db.collection('paymentevidences').findOne({ quoteVersionId: new mongoose.Types.ObjectId(quote.id) });
    ensure(evidenceRow?.proofAssetId && evidenceRow.state !== 'VERIFIED', 'The proof failed to persist in an unverified state.');
    const assetPath = `${publicRoot}/assets/${evidenceRow.proofAssetId}`;
    const denied = await send(guestB.request, assetPath);
    ensure([403, 404].includes(denied.status), 'The unrelated client could read the proof.');
    const allowed = await guest.request.get(assetPath);
    assert.equal(allowed.status(), 200);
    ensure(allowed.headers()['cache-control']?.includes('no-store'), 'Private evidence is missing no-store cache controls.');
    evidence.fixtures.proof = { id: String(evidenceRow._id), assetId: String(evidenceRow.proofAssetId) };
    return { id: String(evidenceRow._id), expectedNoFunds: true, proofState: evidenceRow.state, sameClientStatus: allowed.status(), otherClientStatus: denied.status };
  });

  if (!proof) return;
  const documentPath = `${adminRoot}/documents`;
  const generate = { action: 'generate_draft', requestId: submitted.id, quoteVersionId: quote.id,
    templateKey: 'COMPACT_PROPOSAL', language: 'bilingual', agencyName: 'TEST ONLY UAT Workshop', agencyRepresentative: 'Synthetic Representative' };
  await check('AU14-before-advance', 'admin', documentPath, 'The pending synthetic proof cannot authorize document generation.', async (send) => {
    const response = await send(administrator.request, documentPath, { data: generate });
    ensure([400, 403, 409].includes(response.status), `Pending evidence produced document status ${response.status}.`);
    assert.equal(await db.collection('documentversions').countDocuments({ requestId: new mongoose.Types.ObjectId(submitted.id) }), 0);
    return response.summary;
  });

  const verified = await check('AU13-verified-receipt', 'admin', `${adminRoot}/payments`, 'Verifying the synthetic proof twice issues one receipt for the exact advance.', async (send) => {
    const payment = { action: 'verify', evidenceId: proof.id, verifiedAmountPaise: quote.advance,
      verifiedBankReference: `TEST-NO-FUNDS-${runId}`, decisionReason: 'Synthetic verification only' };
    const paymentPath = `${adminRoot}/payments`;
    status(await send(administrator.request, paymentPath, { data: payment }), 200);
    status(await send(administrator.request, paymentPath, { data: payment }), 200);
    const receipts = await db.collection('receipts').find({ paymentEvidenceId: new mongoose.Types.ObjectId(proof.id) }).toArray();
    assert.equal(receipts.length, 1, 'A repeat verification did not yield exactly one receipt.');
    evidence.fixtures.receipt = String(receipts[0]._id);
    return { receiptId: String(receipts[0]._id), receipts: receipts.length, testAmountPaise: quote.advance };
  });

  if (!verified) return;
  const released = await check('AU14-release', 'admin / verified clients A and B', documentPath, 'Publish an explicit placeholder template and release a private bilingual test PDF to the owner.', async (send) => {
    const templates = `${adminRoot}/document-templates`;
    status(await send(administrator.request, templates, { data: { action: 'seed_default_templates' } }), 200);
    const template = await db.collection('documenttemplateversions').findOne({ templateKey: generate.templateKey });
    ensure(template?.isPlaceholderTerms && template.status === 'DRAFT', 'A newly seeded placeholder template was not available.');
    evidence.fixtures.documentTemplate = String(template._id);
    status(await send(administrator.request, templates, { data: { action: 'publish', id: String(template._id) } }), 200);
    const document = status(await send(administrator.request, documentPath, { data: generate, timeout: 60000 }), 201);
    evidence.fixtures.documentVersion = document.version._id;
    evidence.fixtures.projectDocument = document.document._id;
    const download = `${publicRoot}/documents/versions/${document.version._id}/download`;
    const blocked = await send(guest.request, download);
    ensure([403, 404, 409].includes(blocked.status), 'The unreleased document was downloadable.');
    status(await send(administrator.request, documentPath, { data: { action: 'publish_version', documentVersionId: document.version._id } }), 200);
    const foreign = await send(guestB.request, download);
    ensure([403, 404].includes(foreign.status), 'The unrelated client could read the released test PDF.');
    const authorized = await guest.request.get(download);
    assert.equal(authorized.status(), 200);
    const buffer = await authorized.body();
    ensure(buffer.subarray(0, 5).toString() === '%PDF-' && buffer.length > 10000 &&
      authorized.headers()['cache-control']?.includes('no-store'), 'The released file was not a protected test PDF.');
    return { id: document.version._id, projectDocumentId: document.document._id, contentHash: document.version.contentHash,
      validatedPdfBytes: buffer.length, foreignStatus: foreign.status };
  });

  if (!released) return;
  await check('AU15-activation', 'verified client A', `${publicRoot}/documents/versions/[versionId]/approve`,
    'An explicit synthetic approval activates exactly one project with milestones, including after an idempotent retry.', async (send) => {
      const filter = { requestId: new mongoose.Types.ObjectId(submitted.id) };
      assert.equal(await db.collection('developmentprojects').countDocuments(filter), 0);
      const url = `${publicRoot}/documents/versions/${released.id}/approve`;
      const data = { typedName: 'Synthetic UAT Client A', consentChecked: true, expectedContentHash: released.contentHash };
      const options = { data, headers: { 'idempotency-key': `${runId}-approve` } };
      status(await send(guest.request, url, { data: { ...data, consentChecked: false } }), 400);
      status(await send(guest.request, url, options), 200);
      status(await send(guest.request, url, options), 200);
      const active = await db.collection('developmentprojects').find(filter).toArray();
      assert.equal(active.length, 1, 'Approval and retry did not yield exactly one project.');
      const milestones = await db.collection('projectmilestones').countDocuments({ projectId: active[0]._id });
      ensure(milestones > 0 && String(active[0].clientId) === evidence.fixtures['client-a'].clientId, 'Activation omitted the client owner or default milestones.');
      evidence.fixtures.project = String(active[0]._id);
      return { projectId: String(active[0]._id), projectCount: active.length, milestones };
    });
}
