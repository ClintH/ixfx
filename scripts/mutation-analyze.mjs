// Reads reports/mutation/mutation.json (Stryker, disableBail) and reports test value.
//   node scripts/mutation-analyze.mjs [report.json] [--json out.json]
// - mutation score
// - zero-kill tests: executed mutated code but caught no mutant (check nothing Stryker can perturb)
// - redundant tests: outside a greedy minimal set that still kills every killed mutant
import fs from 'node:fs';

const args = process.argv.slice(2);
const take = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const outFile = take('--json');
const pkg = take('--pkg');           // only consider tests under packages/<pkg>/tests
const K = Number(take('--k') ?? 1);  // every killed mutant must stay killed by >= min(K, killers) kept tests
const file = args[0] ?? 'reports/mutation/mutation.json';
const report = JSON.parse(fs.readFileSync(file, 'utf8'));

const tests = new Map(); // id -> { name, file }
for (const [tf, v] of Object.entries(report.testFiles ?? {})) {
  if (pkg && !tf.includes(`packages/${pkg}/tests/`)) continue;
  for (const t of v.tests) tests.set(t.id, { name: t.name, file: tf, line: t.location?.start?.line });
}

const killedBy = new Map(); // testId -> Set(mutantKey)
const covers = new Map();
const mutantKills = new Map(); // mutantKey -> Set(testId)
const tally = { Killed: 0, Timeout: 0, Survived: 0, NoCoverage: 0, other: 0 };
for (const [f, v] of Object.entries(report.files)) {
  for (const m of v.mutants) {
    const key = `${f}#${m.id}`;
    if (m.status in tally) tally[m.status]++; else tally.other++;
    for (const t of m.coveredBy ?? []) if (tests.has(t)) (covers.get(t) ?? covers.set(t, new Set()).get(t)).add(key);
    if (m.status === 'Killed') {
      const ks = (m.killedBy ?? []).filter(t => tests.has(t));
      if (ks.length) mutantKills.set(key, new Set(ks));
      for (const t of ks) (killedBy.get(t) ?? killedBy.set(t, new Set()).get(t)).add(key);
    }
  }
}
const detected = tally.Killed + tally.Timeout;
const valid = detected + tally.Survived + tally.NoCoverage;
const score = valid ? (100 * detected / valid) : 0;

const zeroKill = [...tests.keys()].filter(t => covers.has(t) && !killedBy.has(t));
const neverRan = [...tests.keys()].filter(t => !covers.has(t));

// greedy multi-cover: each killed mutant needs min(K, #killers) kept killers
const need = new Map([...mutantKills].map(([m, ts]) => [m, Math.min(K, ts.size)]));
const keep = new Set();
const unmet = () => [...need.values()].some(n => n > 0);
while (unmet()) {
  let best, bestN = 0;
  for (const [t, ms] of killedBy) {
    if (keep.has(t)) continue;
    let n = 0; for (const m of ms) if (need.get(m) > 0) n++;
    if (n > bestN) { best = t; bestN = n; }
  }
  if (!best) break;
  keep.add(best);
  for (const m of killedBy.get(best)) if (need.get(m) > 0) need.set(m, need.get(m) - 1);
}
const redundant = [...killedBy.keys()].filter(t => !keep.has(t));

const fmt = id => `${tests.get(id)?.file ?? '?'}:${tests.get(id)?.line ?? '?'} ${tests.get(id)?.name ?? id}`;
console.log(`mutants: killed=${tally.Killed} timeout=${tally.Timeout} survived=${tally.Survived} nocov=${tally.NoCoverage}  score=${score.toFixed(2)}%`);
console.log(`tests=${tests.size} zeroKill=${zeroKill.length} redundant(greedy)=${redundant.length} notExecutingMutants=${neverRan.length}`);
const result = { score: +score.toFixed(2), tally, tests: tests.size,
  zeroKill: zeroKill.map(fmt), redundant: redundant.map(fmt), notExecutingMutants: neverRan.map(fmt) };
if (outFile) fs.writeFileSync(outFile, JSON.stringify(result, null, 2));
else { console.log('\n-- zero-kill'); zeroKill.forEach(t => console.log(fmt(t))); }
