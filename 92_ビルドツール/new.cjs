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
  for (const file of ['92_ビルドツール','93_同梱ライブラリ','00_使い方.md','README.md','.gitignore','.gitattributes','THIRD-PARTY.md','LICENSE',
    '03_開発資料を自動生成.bat','01_Portal用script.tsファイルを生成.bat','04_全バージョンのscript.tsを生成・テスト.bat','02_ソースコードを検査.bat','00_開発環境を確認.bat','06_新規プロジェクトを作成.bat','05_追加したtsファイルを登録.bat']) {
    fs.cpSync(file,path.join(dest,file),{recursive:true});
  }
  for (const dir of ['02_ソースコード','05_許可する依存関係','91_自動テスト']) fs.mkdirSync(path.join(dest,dir));
  const write = (file,text) => fs.writeFileSync(path.join(dest,file),text+'\n');
  write('結合するtsファイル一覧.json','{\n  "default": ["Main.ts"]\n}');
  write('02_ソースコード/Main.ts','export function OnGameModeStarted(): void {\n  console.log("Round started");\n}');
  write('02_ソースコード/strings.json','{}');
  write('05_許可する依存関係/標準版.txt','');
  write('91_自動テスト/start.cjs', "module.exports = ({load}) => { load({}).OnGameModeStarted(); };");
  console.log('Created '+dest+'. Run 00_開発環境を確認.bat there.');
};
