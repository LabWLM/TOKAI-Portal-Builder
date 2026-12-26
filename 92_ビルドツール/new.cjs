'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {root,ask,nested,orderName}=require('./projects.cjs');
// 名前の長さは新規作成時だけ制限し、既存ゲームの読み込みには適用しない。
function reserve(name) {
  if(!name) return;
  if(name.length>60) throw Error('ゲーム名は60文字以内にしてください。');
  if(/[\\/:*?"<>|\x00-\x1f]/.test(name)||/^\.|\.$/.test(name)||/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name))
    throw Error('使用できないゲーム名です。記号、先頭と末尾のピリオド、予約名を確認してください。');
  const dest=path.join(root(true),name);
  // 先に同名フォルダーを確認するだけでは、同時実行時の上書きを防げない。
  try { fs.mkdirSync(dest); }
  catch(error) {
    if(error.code==='EEXIST') throw Error('同じ名前が既にあります。別の名前にしてください。');
    throw error;
  }
  return dest;
}
module.exports=async function create(name) {
  const parent=root();
  const dest=name===undefined
    ? await ask('保存先 '+parent+'\n新しいゲーム名を入力してください。空欄で中止します。',reserve)
    : reserve(name.trim());
  if(!dest) return console.log('中止しました。');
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
