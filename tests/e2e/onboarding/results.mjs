import assert from 'node:assert/strict';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const runId = process.argv[2];
assert.match(runId ?? '', /^AU-\d{8}-[a-z0-9]+$/i);
const directory = resolve('artifacts', 'onboarding-uat', runId);
const files = await readdir(directory);
const read = async (name) => JSON.parse((await readFile(resolve(directory, name), 'utf8')).replace(/^\uFEFF/, ''));
const runs = await Promise.all(files.filter(name => /^live-cases.*\.json$/.test(name)).map(async (name) => ({ name, ...(await read(name)) })));
const attempts = runs.flatMap(run => run.cases.map(item => ({ ...item, artifact: run.name })));
for (const name of ['save-recovery-before.json', 'save-recovery-after.json']) {
  if (files.includes(name)) attempts.push({ ...await read(name), artifact: name });
}
for (const name of ['local-build.json', 'compatibility-retest.json', 'live-continuation.json']) {
  if (!files.includes(name)) continue;
  const artifact = await read(name);
  if (artifact.cases) attempts.push(...artifact.cases.map(item => ({ ...item, artifact: name })));
  else attempts.push({ ...artifact, artifact: name });
}

// Keep every attempt, but count one final result per executable case ID.
attempts.sort((a, b) => (a.startedAt ?? a.observedAt ?? '').localeCompare(b.startedAt ?? b.observedAt ?? ''));
const latest = new Map(attempts.map(item => [item.id, item]));
const cases = [...latest.values()].map(item => ({ ...item,
  status: item.id === 'AU18-save-failure' && item.phase === 'after' && item.status === 'PASS' ? 'FIXED_RETESTED' : item.status,
}));
const counts = {};
for (const item of cases) counts[item.status] = (counts[item.status] ?? 0) + 1;

let preservation = { status: 'NOT_RUN' };
if (files.includes('owner-inventory-after.json')) {
  const before = await read('owner-inventory-before.json');
  const after = await read('owner-inventory-after.json');
  const drift = {};
  for (const name of new Set([...Object.keys(before.collections), ...Object.keys(after.collections)])) {
    const oldRecords = before.collections[name] ?? {};
    const newRecords = after.collections[name] ?? {};
    const removed = Object.keys(oldRecords).filter(id => !Object.hasOwn(newRecords, id)).length;
    const changed = Object.keys(oldRecords).filter(id => Object.hasOwn(newRecords, id) && oldRecords[id] !== newRecords[id]).length;
    const added = Object.keys(newRecords).filter(id => !Object.hasOwn(oldRecords, id)).length;
    if (removed || changed || added) drift[name] = { removed, changed, added };
  }
  preservation = { status: Object.keys(drift).length ? 'FAIL' : 'PASS', database: before.database,
    collections: Object.keys(before.collections).length,
    records: Object.values(before.collections).reduce((sum, collection) => sum + Object.keys(collection).length, 0), drift };
}

const automated = files.includes('final-static-checks.json') ? await read('final-static-checks.json') : null;
const scenarios = Array.from({ length: 21 }, (_, offset) => {
  const id = `AU${String(offset + 1).padStart(2, '0')}`;
  const observed = cases.filter(item => item.id.startsWith(`${id}-`));
  return { id, matchingPriorScenario: `T${id.slice(2)}`, observedCaseIds: observed.map(item => item.id),
    executed: observed.length, passed: observed.filter(item => ['PASS', 'FIXED_RETESTED'].includes(item.status)).length,
    failed: observed.filter(item => item.status === 'FAIL').length, completeScenarioVerified: false };
});
const fixtureManifest = files.includes('fixture-cleanup-dry-run.json') ? 'fixture-cleanup-dry-run.json' : null;
if (files.includes('owner-review.json')) preservation.review = await read('owner-review.json');
const result = { runId, readiness: 'PARTIALLY VERIFIED — BLOCKED', artifactDirectory: `artifacts/onboarding-uat/${runId}/`,
  environments: { original: 'portfolio_uat', test: 'portfolio_uat_autonomous' }, counts, automated, preservation, fixtureManifest,
  fixtureReferences: runs.map(({ name, fixtures }) => ({ artifact: name, fixtures })),
  scenarios, cases, attempts, ownerVisualSignOff: 'NOT_RUN' };
await writeFile(resolve('docs', 'onboarding', 'AUTONOMOUS_UAT_RESULTS.json'), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify({ runId, counts, preservation, automated, fixtureManifest }));
