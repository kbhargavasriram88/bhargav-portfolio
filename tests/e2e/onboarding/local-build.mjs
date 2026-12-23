import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import mongoose from 'mongoose';
import { chromium } from 'playwright-core';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const runId = process.argv[2];
const smokeOnly = process.argv[3] === '--smoke-only';
assert.match(runId ?? '', /^AU-\d{8}-[a-z0-9]+$/i);
assert.equal(execFileSync('git', ['branch', '--show-current'], { cwd: root, encoding: 'utf8' }).trim(), 'feat/dynamic-client-onboarding');
assert.equal(process.env.ONBOARDING_UAT_ALLOWED_DB, 'portfolio_uat');
const connection = new URL(process.env.MONGODB_URI);
assert.equal(connection.pathname, '/portfolio_uat');
connection.pathname = '/portfolio_uat_autonomous';
const base = 'http://127.0.0.1:3101';
const next = resolve(root, 'node_modules', 'next', 'dist', 'bin', 'next');
const workspace = resolve(root, '.next', 'autonomous-uat', `${runId}-build`);
const output = resolve(root, 'artifacts', 'onboarding-uat', runId);
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => /^(systemroot|windir|path|pathext|comspec|temp|tmp|userprofile|appdata|localappdata|number_of_processors|processor_architecture)$/i.test(key)));
Object.assign(env, {
  MONGODB_URI: connection.toString(), NEXTAUTH_SECRET: randomBytes(32).toString('hex'), NEXTAUTH_URL: base,
  NEXT_TELEMETRY_DISABLED: '1', ONBOARDING_V2_ENABLED: 'false', ONBOARDING_UAT_ENABLED: 'false',
});
const client = new mongoose.mongo.MongoClient(connection.toString(), { serverSelectionTimeoutMS: 8000 });
const result = { id: 'AU20-local-build', runId, startedAt: new Date().toISOString(), database: 'portfolio_uat_autonomous',
  productionDeployment: false, featureEnabledInBuiltApp: false, command: 'next build --webpack', lines: [] };
let server;
let browser;
const compatibility = [];

function start(args) {
  return spawn(process.execPath, [next, ...args], { cwd: workspace, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
}

try {
  await client.connect();
  const db = client.db();
  assert.equal(db.databaseName, result.database);
  assert.ok(await db.collection('users').findOne({ email: `admin-${runId.toLowerCase()}@example.test`, role: 'admin' }), 'The isolated database is missing this run marker.');
  assert.ok(await db.collection('settings').countDocuments() > 0, 'The build requires the initialized synthetic default settings.');
  if (smokeOnly) {
    const built = JSON.parse(await readFile(resolve(output, 'local-build.json'), 'utf8'));
    assert.ok(built.status === 'PASS' && built.database === result.database && built.runId === runId);
  } else {
    await mkdir(workspace, { recursive: true });
    const configs = (await readdir(root)).filter(name => /^(?:(?:next|postcss|tailwind)\.config\.[a-z]+|package(?:-lock)?\.json|tsconfig\.json)$/.test(name));
    for (const name of ['src', 'public', ...configs]) await cp(resolve(root, name), resolve(workspace, name), { recursive: true, preserveTimestamps: true });
    const started = Date.now();
    const builder = start(['build', '--webpack']);
    for (const stream of [builder.stdout, builder.stderr]) {
      stream.on('data', (chunk) => {
        for (const line of chunk.toString().split(/\r?\n/)) {
          if (/compiled|error occurred prerendering|type error|generating static pages|creating an optimized production build|econnrefused|exited with code/i.test(line) && !/[?@]|password|token|secret|mongodb:\/\//i.test(line)) {
            result.lines.push(line.trim());
            console.log(line.trim());
          }
        }
      });
    }
    result.exitCode = await new Promise((done, reject) => { builder.once('error', reject); builder.once('exit', done); });
    result.durationMs = Date.now() - started;
    assert.equal(result.exitCode, 0, 'The local build exited unsuccessfully.');
  }

  const existing = await fetch(`${base}/request-website`, { signal: AbortSignal.timeout(2000) }).catch(error => {
    if (error.cause?.code !== 'ECONNREFUSED') throw error;
    return null;
  });
  assert.equal(existing, null, 'The local build smoke port is already in use.');
  server = start(['start', '--hostname', '127.0.0.1', '--port', '3101']);
  server.stdout.resume();
  server.stderr.resume();
  for (let attempt = 0; attempt < 15 && !result.smoke; attempt++) {
    const response = await fetch(`${base}/request-website`, { signal: AbortSignal.timeout(4000) }).catch(() => null);
    if (response?.ok) {
      const markup = await response.text();
      result.smoke = { status: response.status, legacyVisible: markup.includes('Website Request Form') && !markup.includes('Onboarding progress') };
    } else await delay(700);
  }
  assert.ok(result.smoke?.legacyVisible, 'The built app did not show the legacy fallback with V2 disabled.');
  result.status = 'PASS';
  if (smokeOnly) {
    browser = await chromium.launch({ executablePath: process.env.PDF_CHROMIUM_EXECUTABLE_PATH ?? (process.platform === 'win32' ?
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : undefined), headless: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, locale: 'en-IN' });
    await context.route('**/*', route => {
      const request = route.request();
      return new URL(request.url()).origin === base && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort('blockedbyclient');
    });
    const page = await context.newPage();
    for (const route of ['/portfolio', '/video-editor', '/video-editor/client-portal/login', '/request-website',
      '/portfolio/request-website', '/request-website/legacy', '/client-portal/login']) {
      const startTime = Date.now();
      const entry = { id: `AU20-built${route.replaceAll('/', '-')}`, route, role: 'logged-out',
        expected: 'Built route renders in Chromium with onboarding V2 disabled.', startedAt: new Date(startTime).toISOString() };
      try {
        const response = await page.goto(`${base}${route}`, { waitUntil: 'domcontentloaded', timeout: 12000 });
        assert.equal(response.status(), 200);
        assert.equal(new URL(page.url()).pathname, route);
        assert.ok(await page.title());
        entry.actual = { status: response.status(), viewport: '1440x960', locale: 'en-IN', chromium: browser.version() };
        entry.status = 'PASS';
      } catch (error) {
        entry.status = 'FAIL';
        entry.actual = error.name;
        process.exitCode = 1;
      }
      entry.durationMs = Date.now() - startTime;
      compatibility.push(entry);
      console.log(`${entry.status} ${entry.id}`);
    }
  }
} catch (error) {
  result.status = 'FAIL';
  result.error = error.name === 'AssertionError' ? error.message.split('\n')[0] : error.code ?? error.name;
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (server?.pid && server.exitCode === null) {
    if (process.platform === 'win32') spawnSync('taskkill.exe', ['/PID', String(server.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    else server.kill('SIGTERM');
  }
  await client.close();
  if (smokeOnly) await writeFile(resolve(output, 'compatibility-retest.json'), JSON.stringify({ runId, cases: compatibility, startup: result }, null, 2), { flag: 'wx' });
  else await writeFile(resolve(output, 'local-build.json'), JSON.stringify(result, null, 2), { flag: 'wx' });
  console.log(JSON.stringify(result));
}
