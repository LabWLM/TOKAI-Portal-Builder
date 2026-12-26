'use strict';
let cfg,folder;
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const ts = require('../93_同梱ライブラリ/typescript');

function sdkConfig() {
  const desktop = path.join(os.homedir(),'Desktop');
  const candidates = process.env.PORTAL_SDK ? [process.env.PORTAL_SDK] :
    ['sdk',path.join(__dirname,'..','sdk'), ...(fs.existsSync(desktop) ? fs.readdirSync(desktop)
      .filter(f=>/^PortalSDK[ _-]/i.test(f)).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}))
      .map(f=>path.join(desktop,f)) : [])];
  const dir = candidates.find(d => fs.existsSync(path.join(d,'tsconfig.json')) &&
    fs.existsSync(path.join(d,'code/types/mod/index.d.ts')));
  assert(dir,'Set PORTAL_SDK to the SDK folder containing tsconfig.json and code/types/mod/index.d.ts.');
  return path.resolve(dir,'tsconfig.json');
}

function inspect(config, file, ranges) {
  const configData = {extends:config, files:[file], include:[], compilerOptions:{
    module:'esnext', moduleResolution:'bundler', strict:true, noEmit:true, incremental:false
  }};
  const opts = ts.parseJsonConfigFileContent(configData, ts.sys, path.dirname(file));
  const program = ts.createProgram(opts.fileNames, opts.options);
  const source = program.getSourceFile(file);
  const checker = program.getTypeChecker();
  const origin = pos => {
    const {line, character} = source.getLineAndCharacterOfPosition(pos);
    const part = ranges.find(r=>line+1<=r[1]);
    return part ? cfg.src+'/'+part[2]+':'+(line+2-part[0])+':'+(character+1)+' (script.ts:'+(line+1)+')' : 'script.ts:'+(line+1);
  };
  const errors = [...opts.errors,...ts.getPreEmitDiagnostics(program)].map(d=>{
    const where = d.file===source ? origin(d.start) : d.file?.fileName || 'SDK';
    return where+' TS'+d.code+' '+ts.flattenDiagnosticMessageText(d.messageText,'\n');
  });
  const mod = checker.resolveName('mod',source,ts.SymbolFlags.Namespace,false);
  const events = mod && checker.getExportsOfModule(mod).find(s=>s.name==='EventHandlerSignatures');
  assert(events,'SDK needs mod.EventHandlerSignatures');
  const expected = new Map(checker.getExportsOfModule(events).map(s=>[s.name,s]));
  const exported = [];
  function visit(node) {
    if ((ts.isImportDeclaration(node) && node.moduleSpecifier.text !== 'modlib') ||
        ts.isExportDeclaration(node) || ts.isExportAssignment(node) || ts.isImportEqualsDeclaration(node) ||
        (ts.isCallExpression(node) && (node.expression.kind===ts.SyntaxKind.ImportKeyword ||
          node.expression.getText(source)==='require'))) {
      errors.push(origin(node.getStart(source))+' Use shared declarations, only import modlib.');
    }
    if (ts.canHaveModifiers(node) && ts.getModifiers(node)?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword)
        && node.parent===source) {
      const name = node.name?.getText(source);
      const event = expected.get(name);
      if (!ts.isFunctionDeclaration(node) || !node.body || !event ||
          node.modifiers.some(m=>m.kind===ts.SyntaxKind.DefaultKeyword) ||
          !checker.isTypeAssignableTo(checker.getTypeAtLocation(node.name),checker.getTypeOfSymbolAtLocation(event,node))) {
        errors.push(origin(node.getStart(source))+' Invalid SDK event: '+(name||node.getText(source).slice(0,50)));
      } else exported.push(name);
    }
    ts.forEachChild(node,visit);
  }
  visit(source);
  if (!exported.length) errors.push('Export at least one SDK event function.');
  if (errors.length) throw Error(errors.join('\n'));
  console.log('PASS strict + SDK events: '+exported.join(', '));
  return program;
}

