#!/usr/bin/env bash
# Usage: scripts/bench-tests.sh <label> [runs]
# Records wall-clock (best/median of N), vitest duration breakdown, test/file counts,
# count of tests >50ms, and coverage totals. Output: bench-<label>.txt in $BENCH_DIR (default /tmp).
set -u
label=${1:-run}; runs=${2:-5}; out=${BENCH_DIR:-/tmp}/bench-$label.txt
: > "$out"
walls=()
for i in $(seq "$runs"); do
  s=$(date +%s.%N 2>/dev/null || python3 -c 'import time;print(time.time())')
  npx vitest run --reporter=json --outputFile="${BENCH_DIR:-/tmp}/bench-$label-$i.json" > "${BENCH_DIR:-/tmp}/bench-$label-$i.log" 2>&1
  e=$(date +%s.%N 2>/dev/null || python3 -c 'import time;print(time.time())')
  walls+=("$(python3 -c "print(round($e-$s,2))")")
done
python3 - "$label" "${BENCH_DIR:-/tmp}" "$runs" "${walls[*]}" >> "$out" <<'PY'
import json,sys,statistics,re
label,d,runs,walls=sys.argv[1],sys.argv[2],int(sys.argv[3]),[float(x) for x in sys.argv[4].split()]
j=json.load(open(f'{d}/bench-{label}-1.json'))
tests=[a for f in j['testResults'] for a in f['assertionResults']]
slow=[a for a in tests if (a.get('duration') or 0)>50]
fails=[json.load(open(f'{d}/bench-{label}-{i}.json'))['numFailedTests'] for i in range(1,runs+1)]
print(f'label={label}')
print(f'wall seconds per run: {walls}  median={statistics.median(walls)} best={min(walls)}')
print(f'files={len(j["testResults"])} tests={j["numTotalTests"]} skipped={j["numPendingTests"]} failed_per_run={fails}')
print(f'tests>50ms={len(slow)} sum_test_ms={round(sum(a.get("duration") or 0 for a in tests))}')
PY
cat "$out"
