'use strict';
// Integration test on an independent project. The template's src and docs stay untouched.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const temp = fs.mkdtempSync(path.join(os.tmpdir(),'tpb-reports-'));
const root = path.resolve(__dirname,'..');
const read = file => fs.readFileSync(file,'utf8');
const run = (...args) => execFileSync(process.execPath,['tools/build.cjs',...args],{encoding:'utf8'});
const initial = process.cwd();
try {
  fs.mkdirSync(path.join(temp,'template'));
  process.chdir(path.join(temp,'template'));
  for (const name of fs.readdirSync(root)) {
    if (name==='tools' || name==='vendor' || /\.(bat|md)$/.test(name) || ['LICENSE','.gitignore','.gitattributes'].includes(name))
      fs.cpSync(path.join(root,name),name,{recursive:true});
  }
  run('new','Example');
  process.chdir('../Example');
  assert(fs.existsSync('Docs.bat'));
  run('docs');
  const doc = key => read('docs/default/'+key+'.md');
  assert(!fs.existsSync('dist'));
  assert(doc('dependencies').includes('F0["Main.ts"]'));
  fs.writeFileSync('order.json',JSON.stringify({default:['Data.ts','Main.ts','Other.ts']}));
  fs.writeFileSync('src/Data.ts',[
    'const state = {n:0};',
    'class Counter { value = 0; add(n=1) { this.value += n; return this.value; } }',
    'function begin() { runRound(); }'
  ].join('\r\n'));
  fs.writeFileSync('src/Main.ts',[
    'function runRound() { const alias = state; alias.n++; }',
    'function local() { const state = 123; return state; }',
    'const show = (text?: string, ...ids:number[]) => text || ids.join();',
    'export function OnGameModeStarted(){ begin(); new Counter().add(); show(); }'
  ].join('\n'));
  fs.writeFileSync('src/Other.ts','const other = true;');
  run('lock');
  run('docs');
  const vars=doc('variables'), params=doc('parameters'), graph=doc('dependencies');
  const row = str=>vars.split('\n').find(line=>line.includes(str));
  assert.match(row('Data.ts:1'),/Main.ts#L1/);
  assert(!row('Data.ts:1').includes('Main.ts#L2'));
  assert.match(row('Main.ts:2'),/local.*const state.*123/);
  assert.match(row('field value'),/Data.ts#L2.*Data.ts#L2.*Data.ts#L2/);
  assert.match(params,/Counter.add.*n: number \[default\] = 1.*Main.ts#L4/);
  assert.match(params,/show.*optional.*rest.*Main.ts#L4/);
  assert.match(graph,/F2\["Other.ts"\]/);
  assert(graph.includes('F0 --> F1') && graph.includes('F1 --> F0'));
  assert(graph.includes('!state.n') && graph.includes('Data.ts -&gt; Main.ts -&gt; Data.ts'));
  fs.writeFileSync('src/Other.ts','const renamed = true;');
  run('check');
  assert(doc('variables').includes('const renamed') && !doc('variables').includes('const other'));
  assert(!fs.existsSync('dist'));
  console.log('PASS generated reports, source links, scopes, aliases, arguments, cycles and refresh');
} finally {
  process.chdir(initial);
  fs.rmSync(temp,{recursive:true,force:true});
}
