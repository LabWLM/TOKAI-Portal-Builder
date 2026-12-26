'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const os=require('node:os');
const {execFileSync}=require('node:child_process');
const base=path.resolve(__dirname,'..');
const repo='LabWLM/TOKAI-Portal-Builder';
const manifest='92_ビルドツール/release.json';
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
// Gitで取得したWindows版でも改行コードだけの違いは許容する。ZIPそのものは生バイトで照合。
const fingerprint=data=>hash(data.toString('utf8').replace(/\r\n/g,'\n'));
function check(ok,message){if(!ok) throw Error(message);}
function version(value) {
  check(typeof value==='string' && /^(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/.test(value),'バージョン番号が不正です。');
  return value.split('.').map(Number);
}
function newer(a,b) {
  const x=version(a),y=version(b);
  for(let i=0;i<3;i++) if(x[i]!==y[i]) return x[i]>y[i];
  return false;
}
// サンプル・ゲーム・SDK・設定・生成物は対象外。起動中の07は固定の入口として残す。
function managed(file) {
  return file!==manifest && (
    /^(README\.md|00_使い方\.md|検証結果\.md|LICENSE|THIRD-PARTY\.md|0[0-6]_[^\\/:*?"<>|\x00-\x1f]+\.bat)$/.test(file) ||
    /^92_ビルドツール\/[a-z0-9.-]+\.cjs$/.test(file) ||
    /^93_同梱ライブラリ\/typescript\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.(?:ts|js|json|txt)$/.test(file)
  );
}
function readManifest(data) {
  const info=JSON.parse(data);
  version(info.version);
  const names=new Set();
  for(const [file,digest] of Object.entries(info.files)){
    check(managed(file) && !names.has(file.toLowerCase()) && /^[a-f0-9]{64}$/.test(digest),'更新対象の一覧が不正です。'+file);
    names.add(file.toLowerCase());
  }
  for(const file of ['92_ビルドツール/build.cjs','92_ビルドツール/update.cjs','93_同梱ライブラリ/typescript/lib/typescript.js'])
    check(Object.hasOwn(info.files,file),'必須ファイルがありません。'+file);
  return info;
}
// Windows標準のZIP読取機能を使用。ZIPの名前を展開先のパスに使わず、連番の一時ファイルに読み出す。
function unpack(zip,temp,tag) {
  const prefix='TOKAI-Portal-Builder-'+tag+'/';
  const ps=String.raw`
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$arc=[IO.Compression.ZipFile]::OpenRead('release.zip')
try {
  if($arc.Entries.Count -gt 1500){throw 'Too many entries'}
  $total=0L
  $entryIndex=0
  $names=foreach($entry in $arc.Entries){
    $total+=$entry.Length
    if($total -gt 100MB){throw 'Archive too large'}
    if(!$entry.Name){continue}
    if($entry.FullName -match '[\r\n]'){throw 'Invalid ZIP name'}
    [IO.Compression.ZipFileExtensions]::ExtractToFile($entry,[string]$entryIndex+'item')
    $entryIndex++
    $entry.FullName
  }
  [IO.File]::WriteAllLines((Join-Path $PWD 'names.txt'),[string[]]$names)
} finally {$arc.Dispose()}
`;
  fs.writeFileSync(path.join(temp,'release.zip'),zip);
  const exe=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
  execFileSync(exe,['-NoProfile','-NonInteractive','-Command',ps],{cwd:temp,windowsHide:true,timeout:60000});
  const items=new Map();
  fs.readFileSync(path.join(temp,'names.txt'),'utf8').trimEnd().split(/\r?\n/).forEach((name,i)=>{
    check(name.startsWith(prefix) && !items.has(name.slice(prefix.length)),'ZIPの構成が不正です。');
    items.set(name.slice(prefix.length),path.join(temp,i+'item'));
  });
  return name=>{
    check(items.has(name),'ZIPに必要なファイルがありません。'+name);
    return fs.readFileSync(items.get(name));
  };
}
// リンク先の別プロジェクトに書き込まない。途中にあるフォルダーも確認する。
function target(root,file) {
  let full=root;
  for(const part of file.split('/')){
    full=path.join(full,part);
    const st=fs.lstatSync(full,{throwIfNoEntry:false});
    check(!st || !st.isSymbolicLink(),'リンクを含むため更新を中止しました。'+file);
  }
  return full;
}
function install(root,old,tag,read) {
  const raw=read(manifest),next=readManifest(raw);
  check(next.version===tag && newer(tag,old.version),'配布版と更新先のバージョンが一致しません。');
  const changes=[];
  for(const [file,digest] of Object.entries(next.files)){
    const data=read(file);
    check(fingerprint(data)===digest,'配布ファイルが一致しません。'+file);
    const dest=target(root,file);
    if(fs.existsSync(dest)){
      const current=fingerprint(fs.readFileSync(dest));
      if(current===digest) continue;
      check(current===old.files[file],'ローカルの変更を保護するため中止しました。'+file);
    }
    changes.push({file,data});
  }
  // 全件の確認後に交換し、バージョンは最後に確定する。配布一覧から外れたファイルは削除しない。
  changes.push({file:manifest,data:raw});
  const history=target(root,'.builder-updates');
  fs.mkdirSync(history,{recursive:true});
  const backup=fs.mkdtempSync(path.join(history,old.version+'-'));
  console.log('更新前の控え '+backup);
  const done=[];
  try {
    for(const {file,data} of changes){
      const dest=target(root,file);
      const saved=path.join(backup,file);
      fs.mkdirSync(path.dirname(saved),{recursive:true});
      fs.mkdirSync(path.dirname(dest),{recursive:true});
      const staged=saved+'.new';
      fs.writeFileSync(staged,data,{flag:'wx'});
      const existed=fs.existsSync(dest);
      if(existed) fs.copyFileSync(dest,saved,fs.constants.COPYFILE_EXCL);
      fs.renameSync(staged,dest);
      done.push({dest,saved,existed});
      check(fs.readFileSync(dest).equals(data),'書き込み後の照合に失敗しました。'+file);
    }
  } catch(error) {
    const failures=[];
    for(const {dest,saved,existed} of done.reverse()){
      try {if(existed) fs.copyFileSync(saved,dest); else fs.unlinkSync(dest);}
      catch {failures.push(dest);}
    }
    if(failures.length) throw Error('復元できなかったファイルがあります。控えを確認してください。'+failures.join(', '));
    throw Error('更新に失敗し、変更を取り消しました。'+error.message);
  }
}
async function get(url) {
  const r=await fetch(url,{headers:{'User-Agent':'TOKAI-Portal-Builder'},signal:AbortSignal.timeout(60000)});
  check(r.ok && r.url.startsWith('https://'),'GitHubから取得できません。HTTP '+r.status);
  return r;
}
async function update(root,checkOnly=false,request=get) {
  const old=readManifest(fs.readFileSync(target(root,manifest)));
  const release=await (await request('https://api.github.com/repos/'+repo+'/releases/latest')).json();
  check(!release.draft && !release.prerelease && release.tag_name?.startsWith('v'),'正式版を取得できません。');
  const tag=release.tag_name.slice(1);
  const pending=newer(tag,old.version);
  console.log('使用中 v'+old.version+' ／ GitHub最新正式版 v'+tag);
  if(!pending) return console.log('更新は不要です。');
  if(checkOnly) return console.log('新しい正式版があります。07で更新できます。');
  const name='TOKAI-Portal-Builder-'+tag+'.zip';
  const url='https://github.com/'+repo+'/releases/download/v'+tag+'/'+name;
  const asset=release.assets.find(a=>a.name===name && a.browser_download_url===url);
  check(asset && asset.size>0 && asset.size<=50*1024*1024 && /^sha256:[0-9a-f]{64}$/.test(asset.digest),'配布ZIPまたはSHA-256を確認できません。');
  const data=Buffer.from(await (await request(url)).arrayBuffer());
  check(data.length===asset.size && 'sha256:'+hash(data)===asset.digest,'配布ZIPが一致しません。');
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'tpb-update-'));
  try {
    const read=unpack(data,temp,tag);
    const lock=path.join(root,'.builder-update.lock');
    fs.mkdirSync(lock);
    try {
      check(readManifest(fs.readFileSync(target(root,manifest))).version===old.version,'別の更新が完了しています。');
      install(root,old,tag,read);
    } finally {fs.rmdirSync(lock);}
  } finally {fs.rmSync(temp,{recursive:true,force:true});}
  console.log('更新完了 v'+tag);
}
if(require.main===module) update(base,process.argv.includes('--check')).catch(error=>{
  console.error('更新エラー '+error.message);
  process.exitCode=1;
});
module.exports={update,install,newer,managed,manifest,readManifest,fingerprint};
