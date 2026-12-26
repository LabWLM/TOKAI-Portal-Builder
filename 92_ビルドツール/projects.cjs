'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createInterface} = require('node:readline');
const base = path.resolve(__dirname, '..');
const config = path.join(base,'projects-root.local');
const orderName = '結合するtsファイル一覧.json';
const nested = '02_ソースコード/開発設定';
const exists = fs.existsSync;

// 結合一覧の位置で新旧の日本語版・英語版を区別する。候補が複数なら誤更新を防ぐため停止。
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
// 記録済みの保存先が消えた場合は、別の場所への保存や自動再作成を避ける。
const savedRoot = () => exists(config) ? fs.readFileSync(config,'utf8').trim() : undefined;
const suggested = path.resolve(base,'..','Portalゲーム');
const fullPath = value => path.isAbsolute(value) &&
  (process.platform!=='win32' || /^(?:[a-z]:[\\/]|[\\/]{2}[^\\/]+[\\/][^\\/]+)/i.test(value));
function isFolder(value) {
  try { return fullPath(value) && fs.statSync(value).isDirectory(); }
  catch { return false; }
}
function root(createDefault=false) {
  const env=process.env.TPB_PROJECTS;
  const saved=env || savedRoot();
  // 初回だけは従来どおり既定の保存先を使用できる。
  if(saved===undefined) {
    if(createDefault) fs.mkdirSync(suggested,{recursive:true});
    return suggested;
  }
  const hint=env?'環境変数 TPB_PROJECTS を確認してください。':'00_開発環境を確認.bat で保存先を設定してください。';
  if (!isFolder(saved))
    throw Error('ゲームの保存先が見つかりません。'+saved+'\n'+hint);
  return path.normalize(saved);
}

// 同じ入力ストリームで再入力を受け付ける。入力終了は空行による中止と区別する。
async function ask(prompt,accept) {
  const rl=createInterface({input:process.stdin,output:process.stdout,crlfDelay:Infinity});
  try {
    console.log(prompt);
    for await (const line of rl) {
      try { return accept(line.trim().replace(/^"(.*)"$/, '$1')); }
      catch (error) { console.log(error.message+'\nもう一度入力してください。'); }
    }
    throw Error('入力がありません。コマンドの末尾に対象を指定してください。');
  } finally {rl.close();}
}

async function setup() {
  if (process.env.TPB_PROJECTS) { root(); return; }
  const saved=savedRoot();
  const current=saved ?? suggested;
  const missing=saved!==undefined && !isFolder(saved);
  const prompt=missing ? '以前の保存先が見つかりません。保存先のフルパスを入力してください。'
    : 'ゲームの保存先（Enterで決定、変更はフルパスを入力）';
  const dir=await ask(prompt+'\n'+current,value=>{
    if (!value && missing) throw Error('保存先を明示してください。');
    const folder=value || current;
    if (!fullPath(folder)) throw Error('保存先はフルパスで指定してください。');
    try {
      fs.mkdirSync(folder,{recursive:true});
      fs.accessSync(folder,fs.constants.W_OK);
    } catch (error) { throw Error('この場所は使えません（'+error.code+'）。別のフォルダーを指定してください。'); }
    return path.resolve(folder);
  });
  fs.writeFileSync(config,dir+'\n');
  console.log('保存先を設定しました。既存のゲームは移動しません。');
}
function find(target) {
  if(target==='.') return base;
  if(path.isAbsolute(target)) return path.resolve(target);
  if(!target || /[\\/:]/.test(target) || target==='..') throw Error('名前またはフルパスを指定してください。');
  return path.join(root(),target);
}
async function choose() {
  // 一覧を取得できなくても、明示したフルパスと付属サンプルは利用できる。
  let dir;
  try { dir=root(); } catch(error) { console.log(error.message); }
  const names=dir && exists(dir)?fs.readdirSync(dir,{withFileTypes:true})
    .filter(e=>e.isDirectory() && path.join(dir,e.name)!==base)
    .map(e=>e.name).filter(name=>layout(path.join(dir,name)))
    .sort((a,b)=>a.localeCompare(b,'ja',{numeric:true})):[];
  if(dir) console.log('保存先 '+dir);
  console.log('0. 付属サンプル');
  names.forEach((name,i)=>console.log((i+1)+'. '+name));
  return ask('信頼できるゲームの番号かフォルダーのフルパスを入力してください。空欄で中止します。',value=>{
    if(!value) return;
    if(value==='0') return base;
    if(fullPath(value)) {
      if(!layout(value)) throw Error('ゲームのフォルダーを指定してください。');
      return find(value);
    }
    if(!/^\d+$/.test(value)||!names[Number(value)-1]) throw Error('一覧にある番号を入力してください。');
    return find(names[Number(value)-1]);
  });
}
module.exports={base,root,layout,setup,find,choose,ask,nested,orderName};
