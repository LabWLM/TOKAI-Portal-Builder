'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'tpb-共有-'));
const tool=path.join(__dirname,'build.cjs');
const env={...process.env,TPB_PROJECTS:root};
function call(args,fail=false,input='') {
  const r=spawnSync(process.execPath,[tool,...args],{env,encoding:'utf8',input,windowsHide:true,timeout:60000});
  if(r.error) throw r.error;
  assert.equal(r.status,fail?1:0,r.stdout+r.stderr);
  return r.stdout+r.stderr;
}
const run=(...a)=>call(a);
const write=(file,text)=>fs.writeFileSync(path.join(root,file),text);
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const exists=file=>fs.existsSync(path.join(root,file));
const pair=(dir)=>['script.ts','strings.json'].map(file=>{
  const name=path.join(dir,file);
  return [read(name),fs.statSync(path.join(root,name),{bigint:true}).mtimeNs];
});
try {
  const name='ゲーム A', b='ゲーム B', src=name+'/02_ソースコード/',settings=src+'開発設定/';
  run('new',name);
  run('new',b);
  call(['new',name],true);
  call(['new','../escape'],true);
  assert(!exists(name+'/93_同梱ライブラリ')&&!exists(name+'/92_ビルドツール'));
  assert.match(call(['check','default','--choose'],false,'1\n'),/ゲーム A/);
  assert.match(call(['check','default','--choose'],false,'\n'),/中止/);
  // 設定ファイルの保護は、利用者の projects-root.local に触れない隔離コピーで検証する。
  const isolated=path.join(root,'設定試験');
  fs.mkdirSync(path.join(isolated,'tools'),{recursive:true});
  fs.copyFileSync(path.join(__dirname,'projects.cjs'),path.join(isolated,'tools/projects.cjs'));
  function setting(input,fail=false) {
    const r=spawnSync(process.execPath,['-e',"require('./tools/projects.cjs').setup()"],{
      cwd:isolated,env:{...env,TPB_PROJECTS:''},input,encoding:'utf8',timeout:10000});
    assert.equal(r.status,fail?1:0,r.stdout+r.stderr);
    return r.stdout+r.stderr;
  }
  const cfg='設定試験/projects-root.local', gone=path.join(root,'旧保存先');
  write(cfg,gone);
  setting('\n',true);
  assert(!exists('旧保存先'));
  assert.equal(read(cfg),gone);
  const result=setting('relative\n'+path.join(root,cfg)+'\n"'+root+'"\n');
  assert.match(result,/フルパス/);
  assert.match(result,/この場所は使えません/);
  assert.equal(read(cfg).trim(),root);
  env.TPB_PROJECTS=gone;
  assert.match(call(['new','禁止'],true),/TPB_PROJECTS/);
  assert(!exists('旧保存先'));
  env.TPB_PROJECTS=root;
  const limit='名'.repeat(60);
  const retry=call(['new','--choose'],false,'Bad?\nCON\n'+name+'\n'+limit+'長\n'+limit+'\n');
  assert.match(retry,/同じ名前/);
  assert.match(retry,/60文字/);
  assert(exists(limit+'/02_ソースコード/Main.ts'));
  call(['new',limit+'長'],true);
  assert.match(call(['new','--choose'],false,'NUL\n\n'),/中止/);
  fs.renameSync(path.join(root,limit),path.join(root,limit+'旧'));
  assert.match(run('check','default',limit+'旧'),/PASS check/);
  assert.match(call(['check','default','--choose'],false,'999\nxyz\n'+gone+'\n1\n'),/PASS check/);
  assert.match(call(['check','default','--choose'],true,'999\n'),/入力がありません/);
  console.log('PASS retries, cancellation, EOF, missing paths, 60-character boundary and existing long names');
  write(settings+'91_自動テスト/shared.cjs',"module.exports = ()=>require('node:assert/strict').equal(require('typescript'),require('../vendor/typescript'));");
  write(src+'Aux.ts','function extra() { return 123; }\n');
  call(['check','default',name],true);
  run('order','default',name);
  assert.deepEqual(JSON.parse(read(settings+'結合するtsファイル一覧.json')).default,['Main.ts','Aux.ts']);
  write(src+'Main.ts','export function OnGameModeStarted(){extra();mod.Message(mod.stringkeys.hi);}\n');
  assert.match(call(['check','default',name],true),/未定義キー/);
  write(src+'strings.json','{"hi":"こんにちは"}');
  assert.match(call(['check','default',name],true),/Dependency contract changed/);
  run('lock','default',name);
  write(settings+'91_自動テスト/start.cjs','module.exports=({load})=>load({Message(){},stringkeys:{hi:1}}).OnGameModeStarted();');
  run('build','default',name);
  const dist=name+'/01_Portalアップロード用/標準版';
  const saved=pair(dist);
  assert.equal(saved[0][1],saved[1][1]);
  assert.match(read(name+'/03_開発資料/標準版/04_表示文字列の使用箇所.md'),/こんにちは/);
  assert.match(run('line','1','default',name),/Main.ts:1/);
  write(src+'strings.json','{"hi":"1","hi":"2"}');
  assert.match(call(['build','default',name],true),/重複キー/);
  assert.deepEqual(pair(dist),saved);
  assert(!exists(b+'/01_Portalアップロード用')&&!exists(b+'/04_検査結果'));
  assert.equal(read(b+'/02_ソースコード/strings.json').trim(),'{}');
  console.log('PASS isolated games, selection, refusal, registration, lock, translations, shared TS, rollback, line');
  for(const nested of [false,true]){
    const id=nested?'NewEN':'OldEN',prefix=id+'/',cfg=prefix+(nested?'src/_build/':'');
    for(const d of [prefix+'src',cfg+'tests',cfg+'contracts'])fs.mkdirSync(path.join(root,d),{recursive:true});
    write(prefix+'src/Main.ts','export function OnGameModeStarted(){}\n');
    write(prefix+'src/strings.json','{}');
    write(cfg+'order.json','{"default":["Main.ts"]}');
    write(cfg+'contracts/default.txt','');
    write(cfg+'tests/simple.cjs',"module.exports=({load})=>load({}).OnGameModeStarted()");
    write(cfg+'tests/ignored.ts','invalid code');
    run('verify','all',id);
    assert.equal(pair(prefix+'dist/default')[0][0],'export function OnGameModeStarted(){}\n;\n');
    assert.match(read(prefix+'docs/default/03_依存関係図.md'),/Main\.ts/);
    assert.match(run('line','1','default',id),/src\/Main.ts:1/);
    assert(!exists(prefix+'01_Portalアップロード用'));
    console.log('PASS '+id);
  }
}finally{fs.rmSync(root,{recursive:true,force:true});}
