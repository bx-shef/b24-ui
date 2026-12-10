const { run } = require('./lib.js');
const vps = process.argv[2] ? process.argv[2].split(',') : undefined; const themes = process.argv[3] ? process.argv[3].split(',') : undefined;
const only = process.argv[4] ? new RegExp(process.argv[4]) : undefined;
run(require('./sc-templates.js'), { viewports: vps, themes, outName: process.argv[5] || 'templates.json', only });
