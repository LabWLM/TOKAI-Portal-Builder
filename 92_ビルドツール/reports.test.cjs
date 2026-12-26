'use strict';
// Integration test on an independent project. The template's 02_ソースコード and docs stay untouched.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const temp = fs.mkdtempSync(path.join(os.tmpdir(),'tpb-reports-'));
const root = path.resolve(__dirname,'..');
const read = file => fs.readFileSync(file,'utf8');
const runner=path.join(root,'92_ビルドツール/build.cjs');
const run = (...args) => execFileSync(process.execPath,[runner,...args,'default',process.cwd()],{encoding:'utf8'});
const initial = process.cwd();
try {
  execFileSync(process.execPath,[runner,'new','Example'],{env:{...process.env,TPB_PROJECTS:temp}});
  process.chdir(path.join(temp,'Example'));
  assert(!fs.existsSync('93_同梱ライブラリ'));
  run('docs');
  const doc = key => read('03_開発資料/標準版/'+key+'.md');
  assert(!fs.existsSync('01_Portalアップロード用'));
  assert(doc('03_依存関係図').includes('F0["Main.ts"]'));
  fs.writeFileSync('02_ソースコード/開発設定/結合するtsファイル一覧.json',JSON.stringify({default:['Data.ts','Main.ts','Other.ts']}));
  fs.writeFileSync('02_ソースコード/Data.ts',[
    'const state = {n:0};',
    'class Counter { value = 0; add(n=1) { this.value += n; return this.value; } }',
    'function begin() { runRound(); }'
  ].join('\r\n'));
  fs.writeFileSync('02_ソースコード/Main.ts',[
    'function runRound() { const alias = state; alias.n++; }',
    'function local() { const state = 123; return state; }',
    'const show = (text?: string, ...ids:number[]) => text || ids.join();',
    'export function OnGameModeStarted(){ begin(); new Counter().add(); show(); }'
  ].join('\n'));
  fs.writeFileSync('02_ソースコード/Other.ts','const other = true;');
  run('lock');
  run('docs');
  const vars=doc('01_変数台帳'), params=doc('02_引数仕様書'), graph=doc('03_依存関係図');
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
  fs.writeFileSync('02_ソースコード/Other.ts','const renamed = true;');
  run('check');
  assert(doc('01_変数台帳').includes('const renamed') && !doc('01_変数台帳').includes('const other'));
  assert(!fs.existsSync('01_Portalアップロード用'));
  console.log('PASS generated reports, source links, scopes, aliases, arguments, cycles and refresh');
} finally {
  process.chdir(initial);
  fs.rmSync(temp,{recursive:true,force:true});
}
