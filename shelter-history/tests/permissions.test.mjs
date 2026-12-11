import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync,readdirSync } from 'node:fs';
import { handler } from '../src/server.js';
const sqlite=new DatabaseSync(':memory:');
for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).sort())sqlite.exec(readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'));
function statement(sql){let values=[];return {bind(...args){values=args;return this},async run(){return {meta:{changes:sqlite.prepare(sql).run(...values).changes}}},async all(){return {results:sqlite.prepare(sql).all(...values)}},async first(){return sqlite.prepare(sql).get(...values)||null}}}
const DB={prepare:statement,async batch(list){sqlite.exec('BEGIN');try{const out=[];for(const s of list)out.push(await s.run());sqlite.exec('COMMIT');return out}catch(e){sqlite.exec('ROLLBACK');throw e}}};
const env={DB,DEMO_MODE:'true',FILES:{}};const origin='http://127.0.0.1:8770';
async function request(path,method='GET',data,cookie,custom={}){const headers={'content-type':'application/json',origin,...custom};if(cookie)headers.cookie=cookie;const response=await handler(new Request(origin+path,{method,headers,...(data?{body:JSON.stringify(data)}:{})}),env,{});return {status:response.status,data:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]}}
async function login(account){const r=await request('/api/login','POST',{account,password:'care-demo'});assert.equal(r.status,200);return r.cookie}
test('scope, authorship, role permissions and immutable history',async()=>{
 assert.equal((await request('/api/workspace')).status,401);
 const center=await login('centerA'),other=await login('centerB'),vet=await login('vetA'),gov=await login('government');
 const a=await request('/api/workspace','GET',null,center),b=await request('/api/workspace','GET',null,other),g=await request('/api/workspace','GET',null,gov);
 assert.ok(a.data.animals.length>0);assert.ok(a.data.animals.every(x=>x.centerId==='demo-a'));assert.ok(b.data.animals.every(x=>x.centerId==='demo-b'));assert.ok(g.data.animals.every(x=>x.centerId==='demo-a'));
 const before=a.data.events.length;
 assert.equal((await request('/api/animals/demo-other/events','POST',{kind:'관찰',title:'타 센터 접근',body:'금지'},center)).status,404);
 assert.equal((await request('/api/animals/demo-cloud/events','POST',{kind:'진료',title:'권한 없는 진료',s:'금지'},center)).status,403);
 assert.equal((await request('/api/animals/demo-cloud/events','POST',{kind:'돌봄',title:'정부 입력',meal:'정상',water:'정상',stool:'정상',activity:'보통'},gov)).status,403);
 assert.equal((await request('/api/animals/demo-cloud/events','POST',{kind:'진료',title:'수의사 진료',s:'가상 증상',a:'가상 평가',weight:'8.5',author:'위조된 작성자'},vet)).status,201);
 assert.equal((await request('/api/animals/demo-cloud/events','POST',{kind:'확인의견',title:'이력 확인',body:'관할 지자체 확인'},gov)).status,201);
 let state=(await request('/api/workspace','GET',null,center)).data;
 assert.equal(state.events.length,before+2);assert.equal(state.events.find(e=>e.data.title==='수의사 진료').author,'이수의');assert.equal(state.animals.find(x=>x.id==='demo-cloud').weight,'8.5');
 assert.equal((await request('/api/animals/demo-cloud/events','POST',{kind:'상태변경',title:'사망',status:'자연사',body:'경위'},center)).status,400);
 assert.equal((await request('/api/animals/demo-cloud/events','POST',{kind:'상태변경',title:'입양',status:'입양',body:'가상 인계 사실'},center)).status,201);
 assert.equal((await request('/api/animals/demo-cloud/events','POST',{kind:'진료',title:'종결 후 진료',s:'추가'},vet)).status,400);
 state=(await request('/api/workspace','GET',null,gov)).data;assert.equal(state.animals.find(x=>x.id==='demo-cloud').status,'입양');assert.ok(state.events.find(e=>e.data.title==='수의사 진료'));
 assert.equal((await request('/api/animals/demo-cloud/events','POST',{kind:'관찰',title:'교차 출처'},center,{origin:'https://evil.example'})).status,403);
 const r=await request('/api/animals','POST',{name:'가상 신규 동물',species:'개',sex:'미상',enteredAt:new Date().toISOString().slice(0,10),health:'관찰 필요'},center);assert.equal(r.status,201);
 assert.equal((await request('/api/animals/'+r.data.animalId+'/events','POST',{kind:'관찰',title:'타 센터 접근'},other)).status,404);
});
test('production mode fails closed for unassigned identities',async()=>{
 const response=await handler(new Request(origin+'/api/workspace',{headers:{'oai-authenticated-user-id':'unassigned-user'}}),{...env,DEMO_MODE:'false'},{});assert.equal(response.status,403);
});
test('public sync paginates, deduplicates and preserves local clinical histories',async()=>{
 const originalFetch=globalThis.fetch;const originalKey=env.ANIMAL_API_KEY;env.ANIMAL_API_KEY='test-key-not-a-real-credential';
 let pages=0;
 globalThis.fetch=async(input)=>{const u=new URL(input);let items,total;
  if(u.pathname.endsWith('shelter_v2')){items=[{careRegNo:'123',careNm:'가상 공공 보호소'}];total=1}
  else{pages++;const p=Number(u.searchParams.get('pageNo'));items=[{desertionNo:String(p),careRegNo:'123',kindNm:'[개] 믹스견',sexCd:'M',age:'2024년생',happenDt:'20261201',processState:'보호중',noticeNo:'테스트-'+p}];total=2}
  return new Response(JSON.stringify({response:{header:{resultCode:'00'},body:{items:{item:items},totalCount:total}}}),{headers:{'content-type':'application/json'}})
 };
 try{
  const center=await login('centerA'),vet=await login('vetA');
  let r=await request('/api/sync','POST',{shelterCode:'123',sido:'1',sigungu:'2'},center);assert.equal(r.status,200);assert.equal(r.data.created,2);assert.equal(pages,4);
  r=await request('/api/animals/api-demo-a-1/events','POST',{kind:'상태변경',title:'치료 필요',status:'치료중',body:'가상 상태 변경'},center);assert.equal(r.status,201);
  r=await request('/api/animals/api-demo-a-1/events','POST',{kind:'진료',title:'공공 공고 연동 후 진료',s:'가상 소견',weight:'11.2',health:'주의'},vet);assert.equal(r.status,201);
  r=await request('/api/sync','POST',{shelterCode:'123',sido:'1',sigungu:'2'},center);assert.equal(r.status,200);assert.equal(r.data.created,0);assert.equal(r.data.updated,2);
  const w=(await request('/api/workspace','GET',null,center)).data;const a=w.animals.find(a=>a.id==='api-demo-a-1');assert.equal(a.status,'치료중');assert.equal(a.health,'주의');assert.equal(a.weight,'11.2');assert.equal(w.events.filter(e=>e.animal_id===a.id&&e.kind==='공공연동').length,1);assert.ok(w.events.find(e=>e.data.title==='공공 공고 연동 후 진료'));
 }finally{globalThis.fetch=originalFetch;env.ANIMAL_API_KEY=originalKey}
});
