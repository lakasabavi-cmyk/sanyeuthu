import {cpSync, mkdirSync, rmSync, existsSync} from 'node:fs';
rmSync('www', {recursive: true, force: true});
mkdirSync('www', {recursive: true});
for (const p of ['index.html','manifest.json','css','js','img','privacy.html','delete-account.html','licenses.html']) {
  if (existsSync(p)) cpSync(p, 'www/' + p, {recursive: true});
}
console.log('www built');
