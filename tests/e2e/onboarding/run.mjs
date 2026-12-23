import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { chromium } from 'playwright-core';
import { runOnboardingCases } from './onboarding-cases.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const database = 'portfolio_uat_autonomous';
const host = '127.0.0.1';
const port = 3100;
const base = `http://${host}:${port}`;
const runId = process.argv[2];
const resume = process.argv[3] === '--resume';
const continueRun = process.argv[3] === '--continue';
const output = resolve(root, 'artifacts', 'onboarding-uat', runId ?? '');
const workspace = resolve(root, '.next', 'autonomous-uat', runId ?? '');
const evidenceFile = resume ? `live-cases-retest-${Date.now()}.json` : continueRun ? 'live-continuation.json' : 'live-cases.json';

assert.match(runId ?? '', /^AU-\d{8}-[a-z0-9]+$/i, 'Supply a fresh AU-YYYYMMDD-suffix run ID.');
assert.ok(!process.argv[3] || resume || continueRun, 'Supported modes are initial, --resume, and --continue.');
assert.equal(execFileSync('git', ['branch', '--show-current'], { cwd: root, encoding: 'utf8' }).trim(),
  'feat/dynamic-client-onboarding');
assert.equal(process.env.ONBOARDING_UAT_ALLOWED_DB, 'portfolio_uat');
assert.equal(process.env.ONBOARDING_UAT_ENABLED, 'true');
assert.equal(process.env.ONBOARDING_V2_ENABLED, 'true');
assert.ok(process.env.MONGODB_URI, 'The approved source connection must be configured.');
const connection = new URL(process.env.MONGODB_URI);
assert.equal(connection.pathname, '/portfolio_uat', 'The source connection must target portfolio_uat.');
connection.pathname = `/${database}`;

// The test process gets a clean environment and a separate project directory with no dotenv files.
const childEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(systemroot|windir|path|pathext|comspec|temp|tmp|userprofile|appdata|localappdata|number_of_processors|processor_architecture)$/i.test(key)));
Object.assign(childEnv, {
  MONGODB_URI: connection.toString(),
  NEXTAUTH_SECRET: randomBytes(32).toString('hex'),
  NEXTAUTH_URL: base,
  NEXT_TELEMETRY_DISABLED: '1',
  ONBOARDING_UAT_ENABLED: 'true',
  ONBOARDING_UAT_ALLOWED_DB: database,
  ONBOARDING_V2_ENABLED: 'true',
});

const mongo = new mongoose.mongo.MongoClient(connection.toString(), { serverSelectionTimeoutMS: 10000 });
const evidence = { runId, environment: { origin: base, database, branch: 'feat/dynamic-client-onboarding' }, cases: [], fixtures: {} };
let dev;
let browser;

function record(action, expected, actual, status) {
  evidence.cases.push({ id: 'AU00-ENVIRONMENT', action, expected, actual, status, observedAt: new Date().toISOString() });
}

