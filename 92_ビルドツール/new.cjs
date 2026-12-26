'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {root,ask,nested,orderName}=require('./projects.cjs');
module.exports=async function create(name) {
  if(name===undefined) name=await ask('保存先 '+root()+'\n新しいゲーム名を入力してください。空欄で中止します。');
  name=name?.trim();
  if(!name) return console.log('中止しました。');
  if(/[\\/:*?"<>|\x00-\x1f]/.test(name)||/^\.|\.$/.test(name)||/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name))
    throw Error('使用できないゲーム名です。');
  fs.mkdirSync(root(),{recursive:true});
  const dest=path.join(root(),name);
  fs.mkdirSync(dest);
  for(const dir of ['05_許可する依存関係','91_自動テスト']) fs.mkdirSync(path.join(dest,nested,dir),{recursive:true});
  const write=(file,text)=>fs.writeFileSync(path.join(dest,file),text+'\n');
  write(nested+'/'+orderName,'{"default":["Main.ts"]}');
  write('02_ソースコード/Main.ts','export function OnGameModeStarted(): void {\n  console.log("Round started");\n}');
  write('02_ソースコード/strings.json','{}');
  write(nested+'/05_許可する依存関係/標準版.txt','');
  write(nested+'/91_自動テスト/start.cjs',"module.exports = ({load}) => { load({}).OnGameModeStarted(); };");
  write('.gitignore','01_Portalアップロード用/\n04_検査結果/\n.portal-publish/');
  console.log('作成しました '+dest+'\n共通Builderの01からゲームを選択してください。');
};
