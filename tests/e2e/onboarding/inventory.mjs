import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import mongoose from 'mongoose';

const [runId, phase] = process.argv.slice(2);
if (!/^AU-\d{8}-[a-z0-9]+$/i.test(runId ?? '') || !['before', 'after', 'fixtures', 'audit'].includes(phase)) {
  throw new Error('Use an AU-YYYYMMDD-suffix run ID and before, after, fixtures, or audit.');
}

const dbName = 'portfolio_uat';
const uri = process.env.MONGODB_URI;
if (!uri || new URL(uri).pathname !== `/${dbName}` || process.env.ONBOARDING_UAT_ALLOWED_DB !== dbName ||
    process.env.ONBOARDING_UAT_ENABLED !== 'true' || process.env.ONBOARDING_V2_ENABLED !== 'true') {
  throw new Error('Inventory requires the explicitly allowlisted portfolio_uat configuration.');
}

const output = resolve('artifacts', 'onboarding-uat', runId);
const { MongoClient, BSON } = mongoose.mongo;
const target = new URL(uri);
if (phase === 'fixtures') {
  const results = JSON.parse(await readFile(resolve(output, 'live-cases.json'), 'utf8'));
  if (results.runId !== runId || results.environment.database !== 'portfolio_uat_autonomous' ||
      !results.cases.some(({ id, status }) => id === 'AU00-ENVIRONMENT' && status === 'PASS')) {
    throw new Error('A matching isolated run baseline is required to inventory synthetic fixtures.');
  }
  target.pathname = '/portfolio_uat_autonomous';
}
const expectedName = target.pathname.slice(1);
const client = new MongoClient(target.toString(), { serverSelectionTimeoutMS: 8000 });
try {
  await client.connect();
  const db = client.db();
  if (db.databaseName !== expectedName) throw new Error('Connected database does not match inventory target.');
  if (phase === 'audit') {
    const before = JSON.parse(await readFile(resolve(output, 'owner-inventory-before.json'), 'utf8'));
    const after = JSON.parse(await readFile(resolve(output, 'owner-inventory-after.json'), 'utf8'));
    if (before.database !== dbName || after.database !== dbName) throw new Error('Audit requires matching original-database inventories.');
    const projections = {
      onboardingactivityevents: { action: 1, actorRole: 1, entityType: 1, createdAt: 1, occurredAt: 1 },
      paymentconfigversions: { versionNumber: 1, isPlaceholderTestConfig: 1, enabled: 1, createdAt: 1, updatedAt: 1 },
      onboardingdrafts: { ownerType: 1, status: 1, revision: 1, lastSavedAt: 1, updatedAt: 1 },
    };
    const changes = {};
    for (const [name, projection] of Object.entries(projections)) {
      const old = before.collections[name] ?? {};
      const current = after.collections[name] ?? {};
      const ids = Object.keys(current).filter(id => old[id] !== current[id]).map(id => new mongoose.Types.ObjectId(id));
      changes[name] = await db.collection(name).find({ _id: { $in: ids } }, { projection: { ...projection, _id: 0 } }).toArray();
    }
    const audit = { database: dbName, baselineAt: before.capturedAt, comparedAt: after.capturedAt, changes };
    await writeFile(resolve(output, 'owner-drift-audit.json'), JSON.stringify(audit, null, 2), { flag: 'wx' });
    console.log(JSON.stringify(audit));
    await client.close();
    process.exit(0);
  }
  const topologyInfo = await db.command({ hello: 1 });
  const collections = {};
  const collectionNames = (await db.listCollections({ type: 'collection' }, { nameOnly: true }).toArray())
    .map((collection) => collection.name).sort();
  for (const name of collectionNames) {
    const records = {};
    for await (const document of db.collection(name).find({}).sort({ _id: 1 })) {
      records[String(document._id)] = createHash('sha256').update(BSON.serialize(document)).digest('hex');
    }
    collections[name] = records;
  }

  const inventory = {
    database: db.databaseName,
    replicaSet: Boolean(topologyInfo.setName),
    capturedAt: new Date().toISOString(),
    collections,
  };
  await mkdir(output, { recursive: true });
  await writeFile(resolve(output, `owner-inventory-${phase}.json`), JSON.stringify(inventory, null, 2), { flag: 'wx' });

  const counts = Object.fromEntries(Object.entries(collections).map(([name, records]) => [name, Object.keys(records).length]));
  const summary = { database: inventory.database, replicaSet: inventory.replicaSet, phase, counts };
  if (phase === 'fixtures') {
    const records = Object.fromEntries(Object.entries(collections).map(([name, documents]) => [name, Object.keys(documents)]));
    await writeFile(resolve(output, 'fixture-cleanup-dry-run.json'), JSON.stringify({
      runId, database: inventory.database, mode: 'read-only dry run', candidateIdsByCollection: records, counts,
    }, null, 2), { flag: 'wx' });
  }
  if (phase === 'after') {
    const before = JSON.parse(await readFile(resolve(output, 'owner-inventory-before.json'), 'utf8'));
    if (before.database !== inventory.database) throw new Error('Inventory snapshots target different databases.');
    const drift = {};
    for (const name of new Set([...Object.keys(before.collections), ...Object.keys(collections)])) {
      const oldRecords = before.collections[name] ?? {};
      const newRecords = collections[name] ?? {};
      const missing = Object.keys(oldRecords).filter((id) => !Object.hasOwn(newRecords, id)).length;
      const changed = Object.keys(oldRecords).filter((id) => Object.hasOwn(newRecords, id) && oldRecords[id] !== newRecords[id]).length;
      const added = Object.keys(newRecords).filter((id) => !Object.hasOwn(oldRecords, id)).length;
      if (missing || changed || added) drift[name] = { missing, changed, added };
    }
    summary.drift = drift;
    if (Object.keys(drift).length) process.exitCode = 1;
  }
  console.log(JSON.stringify(summary));
} catch (error) {
  console.error('Inventory failed.', { name: error.name, code: error.code ?? error.codeName ?? null });
  process.exitCode = 1;
} finally {
  await client.close();
}
