'use strict';
// Conquest uses an ordered array with BOT hooks and project-specific tests.
// Do not reinterpret that list as a generic project or change its contracts.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
module.exports=function runConquest(mode,selected,project) {
  const tools=path.join(project,'92_ビルドツール');
  for(const file of ['build.cjs','profile.cjs','bot-folder.cjs','regression.cjs']){
    if(!fs.existsSync(path.join(tools,file))) throw Error('配列形式にはConquest専用のビルドツールが必要です。');
  }
  if(!['check','build','docs','verify','setup'].includes(mode))
    throw Error('この操作はConquest専用のツールで実行してください。結合一覧は変更していません。');
  const profile=selected==='default'?'standard':selected;
  if(!['standard','custom','all'].includes(profile)) throw Error('standard / custom / all を指定してください。');
  const command=mode==='setup'?'check':mode;
  const profiles=mode==='verify'||mode==='docs'||profile==='all'?['standard','custom']:[profile];
  console.log('Conquest専用ツールを使用 '+command+' '+profiles.join(', '));
  // Use its existing all-profile transaction for release verification.
  for(const id of command==='verify'?['all']:profiles)
    execFileSync(process.execPath,[path.join(tools,'build.cjs'),command,id],{cwd:project,stdio:'inherit',windowsHide:true});
};