async function test(script, strings, profile) {
  const tests = fs.existsSync(cfg.tests) ? fs.readdirSync(cfg.tests).filter(f=>f.endsWith('.cjs')).sort() : [];
  if (!tests.length) {console.warn('テストがありません '+cfg.tests+'/*.cjs'); return;}
  const js = ts.transpileModule(script,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
  const code = new vm.Script(js,{filename:'script.js'});
  function load(mod, modlib={}) {
    const api = {};
    code.runInNewContext({exports:api, mod, console, require:id=>{
      assert.equal(id,'modlib');
      return modlib;
    }},{timeout:5000});
    return api;
  }
  // Share the compiler only while running the selected project's tests.
  const compiler=require.resolve('../93_同梱ライブラリ/typescript');
  const hooks=require('node:module').registerHooks({resolve(id,ctx,next){
    if(id==='typescript' || /^(?:\.\.\/)+(?:vendor|93_同梱ライブラリ)\/typescript(?:\/lib\/typescript(?:\.js)?)?$/.test(id))
      return next(compiler,ctx);
    return next(id,ctx);
  }});
  try {
    for (const name of tests) {
      await require(path.resolve(cfg.tests,name))({load,profile,script,strings});
      console.log('PASS '+cfg.tests+'/'+name);
    }
  } finally {hooks.deregister();}
}

async function main() {
  const args = process.argv.slice(2).filter(a=>a!=='--no-pause');
  const [mode='build',selected='default']=args;
  const projects=require('./projects.cjs');
  assert(Number(process.versions.node.split('.')[0])>=24,'Node.js 24 以降が必要です。');
  if (mode==='new') {
    let name=args[1];
    if (name===undefined) {
      name='PortalGame';
      for(let i=2;fs.existsSync(projects.find(name));i++) name='PortalGame-'+i;
    }
    return require('./new.cjs')(name==='--choose'?undefined:name);
  }
  // バッチの対話選択と、対象省略時にサンプルを処理する従来のCLIを区別する。
  const target=args[mode==='line'?3:2] ?? '.';
  if (mode==='setup' && target==='--choose') await projects.setup();
  const project=target==='--choose'
    ? (mode==='setup'?projects.base:await projects.choose()) : projects.find(target);
  if (!project) return console.log('中止しました。');
  const layout=projects.layout(project);
  assert(layout,'対象のソースと結合一覧が見つかりません。 '+project);
  console.log('対象 '+project);
  process.chdir(project);
  cfg=require('./layout.cjs');
  folder=require('./profile-folder.cjs');
  const {plan,compose}=require('./compose.cjs');
  const dependencies=require('./dependencies.cjs');
  // 配列形式ではConquest専用の結合順、BOT切替、回帰試験を維持する。
  if (Array.isArray(require('./compose.cjs').json(cfg.order))) {
    return require('./conquest.cjs')(mode,selected,project);
  }
  if (mode==='line') {
    const profile = args[2] || 'default';
    assert(/^[a-z][a-z0-9_-]*$/.test(profile),'Invalid profile');
    const line = Number(selected);
    const ranges = require('./compose.cjs').json(cfg.logs+'/'+folder(profile)+'/built-lines.json');
    const part = ranges.find(([a,b])=>line>=a && line<=b);
    assert(Number.isInteger(line) && part,'Line outside the last build');
    console.log(line===part[1] ? 'Separator after '+part[2] : cfg.src+'/'+part[2]+':'+(line-part[0]+1));
    return;
  }
  assert(['setup','order','check','build','lock','verify','docs'].includes(mode),'Unknown command: '+mode);
  const order = plan(mode==='order');
  if (mode==='order') return;
  const config = sdkConfig();
  console.log('Node '+process.version+' / TypeScript '+ts.version+' / '+config);
  const profiles = selected==='all' || mode==='verify' || mode==='docs' ? Object.keys(order) : [selected];
  const results = [];
  for (const profile of profiles) {
    assert(Object.hasOwn(order,profile),'Unknown profile: '+profile);
    const dir = cfg.logs+'/'+folder(profile);
    console.log('Checking '+profile);
    fs.mkdirSync(dir,{recursive:true});
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'tpb-'));
    try {
      const {script,ranges,strings} = compose(order[profile],ts);
      const file = path.join(tmp,'script.ts');
      fs.writeFileSync(file,script);
      fs.writeFileSync(dir+'/lines.json',JSON.stringify(ranges,null,2)+'\n');
      const program = inspect(config,file,ranges);
      dependencies(ts,program,file,ranges,profile,mode==='lock',strings);
      if (mode==='build' || mode==='verify') await test(script,strings,profile);
      results.push({profile,script,strings,ranges});
      fs.writeFileSync(dir+'/latest.txt','PASS '+mode+'\n');
    } catch (e) {
      fs.writeFileSync(dir+'/latest.txt','FAIL '+mode+'\n'+e.message+'\n');
      throw e;
    } finally {
      fs.rmSync(tmp,{recursive:true,force:true});
    }
  }
  if (mode==='build' || mode==='verify') {
    try {
      require('./publish.cjs')(results.map(({profile,script,strings,ranges})=>({
        folder:folder(profile),ranges,
        bytes:{'script.ts':script,'strings.json':JSON.stringify(strings,null,2)+'\n'}
      })));
    } catch (error) {
      for (const {profile} of results) {
        fs.writeFileSync(cfg.logs+'/'+folder(profile)+'/latest.txt','FAIL output: '+error.message+'\n');
      }
      throw error;
    }
    for (const {profile} of results) console.log('生成 '+cfg.dist+'/'+folder(profile)+'/script.ts + strings.json');
  }
  console.log('PASS '+mode);
}
main().catch(e=>{console.error('FAIL: '+e.message); process.exitCode=1;});
