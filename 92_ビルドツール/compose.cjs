'use strict';
const cfg=require('./layout.cjs');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const read = file => new TextDecoder('utf-8', {fatal: true}).decode(fs.readFileSync(file));
const json = file => JSON.parse(read(file));

function plan(update = false) {
  const order = json(cfg.order);
  assert(order && !Array.isArray(order) && Array.isArray(order.default), cfg.order+' に default が必要です。');
  const files = [];
  function scan(dir) {
    for (const e of fs.readdirSync(cfg.src+'/' + dir, {withFileTypes:true})) {
      const file = dir + e.name;
      assert(!e.isSymbolicLink(), 'リンクは使えません '+cfg.src+'/' + file);
      if (cfg.src+'/'+file===cfg.skip) continue;
      if (e.isDirectory()) scan(file + '/');
      else if (/\.ts$/i.test(file)) {
        assert(!/\.d\.ts$/i.test(file) && !/[\s#]/.test(file), 'Unsupported path: ' + file);
        files.push(file);
      }
    }
  }
  scan('');
  for (const [profile, parts] of Object.entries(order)) {
    assert(/^[a-z][a-z0-9_-]*$/.test(profile) && !/^(all|con|prn|aux|nul|com\d|lpt\d)$/.test(profile), 'Invalid profile: ' + profile);
    assert(Array.isArray(parts) && new Set(parts).size === parts.length, 'Duplicate or invalid list: ' + profile);
    for (const file of parts) assert(files.includes(file), 'Missing source: ' + file);
  }
  const known = new Set(Object.values(order).flat());
  const missing = files.filter(f => !known.has(f)).sort();
  if (missing.length && update) {
    // 新規ファイルだけを末尾に追加し、初期化に影響する既存の結合順を保持する。
    order.default.push(...missing);
    fs.writeFileSync(cfg.order, JSON.stringify(order, null, 2) + '\n');
    console.log('標準版の末尾に追加しました。結合の順番を確認してください。', missing.join(', '));
  } else assert(!missing.length, '登録先 '+cfg.order+'  ' + missing.join(', '));
  return order;
}

function compose(parts, ts) {
  const ranges = [];
  let line = 1;
  const script = parts.map(file => {
    const text = read(cfg.src+'/' + file).replace(/\r\n?/g, '\n');
    const fragment = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const err = fragment.parseDiagnostics[0];
    if (err) throw Error(file + ':' + (fragment.getLineAndCharacterOfPosition(err.start).line+1) +
      ' ' + ts.flattenDiagnosticMessageText(err.messageText, '\n'));
    // A separator prevents a leading "(" or "[" from continuing the previous expression.
    const body = (text.endsWith('\n') ? text : text + '\n') + ';\n';
    const end = line + body.split('\n').length - 2;
    ranges.push([line, end, file]);
    line = end + 1;
    return body;
  }).join('');
  const strings = require('./strings.cjs').parse(read(cfg.src+'/strings.json'));
  return {script, ranges, strings};
}
module.exports = {plan, compose, json};
