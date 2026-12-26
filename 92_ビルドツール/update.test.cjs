'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {update,newer,managed,manifest,fingerprint,readManifest}=require('./update.cjs');
const base=path.resolve(__dirname,'..');
async function test(tmp){
  const root=path.join(tmp,'旧 Builder'), info=readManifest(fs.readFileSync(path.join(base,manifest)));
  const tag=info.version;
  const prefix='TOKAI-Portal-Builder-'+tag;
  const write=(dir,file,data)=>{
    const dest=path.join(dir,file);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,data);
  };
  const read=f=>fs.readFileSync(path.join(root,f));
  const source=path.join(tmp,prefix);
  assert(newer('1.10.0','1.9.9') && !newer('2.0.0','2.0.1'));
  const keep=['projects-root.local','sdk/custom.txt','02_ソースコード/Main.ts','02_ソースコード/strings.json',
    '01_Portalアップロード用/標準版/script.ts','ゲーム A/src/Main.ts','結合するtsファイル一覧.json','92_ビルドツール/任意.local'];
  for(const file of keep){
    assert(!managed(file));
    write(root,file,'手元の内容');
    write(source,file,'上書き禁止');
  }
  const old={version:'1.2.1',files:{...info.files}};
  const changed=['README.md','92_ビルドツール/update.cjs'];
  for(const [file,digest] of Object.entries(info.files)){
    const data=fs.readFileSync(path.join(base,file));
    assert.equal(fingerprint(data),digest,file);
    write(source,file,data);
    const before=changed.includes(file)?Buffer.from('旧 '+file):data;
    write(root,file,before);
    old.files[file]=fingerprint(before);
  }
  write(root,manifest,JSON.stringify(old));
  write(source,manifest,JSON.stringify(info));
  execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-a','-cf','test.zip',prefix],{cwd:tmp,windowsHide:true});
  const data=fs.readFileSync(path.join(tmp,'test.zip'));
  const name=prefix+'.zip',url='https://github.com/LabWLM/TOKAI-Portal-Builder/releases/download/v'+tag+'/'+name;
  const asset={name,browser_download_url:url,size:data.length,digest:'sha256:'+require('node:crypto').createHash('sha256').update(data).digest('hex')};
  const release={tag_name:'v'+tag,assets:[asset]};
  let downloads=0;
  const request=async u=>u===url?{arrayBuffer(){downloads++;return data;}}:{json:()=>release};
  const run=()=>update(root,false,request);
  await update(root,true,request);
  assert.equal(downloads,0);
  release.prerelease=true;
  await assert.rejects(run,/正式版/);
  release.prerelease=false;
  const valid=asset.digest;
  asset.digest='sha256:'+'0'.repeat(64);
  await assert.rejects(run,/ZIPが一致/);
  asset.digest=valid;
  write(root,changed[1],'利用者変更');
  await assert.rejects(run,/ローカルの変更/);
  assert.equal(read(changed[0]).toString(),'旧 '+changed[0]);
  write(root,changed[1],'旧 '+changed[1]);
  const rename=fs.renameSync;
  fs.renameSync=(a,b)=>{
    if(b===path.join(root,changed[1])) throw Error('模擬障害');
    return rename(a,b);
  };
  try {await assert.rejects(run,/取り消しました。模擬障害/);}
  finally {fs.renameSync=rename;}
  assert.equal(JSON.parse(read(manifest)).version,old.version);
  for(const file of changed) assert.equal(read(file).toString(),'旧 '+file);
  await run();
  for(const file of keep) assert.equal(read(file).toString(),'手元の内容');
  for(const [file,digest] of Object.entries(info.files)) assert.equal(fingerprint(read(file)),digest,file);
  assert.equal(JSON.parse(read(manifest)).version,tag);
  const count=downloads;
  await run();
  release.tag_name='v1.2.1';
  await run();
  assert.equal(downloads,count);
  console.log('PASS update, settings, projects, version order, digest, local edits and rollback');
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tpb-更新-'));
test(tmp).finally(()=>fs.rmSync(tmp,{recursive:true,force:true})).catch(e=>{ console.error(e);process.exitCode=1; });
