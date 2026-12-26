'use strict';
// One CLI invocation handles one project. Load this after selecting the project.
const {layout,base}=require('./projects.cjs');
module.exports=layout(process.cwd()) || layout(base);
