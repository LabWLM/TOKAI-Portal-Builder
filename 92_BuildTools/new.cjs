'use strict';
const fs = require('node:fs');
const path = require('node:path');

// Always create a sibling, never merge with an existing project.
module.exports = function create(name) {
  if (name === undefined) {
    name='PortalGame';
    for(let n=2;fs.existsSync('../'+name);n++) name='PortalGame-'+n;
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(name)) throw Error('Use letters, digits, "-" or "_" for the new folder.');
  const dest = path.resolve('..',name);
  fs.mkdirSync(dest);
  for (const file of ['92_BuildTools','93_同梱ライブラリ','00_使い方.md','README.md','.gitignore','.gitattributes','THIRD-PARTY.md','LICENSE',
    '03_全構成の資料を更新.bat','01_標準版を作成.bat','04_全構成を作成・回帰試験.bat','02_標準版を検査.bat','00_環境を確認.bat','06_新規プロジェクトを作成.bat','05_結合順序に追加.bat']) {
    fs.cpSync(file,path.join(dest,file),{recursive:true});
  }
  for (const dir of ['02_編集用ソース','05_依存許可一覧','91_回帰テスト']) fs.mkdirSync(path.join(dest,dir));
  const write = (file,text) => fs.writeFileSync(path.join(dest,file),text+'\n');
  write('結合順序.json','{\n  "default": ["Main.ts"]\n}');
  write('02_編集用ソース/Main.ts','export function OnGameModeStarted(): void {\n  console.log("Round started");\n}');
  write('02_編集用ソース/strings.json','{}');
  write('05_依存許可一覧/標準版.txt','');
  write('91_回帰テスト/start.cjs', "module.exports = ({load}) => { load({}).OnGameModeStarted(); };");
  console.log('Created '+dest+'. Run 00_環境を確認.bat there.');
};
