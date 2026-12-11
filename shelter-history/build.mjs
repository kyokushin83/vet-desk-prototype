import { readFileSync,readdirSync,mkdirSync,writeFileSync } from 'node:fs';
import { resolve,extname } from 'node:path';
const root=import.meta.dirname;const out=resolve(root,'dist');mkdirSync(resolve(out,'server'),{recursive:true});mkdirSync(resolve(out,'.openai'),{recursive:true});
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2'};const files={};
for(const name of readdirSync(resolve(root,'public'))){const binary=extname(name)==='.woff2';files['/'+name]={content:binary?readFileSync(resolve(root,'public',name)).toString('base64'):readFileSync(resolve(root,'public',name),'utf8'),type:types[extname(name)]||'text/plain',binary}}
const seed=readFileSync(resolve(root,'src/seed.js'),'utf8').replace(/export /g,'');const server=readFileSync(resolve(root,'src/server.js'),'utf8').replace(/^import .*\n/,'').replace('export async function handler','async function handler');
writeFileSync(resolve(out,'server/index.js'),`${seed}\n${server}\nconst packed=${JSON.stringify(files)};const FILES=Object.fromEntries(Object.entries(packed).map(([k,v])=>[k,{...v,content:v.binary?Uint8Array.from(atob(v.content),c=>c.charCodeAt(0)):v.content}]));\nexport default {fetch(request,env,ctx){return handler(request,{...env,FILES},ctx)}};\n`);
writeFileSync(resolve(out,'.openai/hosting.json'),readFileSync(resolve(root,'.openai/hosting.json')));
mkdirSync(resolve(out,'drizzle'),{recursive:true});
for(const name of readdirSync(resolve(root,'drizzle')))writeFileSync(resolve(out,'drizzle',name),readFileSync(resolve(root,'drizzle',name)));
console.log('Worker build ready: dist/server/index.js');
