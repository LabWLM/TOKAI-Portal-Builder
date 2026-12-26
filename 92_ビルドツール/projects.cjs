'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createInterface} = require('node:readline');
const base = path.resolve(__dirname, '..');
const config = path.join(base,'projects-root.local');
const orderName = '結合するtsファイル一覧.json';
const nested = '02_ソースコード/開発設定';
const exists = fs.existsSync;

function layout(dir) {
  const has = file => exists(path.join(dir,file));
  const variants = [
    [nested+'/'+orderName, nested+'/',false],
    [orderName, '',false],
    ['src/_build/order.json','src/_build/',true],
    ['order.json','',true]
  ].filter(([file,,en])=>has(file) && has(en?'src':'02_ソースコード'));
  if (!variants.length) return;
  if (variants.length>1) throw Error('設定が複数あります。対象を確認してください。 '+dir);
  const [order,prefix,en]=variants[0];
  return {
    order, en, skip:prefix.slice(0,-1), src:en?'src':'02_ソースコード',
    dist:en?'dist':'01_Portalアップロード用', logs:en?'logs':'04_検査結果',
    docs:en?'docs':'03_開発資料', tests:prefix+(en?'tests':'91_自動テスト'),
    contracts:prefix+(en?'contracts':'05_許可する依存関係')
  };
}
function root() {
  const saved = exists(config) && fs.readFileSync(config,'utf8').trim();
  const value = process.env.TPB_PROJECTS || saved || path.resolve(base,'..','Portalゲーム');
  if (!path.isAbsolute(value)) throw Error('保存先はフルパスで指定してください。');
  return path.normalize(value);
}
async function ask(prompt) {
  const rl=createInterface({input:process.stdin,output:process.stdout});
  try {
    console.log(prompt);
    for await (const line of rl) return line.trim().replace(/^"(.*)"$/, '$1');
    throw Error('入力がありません。コマンドの末尾に対象を指定してください。');
  } finally {rl.close();}
}
async function setup() {
  if (process.env.TPB_PROJECTS) return;
  const current=root();
  const dir=await ask('ゲームの保存先（Enterで決定、変更はフルパスを入力）\n'+current) || current;
  if (!path.isAbsolute(dir)) throw Error('保存先はフルパスで指定してください。');
  fs.mkdirSync(dir,{recursive:true});
  fs.accessSync(dir,fs.constants.W_OK);
  fs.writeFileSync(config,path.resolve(dir)+'\n');
  console.log('保存先を設定しました。既存のゲームは移動しません。');
}
function find(target) {
  if(target==='.') return base;
  if(path.isAbsolute(target)) return path.resolve(target);
  if(!target || /[\\/:]/.test(target) || target==='..') throw Error('名前またはフルパスを指定してください。');
  return path.join(root(),target);
}
async function choose() {
  const dir=root();
  const names=exists(dir)?fs.readdirSync(dir,{withFileTypes:true})
    .filter(e=>e.isDirectory() && path.join(dir,e.name)!==base)
    .map(e=>e.name).filter(name=>layout(path.join(dir,name)))
    .sort((a,b)=>a.localeCompare(b,'ja',{numeric:true})):[];
  console.log('保存先 '+dir+'\n0. 付属サンプル');
  names.forEach((name,i)=>console.log((i+1)+'. '+name));
  const value=await ask('信頼できるゲームの番号かフォルダーのフルパスを入力してください。空欄で中止します。');
  if(!value) return;
  if(value==='0') return base;
  if(path.isAbsolute(value)) return find(value);
  if(!/^\d+$/.test(value)||!names[Number(value)-1]) throw Error('番号を確認してください。');
  return find(names[Number(value)-1]);
}
module.exports={base,root,layout,setup,find,choose,ask,nested,orderName};
