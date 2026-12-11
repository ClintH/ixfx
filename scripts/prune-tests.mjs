// Removes tests listed by scripts/mutation-analyze.mjs (--json output, key "redundant")
//   node scripts/prune-tests.mjs reports/mutation-runs/<pkg>-k3.json [--dry]
// Uses the TypeScript AST: deletes `test(...)`/`it(...)` statements starting at the
// reported line, then any describe() left empty, then test files left with no tests.
import fs from 'node:fs';
import ts from 'typescript';

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const list = JSON.parse(fs.readFileSync(args[0], 'utf8')).redundant;
const byFile = new Map();
for (const entry of list) {
  const m = /^(\S+?):(\d+) /.exec(entry);
  if (!m) continue;
  (byFile.get(m[1]) ?? byFile.set(m[1], new Set()).get(m[1])).add(Number(m[2]));
}

const isTestCall = (e) => ts.isCallExpression(e) && (
  (ts.isIdentifier(e.expression) && ['test', 'it'].includes(e.expression.text)) ||
  (ts.isPropertyAccessExpression(e.expression) && ts.isIdentifier(e.expression.expression)
    && ['test', 'it'].includes(e.expression.expression.text)));
const isDescribe = (e) => ts.isCallExpression(e) && ts.isIdentifier(e.expression) && e.expression.text === 'describe';
const calleeBody = (e) => { const f = e.arguments.at(-1); return f && (ts.isArrowFunction(f) || ts.isFunctionExpression(f)) && ts.isBlock(f.body) ? f.body : undefined; };

const containsTests = (node) => { let found = false; const w = (n) => { if (ts.isCallExpression(n) && (isTestCall(n) || isDescribe(n))) found = true; else ts.forEachChild(n, w); }; w(node); return found; };

let removed = 0, missed = 0, filesDeleted = 0;
for (const [file, lines] of byFile) {
  let text = fs.readFileSync(file, 'utf8');
  const ranges = [];
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const visit = (n) => {
    if (ts.isExpressionStatement(n) && isTestCall(n.expression)) {
      const line = sf.getLineAndCharacterOfPosition(n.getStart()).line + 1;
      if (lines.has(line)) { ranges.push([n.getFullStart(), n.getEnd()]); lines.delete(line); removed++; return; }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  missed += lines.size;
  ranges.sort((a, b) => b[0] - a[0]).forEach(([s, e]) => { text = text.slice(0, s) + text.slice(e); });
  // remove describe blocks left empty (repeat until stable)
  for (let changed = true; changed;) {
    changed = false;
    const sf2 = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const empties = [];
    const v2 = (n) => {
      if (ts.isExpressionStatement(n) && isDescribe(n.expression)) {
        const b = calleeBody(n.expression);
        if (b && !containsTests(b)) { empties.push([n.getFullStart(), n.getEnd()]); return; }
      }
      ts.forEachChild(n, v2);
    };
    v2(sf2);
    if (empties.length) { empties.sort((a, b) => b[0] - a[0]).forEach(([s, e]) => { text = text.slice(0, s) + text.slice(e); }); changed = true; }
  }
  const sf3 = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  let anyTest = false;
  const v3 = (n) => { if (ts.isCallExpression(n) && (isTestCall(n))) anyTest = true; ts.forEachChild(n, v3); };
  v3(sf3);
  if (dry) continue;
  if (!anyTest) { fs.unlinkSync(file); filesDeleted++; } else fs.writeFileSync(file, text.replace(/\n{3,}/g, '\n\n'));
}
console.log(`${dry ? '[dry] ' : ''}tests removed=${removed} unmatched=${missed} files deleted=${filesDeleted}`);
