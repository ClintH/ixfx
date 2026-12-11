#!/usr/bin/env bash
# Usage: scripts/mutation-run.sh <package>   e.g. scripts/mutation-run.sh collections
# Runs StrykerJS on one package's src, stores reports/mutation-runs/<pkg>.json and prints
# score + test-value analysis. Slow (minutes); run on demand, not per PR.
set -euo pipefail
pkg=${1:?package name}
mkdir -p reports/mutation-runs
start=$(date +%s)
npx stryker run --mutate "packages/$pkg/src/**/*.ts" > "reports/mutation-runs/$pkg.log" 2>&1 || true
cp reports/mutation/mutation.json "reports/mutation-runs/$pkg.json"
echo "seconds: $(( $(date +%s) - start ))" | tee "reports/mutation-runs/$pkg.time"
node scripts/mutation-analyze.mjs "reports/mutation-runs/$pkg.json" --json "reports/mutation-runs/$pkg-analysis.json"
