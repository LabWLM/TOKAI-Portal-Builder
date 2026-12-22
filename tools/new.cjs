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
  for (const file of ['tools','vendor','README-ja.md','README.md','.gitignore','.gitattributes','THIRD-PARTY.md','LICENSE',
    'Docs.bat','Build.bat','Verify.bat','Check.bat','Setup.bat','NewProject.bat','UpdateOrder.bat']) {
    fs.cpSync(file,path.join(dest,file),{recursive:true});
  }
  for (const dir of ['src','contracts','tests']) fs.mkdirSync(path.join(dest,dir));
  const write = (file,text) => fs.writeFileSync(path.join(dest,file),text+'\n');
  write('order.json','{\n  "default": ["Main.ts"]\n}');
  write('src/Main.ts','export function OnGameModeStarted(): void {\n  console.log("Round started");\n}');
  write('src/strings.json','{}');
  write('contracts/default.txt','');
  write('tests/start.cjs', "module.exports = ({load}) => { load({}).OnGameModeStarted(); };");
  console.log('Created '+dest+'. Run Setup.bat there.');
};