try {
  await mkdir(output, { recursive: true });
  const unrelatedServer = await fetch(`${base}/login`, { redirect: 'manual', signal: AbortSignal.timeout(2500) }).catch((error) => {
    if (error.cause?.code !== 'ECONNREFUSED') throw error;
    return null;
  });
  assert.equal(unrelatedServer, null, 'Port 3100 is already in use.');

  await mongo.connect();
  const db = mongo.db();
  assert.equal(db.databaseName, database);
  const namespaces = await db.listCollections({}, { nameOnly: true }).toArray();
  if (continueRun) {
    const priorFiles = (await readdir(output)).filter(name => /^live-cases-retest-\d+\.json$/.test(name)).sort().reverse();
    for (const file of priorFiles) {
      const prior = JSON.parse(await readFile(resolve(output, file), 'utf8'));
      if (prior.runId === runId && prior.environment.database === database &&
          prior.cases.some(({ id, status }) => id === 'AU02-01' && status === 'PASS') && prior.fixtures.homeFeature) {
        evidence.fixtures = prior.fixtures;
        evidence.environment.continuedFrom = file;
        break;
      }
    }
    assert.ok(evidence.environment.continuedFrom, 'Continuation requires evidence of this run and its authenticated fixtures.');
    const marker = await db.collection('catalogfeatures').findOne({ _id: new mongoose.Types.ObjectId(evidence.fixtures.homeFeature) });
    assert.equal(marker?.key, `${runId.toLowerCase()}_home`, 'The database no longer matches the recorded test fixture.');
    evidence.fixtures.previousClients = Object.fromEntries(Object.entries(evidence.fixtures).filter(([name]) => name.startsWith('client-')));
  } else if (resume) {
    const first = JSON.parse(await readFile(resolve(output, 'live-cases.json'), 'utf8'));
    ensureResume(first);
    const originalAdmin = await db.collection('users').findOne({ _id: new mongoose.Types.ObjectId(first.fixtures.admin.userId) });
    assert.equal(originalAdmin?.email, `admin-${runId.toLowerCase()}@example.test`, 'The bootstrap marker does not match this run.');
    assert.equal(await db.collection('users').countDocuments(), 1, 'Resume is limited to a failed bootstrap with no other users.');
    for (const { name } of namespaces.filter(({ name }) => !['users', 'settings'].includes(name))) {
      assert.equal(await db.collection(name).countDocuments(), 0, `Resume requires empty ${name}.`);
    }
    // This namespace was verified empty before the first attempt. Developer layout reads can initialize settings.
    // Retain those documents and identify them in the manifest, without rewriting the shared settings.
    const testSettings = await db.collection('settings').find({}, { projection: { _id: 1 } }).toArray();
    evidence.fixtures.initializedSettings = testSettings.map(({ _id }) => String(_id));
    evidence.fixtures.originalAdmin = first.fixtures.admin;
  } else {
    assert.equal(namespaces.length, 0, 'The authorized database must be empty before this run bootstraps data.');
  }
  const hello = await db.command({ hello: 1 });
  evidence.environment.replicaSet = Boolean(hello.setName);
  record('Check approved database', 'The approved empty namespace or its recorded autonomous run', { database, collectionCount: namespaces.length, replicaSet: Boolean(hello.setName), resume, continueRun }, 'PASS');

  await mkdir(resolve(root, '.next', 'autonomous-uat'), { recursive: true });
  await mkdir(workspace, { recursive: resume || continueRun });
  const configNames = (await readdir(root)).filter((name) => /^(?:(?:next|postcss|tailwind)\.config\.[a-z]+|package(?:-lock)?\.json|tsconfig\.json)$/.test(name));
  for (const name of ['src', 'public', ...configNames]) {
    await cp(resolve(root, name), resolve(workspace, name), { recursive: true, preserveTimestamps: true });
  }

  const admin = {
    name: 'Autonomous UAT Admin',
    email: `admin-${continueRun ? 'continue-' : resume ? 'resume-' : ''}${runId.toLowerCase()}@example.test`,
    password: randomBytes(20).toString('base64url'),
  };
  const setupTime = new Date();
  const { insertedId: adminId } = await db.collection('users').insertOne({
    name: admin.name, email: admin.email, password: await bcrypt.hash(admin.password, 12),
    role: 'admin', createdAt: setupTime, updatedAt: setupTime,
  });
  if (continueRun) evidence.fixtures.continuationAdmin = { userId: String(adminId), origin: 'isolated bootstrap continuation' };
  else evidence.fixtures.admin = { userId: String(adminId), origin: 'isolated bootstrap' };

  const next = resolve(root, 'node_modules', 'next', 'dist', 'bin', 'next');
  dev = spawn(process.execPath, [next, 'dev', '--webpack', '--hostname', host, '--port', String(port)], {
    cwd: workspace, env: childEnv, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  });
  const devStatus = [];
  for (const stream of [dev.stdout, dev.stderr]) {
    stream.on('data', (chunk) => {
      for (const line of chunk.toString().split(/\r?\n/)) {
        if (/^\s*(?:[✓✗]\s|[○◌]\s*Compiling |(?:GET|POST|PATCH|DELETE) \/(?:api\/|login))/.test(line) && !/[?@]|error:|password|token|secret/i.test(line)) {
          devStatus.push(line.trim());
        }
      }
    });
  }
  const deadline = Date.now() + 90000;
  let ready = false;
  do {
    if (dev.exitCode !== null) break;
    try {
      const readyResponse = await fetch(`${base}/login`, { signal: AbortSignal.timeout(15000) });
      ready = readyResponse.status === 200;
    } catch {
      // Allow the isolated server to finish its bounded startup.
    }
    if (!ready) await delay(500);
  } while (!ready && Date.now() < deadline);
  evidence.environment.devStatus = devStatus;
  assert.ok(ready, 'The isolated Next.js server did not serve its login page.');

  const chrome = process.env.PDF_CHROMIUM_EXECUTABLE_PATH ?? (process.platform === 'win32' ?
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : undefined);
  browser = await chromium.launch({ executablePath: chrome, headless: true });
  evidence.environment.chromium = browser.version();
  await runOnboardingCases({ base, runId, database, db, browser, admin, evidence, output, continueRun });
  if (evidence.cases.some(({ status }) => status === 'FAIL')) process.exitCode = 1;
} catch (error) {
  const reason = error.code ?? error.codeName ?? error.name;
  const safeMessage = error.name === 'AssertionError' ? error.message.split('\n')[0] : undefined;
  record('Start isolated UAT', 'App and fixture runtime prerequisites pass', { reason, message: safeMessage }, 'BLOCKED_BY_ENVIRONMENT');
  console.error('Isolated UAT stopped.', reason, safeMessage ?? '');
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (dev?.pid && dev.exitCode === null) {
    if (process.platform === 'win32') spawnSync('taskkill.exe', ['/PID', String(dev.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    else dev.kill('SIGTERM');
  }
  await mongo.close();
  const counts = {};
  for (const { status } of evidence.cases) counts[status] = (counts[status] ?? 0) + 1;
  await writeFile(resolve(output, evidenceFile), JSON.stringify({ ...evidence, counts }, null, 2), { flag: 'wx' });
  console.log(JSON.stringify({ runId, counts, artifact: evidenceFile }));
}

function ensureResume(first) {
  assert.equal(first.runId, runId, 'Resume evidence has a different run ID.');
  assert.equal(first.environment.database, database, 'Resume evidence has a different database.');
  assert.equal(first.cases.find(({ id }) => id === 'AU02-01')?.status, 'FAIL', 'Only a failed initial login can resume.');
  assert.ok(first.fixtures.admin?.userId, 'No tracked bootstrap exists to resume.');
}
