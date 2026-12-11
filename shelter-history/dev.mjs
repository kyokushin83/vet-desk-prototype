import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync,readdirSync,mkdirSync,writeFileSync,existsSync } from 'node:fs';
import { resolve,extname } from 'node:path';
import { handler } from './src/server.js';
const root=import.meta.dirname;mkdirSync(resolve(root,'.local'),{recursive:true});
const sqlite=new DatabaseSync(resolve(root,'.local/care.sqlite'));sqlite.exec('PRAGMA foreign_keys=ON;');
for(const file of readdirSync(resolve(root,'drizzle')).sort())sqlite.exec(readFileSync(resolve(root,'drizzle',file),'utf8'));
function prepared(sql){let args=[];return {bind(...v){args=v;return this},async run(){const r=sqlite.prepare(sql).run(...args);return {meta:{changes:r.changes}}},async first(){return sqlite.prepare(sql).get(...args)||null},async all(){return {results:sqlite.prepare(sql).all(...args)}}}}
const DB={prepare:prepared,async batch(statements){sqlite.exec('BEGIN');try{const r=[];for(const s of statements)r.push(await s.run());sqlite.exec('COMMIT');return r}catch(e){sqlite.exec('ROLLBACK');throw e}}};
let apiKey=process.env.ANIMAL_API_KEY||'';const envFile=resolve(root,'.env');if(!apiKey&&existsSync(envFile)){const line=readFileSync(envFile,'utf8').split(/\r?\n/).find(l=>l.startsWith('ANIMAL_API_KEY='));if(line)apiKey=line.slice(15)}
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>60000){res.writeHead(413);res.end();return}chunks.push(chunk)}const files={};function collect(directory,prefix=''){for(const entry of readdirSync(directory,{withFileTypes:true})){const f=prefix+'/'+entry.name;const full=resolve(directory,entry.name);if(entry.isDirectory())collect(full,f);else files[f]={content:readFileSync(full),type:types[extname(f)]||'application/octet-stream'}}}collect(resolve(root,'public'));const headers=new Headers();for(const [k,v]of Object.entries(req.headers))if(v)headers.set(k,Array.isArray(v)?v.join(','):v);const request=new Request(`http://127.0.0.1:8770${req.url}`,{method:req.method,headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks),duplex:'half'}:{})});const response=await handler(request,{DB,FILES:files,DEMO_MODE:'true',LOCAL_SETUP:'true',ANIMAL_API_KEY:apiKey,saveKey:async(key)=>{writeFileSync(envFile,`ANIMAL_API_KEY=${key}\n`);apiKey=key}},{waitUntil:()=>{}});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()))}catch{res.writeHead(500);res.end('Server error')}});
server.listen(8770,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:8770'));
