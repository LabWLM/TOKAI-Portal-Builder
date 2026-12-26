'use strict';
// 配布担当者用。更新機能の必須ファイルとGit追跡中の配布対象だけを登録する。
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {manifest,readManifest,managed,fingerprint}=require('./update.cjs');
process.chdir(require('node:path').resolve(__dirname,'..'));
const version=process.argv[2];
if(!version) throw Error('例 node 92_ビルドツール/release.cjs 1.3.0');
const files={};
const required=['update.cjs','update.test.cjs','release.cjs'].map(f=>'92_ビルドツール/'+f);
for(const file of [...new Set(required.concat(execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(managed)))].sort())
  files[file]=fingerprint(fs.readFileSync(file));
const data=JSON.stringify({version,files},null,2)+'\n';
readManifest(data);
fs.writeFileSync(manifest,data);
console.log('v'+version+' '+Object.keys(files).length+' files');
