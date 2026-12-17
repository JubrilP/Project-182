import {readFile,writeFile,mkdir,rm,cp,readdir} from 'node:fs/promises';
import {extname} from 'node:path';
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg'};
const assets={};
const names=['index.html','expansion.css','expansion.js','sync-core.js','sync.js','push.js','manifest.webmanifest','sw.js','icon-192.png','icon-512.png',...(await readdir('assets')).map(x=>'assets/'+x)];
for(const name of names){const ext=extname(name),type=types[ext];if(!type)continue;const binary=ext==='.png'||ext==='.jpg';assets['/'+name]={type,binary,data:await readFile(name,binary?'base64':'utf8')}}
await rm('dist',{recursive:true,force:true});await mkdir('dist/server',{recursive:true});await writeFile('dist/server/index.js',(await readFile('worker/push.js','utf8'))+'\n'+(await readFile('worker/index.js','utf8'))+'\nconst ASSETS = '+JSON.stringify(assets)+';\n');await cp('drizzle','dist/drizzle',{recursive:true});
console.log('Built worker with '+Object.keys(assets).length+' assets; configure trusted authentication and D1 binding before deployment.');
