#!/usr/bin/env node
/* Renames things in src/ safely: a name declared at the top of a stage file, everywhere it is used.

     node tools/rename.js tally=handPoints cgPeg=peggingPoints      rename these
     node tools/rename.js --list 4-model                            list every name a stage declares

   It reads the code the way the browser does, so it only touches real uses of that one thing. A word inside a text,
   a column of a table (`row.name`) or a different thing with the same short name inside a function is left alone.
   It refuses a new name that is already in use anywhere, and stops before writing if anything is unclear.

   Needs Node and two helpers once:  npm install --no-save acorn eslint-scope
   It only edits src/. Afterwards: build, compare the screen record (tools/screens.py), run the checks.
*/
const fs = require('fs');
const path = require('path');
const acorn = require('acorn');
const { analyze } = require('eslint-scope');

const SRC = path.join(__dirname, '..', 'src');
const stages = fs.readdirSync(SRC).filter(d => /^[1-7]/.test(d) && fs.statSync(path.join(SRC, d)).isDirectory()).sort();
const files = stages.flatMap(stage =>
  fs.readdirSync(path.join(SRC, stage)).filter(f => f.endsWith('.js')).sort().map(f => path.join(stage, f))
);

// the script as the build joins it, remembering where each file starts
let script = '{\n';
const starts = [];
for (const file of files) {
  starts.push({ file, at: script.length, text: fs.readFileSync(path.join(SRC, file), 'utf8') });
  script += starts[starts.length - 1].text.replace(/\n+$/, '') + '\n';
}
script += '}';

const tree = acorn.parse(script, { ecmaVersion: 'latest', ranges: true });
const scopes = analyze(tree, { ecmaVersion: 2022, sourceType: 'script' });
const top = scopes.acquire(tree.body[0]); // the one block the whole app sits in
const fileOf = offset => [...starts].reverse().find(s => offset >= s.at);

const args = process.argv.slice(2);
if (args[0] === '--list') {
  for (const v of top.variables) {
    const home = fileOf(v.identifiers[0].range[0]).file;
    if (!args[1] || home.startsWith(args[1])) console.log(`${home.padEnd(32)} ${v.name.padEnd(18)} used ${v.references.length} times`);
  }
  process.exit(0);
}

const pairs = args.map(a => a.split('='));
if (!pairs.length || pairs.some(p => p.length !== 2 || !/^[A-Za-z_$][\w$]*$/.test(p[1]))) {
  console.error('Give pairs like old=new. See the top of tools/rename.js');
  process.exit(1);
}

// every name that stands for a thing somewhere (declared in any function, or the browser's own): a new name must not be
// one of them, or it could quietly take the other thing's place. A column name such as `row.name` is no obstacle
const taken = new Set();
for (const scope of scopes.scopes) {
  for (const v of scope.variables) taken.add(v.name);
  for (const ref of scope.through) taken.add(ref.identifier.name);
}

// a use written as shorthand, `{name}`, has to become `{name: newName}`
const shorthand = new Set();
(function walk(node) {
  if (!node || typeof node.type !== 'string') return;
  if (node.type === 'Property' && node.shorthand) shorthand.add(node.value.range[0]);
  for (const key in node) {
    const child = node[key];
    if (Array.isArray(child)) child.forEach(walk);
    else if (child && typeof child.type === 'string') walk(child);
  }
})(tree);

const edits = [];
const news = new Set();
for (const [from, to] of pairs) {
  const variable = top.set.get(from);
  if (!variable) {
    console.error(`"${from}" is not declared at the top of a stage file. Nothing was changed.`);
    process.exit(1);
  }
  if (taken.has(to) || news.has(to)) {
    console.error(`"${to}" is already used as a name somewhere. Pick another. Nothing was changed.`);
    process.exit(1);
  }
  news.add(to);
  const spots = new Map();
  for (const id of variable.identifiers) spots.set(id.range[0], id);
  for (const ref of variable.references) spots.set(ref.identifier.range[0], ref.identifier);
  for (const [at, id] of spots) edits.push({ at, end: id.range[1], text: shorthand.has(at) ? `${from}: ${to}` : to });
  console.log(`${from} -> ${to}: ${spots.size} places`);
}

// apply from the end of each file backwards, so earlier places do not move
edits.sort((a, b) => b.at - a.at);
const changed = new Map();
for (const edit of edits) {
  const home = fileOf(edit.at);
  const text = changed.get(home.file) ?? home.text;
  const at = edit.at - home.at;
  changed.set(home.file, text.slice(0, at) + edit.text + text.slice(at + (edit.end - edit.at)));
}
for (const [file, text] of changed) fs.writeFileSync(path.join(SRC, file), text);
console.log(`${changed.size} files changed. Now build, compare the screen record and run the checks.`);
