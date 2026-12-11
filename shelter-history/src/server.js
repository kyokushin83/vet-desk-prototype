import { demoAccounts, seedDemo } from './seed.js';

const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const fail=(status,message)=>{throw Object.assign(new Error(message),{status})};
const id=()=>crypto.randomUUID();
const now=()=>new Date().toISOString();
const activeStatuses=['보호중','치료중','입양','반환','자연사','안락사','이관'];
const day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
const text=(v,max=4000)=>typeof v==='string'?v.trim().slice(0,max):'';
const hash=async(value)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const cookies=(req)=>Object.fromEntries((req.headers.get('cookie')||'').split(';').map(x=>x.trim().split('=')));
async function body(req){if(Number(req.headers.get('content-length'))>50000)fail(413,'입력 내용이 너무 큽니다.');let b;try{const raw=await req.text();if(raw.length>50000)fail(413,'입력 내용이 너무 큽니다.');b=JSON.parse(raw)}catch(e){if(e.status)throw e;fail(400,'입력 형식을 확인해주세요.')}if(!b||typeof b!=='object'||Array.isArray(b))fail(400,'입력 형식을 확인해주세요.');return b}
async function userFor(req,env){
 const platformId=req.headers.get('oai-authenticated-user-id');
 if(env.DEMO_MODE!=='true'){
  if(!platformId)fail(401,'로그인이 필요합니다.');
  const m=await env.DB.prepare('SELECT * FROM memberships WHERE user_id=?').bind(platformId).first();
  if(!m)fail(403,'소속 센터 또는 지자체에 배정되지 않은 계정입니다. 관리자에게 계정 배정을 요청해주세요.');
  return {id:m.user_id,name:m.name,role:m.role,centerId:m.center_id,authority:m.authority,label:m.name};
 }
 const token=cookies(req).care_session;
 if(!token)fail(401,'체험 계정을 선택해주세요.');
 const session=await env.DB.prepare('SELECT * FROM sessions WHERE token=? AND expires_at>?').bind(await hash(token),now()).first();
 if(!session||!demoAccounts[session.account_id])fail(401,'세션이 만료되었습니다. 다시 로그인해주세요.');
 const {password,...user}=demoAccounts[session.account_id];
 return {...user,demo:true,selectedShelter:session.selected_shelter?JSON.parse(session.selected_shelter):null,_sessionHash:await hash(token)};
}
async function allowedCenters(db,user){
 if(user.role==='government')return (await db.prepare('SELECT * FROM centers WHERE authority=?').bind(user.authority).all()).results;
 const centers=(await db.prepare('SELECT * FROM centers WHERE id=?').bind(user.centerId).all()).results;
 return user.demo?centers.map(c=>({...c,name:user.selectedShelter?`체험 · ${user.selectedShelter.name}`:c.name,shelter_code:user.selectedShelter?.code||null})):centers;
}
async function getAnimal(db,user,animalId){
 const row=await db.prepare('SELECT * FROM animals WHERE id=?').bind(animalId).first();
 const centers=await allowedCenters(db,user);
 if(!row||!centers.some(c=>c.id===row.center_id))fail(404,'동물을 찾을 수 없거나 접근 권한이 없습니다.');
 const animal={...JSON.parse(row.data),id:row.id,centerId:row.center_id,updatedAt:row.updated_at};
 if(user.demo&&user.selectedShelter&&animal.sourceShelterCode!==user.selectedShelter.code&&animal.sourceShelter!==user.selectedShelter.name)fail(404,'현재 선택한 체험 보호소의 동물이 아닙니다.');
 return animal;
}
function requireStaff(user){if(!['center','vet'].includes(user.role))fail(403,'보호센터 담당자만 변경할 수 있습니다.')}
async function apiCall(env,operation,params){
 if(!env.ANIMAL_API_KEY)fail(503,'공공 API 인증키가 아직 설정되지 않았습니다.');
 const url=new URL(`https://apis.data.go.kr/1543061/abandonmentPublicService_v2/${operation}_v2`);
 let key=env.ANIMAL_API_KEY;try{if(key.includes('%'))key=decodeURIComponent(key)}catch{}
 url.searchParams.set('serviceKey',key);url.searchParams.set('_type','json');
 for(const [k,v] of Object.entries(params))if(v!==undefined&&v!==null&&v!=='')url.searchParams.set(k,String(v));
 let response;try{response=await fetch(url,{signal:AbortSignal.timeout(20000)})}catch{fail(502,'공공 API 연결이 지연되고 있습니다. 잠시 후 다시 시도해주세요.')}
 if(!response.ok)fail(502,'공공 API 서버에서 정상 응답을 받지 못했습니다.');
 let payload;try{payload=await response.json()}catch{fail(502,'공공 API 응답을 읽지 못했습니다. 인증키 승인 반영 여부를 확인해주세요.')}
 const r=payload.response;if(!r||!['00','0'].includes(String(r.header?.resultCode)))fail(502,'공공 API 조회가 거절되었습니다. 인증키 또는 호출 한도를 확인해주세요.');
 const items=r.body?.items?.item;return {items:items?(Array.isArray(items)?items:[items]):[],total:Number(r.body?.totalCount||0)};
}
function eventData(kind,b,user){
 const data={title:text(b.title,120),body:text(b.body),health:text(b.health,30)};
 if(!data.title)fail(400,'기록 제목을 입력해주세요.');
 if(data.health&&!['양호','주의','관찰 필요','위급','기록종결'].includes(data.health))fail(400,'건강 상태를 확인해주세요.');
 if(kind==='진료'){
  if(user.role!=='vet')fail(403,'진료 차트는 배정된 수의사만 작성할 수 있습니다.');
  for(const k of ['s','o','a','p'])data[k]=text(b[k]);
  if(!['s','o','a','p'].some(k=>data[k]))fail(400,'진료 내용을 입력해주세요.');
  for(const [k,min,max] of [['weight',0.01,1000],['temperature',20,50]]){if(b[k]!==''&&b[k]!=null){const n=Number(b[k]);if(!Number.isFinite(n)||n<min||n>max)fail(400,'체중 또는 체온의 입력 범위를 확인해주세요.');data[k]=String(n)}}
  data.vet=user.name;data.medication=text(b.medication,2000);
 }else if(kind==='돌봄'){
  for(const k of ['meal','water','stool','activity']){data[k]=text(b[k],50);if(!data[k])fail(400,'돌봄 체크 항목을 모두 선택해주세요.');}
 }else if(kind==='상태변경'){
  data.status=text(b.status,30);data.confirmedBy=text(b.confirmedBy,60);data.document=text(b.document,200);
  if(!activeStatuses.includes(data.status))fail(400,'처리 상태를 선택해주세요.');
  if(!data.body)fail(400,'상태 변경 사유와 경위를 기록해주세요.');
  if(['자연사','안락사'].includes(data.status)&&!data.confirmedBy)fail(400,'사망 또는 안락사 확인자를 기록해주세요.');
 }else if(kind==='확인의견'){
  if(user.role!=='government')fail(403,'지자체 담당자만 확인 의견을 남길 수 있습니다.');
  if(!data.body)fail(400,'확인 의견을 입력해주세요.');
 }else if(kind!=='관찰')fail(400,'지원하지 않는 기록 유형입니다.');
 return data;
}
export async function handler(req,env,ctx){
 const url=new URL(req.url),path=url.pathname;
 try{
  if(req.method!=='GET'&&req.method!=='HEAD'){
   const origin=req.headers.get('origin');if(origin!==url.origin)fail(403,'허용되지 않은 요청입니다.');
   if(!req.headers.get('content-type')?.startsWith('application/json'))fail(415,'JSON 요청이 필요합니다.');
  }
  if(path==='/api/config')return json({demo:env.DEMO_MODE==='true',apiConfigured:!!env.ANIMAL_API_KEY,localSetup:env.LOCAL_SETUP==='true',accounts:env.DEMO_MODE==='true'?Object.values(demoAccounts).map(({password,...a})=>a):[]});
  if(path==='/api/login'&&req.method==='POST'){
   if(env.DEMO_MODE!=='true')fail(404,'이 경로는 체험 모드에서만 제공됩니다.');
   const b=await body(req),account=demoAccounts[b.account];if(!account||b.password!==account.password)fail(401,'체험 계정을 확인해주세요.');
   await seedDemo(env.DB);const token=id()+id();const expires=new Date(Date.now()+8*3600000).toISOString();
   await env.DB.prepare('DELETE FROM sessions WHERE expires_at<?').bind(now()).run();
   await env.DB.prepare('INSERT INTO sessions (token,account_id,expires_at) VALUES (?,?,?)').bind(await hash(token),account.id,expires).run();
   return json({ok:true},200,{'Set-Cookie':`care_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${url.protocol==='https:'?'; Secure':''}`});
  }
  if(path==='/api/logout'&&req.method==='POST'){
   const token=cookies(req).care_session;if(token)await env.DB.prepare('DELETE FROM sessions WHERE token=?').bind(await hash(token)).run();
   return json({ok:true},200,{'Set-Cookie':'care_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'+(url.protocol==='https:'?'; Secure':'')});
  }
  if(path.startsWith('/api/')){
   const user=await userFor(req,env);
   if(path==='/api/workspace'&&req.method==='GET'){
    const centers=await allowedCenters(env.DB,user);const ids=centers.map(c=>c.id);const placeholders=ids.map(()=>'?').join(',');
    const animals=ids.length?(await env.DB.prepare(`SELECT * FROM animals WHERE center_id IN (${placeholders}) ORDER BY updated_at DESC`).bind(...ids).all()).results:[];
    const events=ids.length?(await env.DB.prepare(`SELECT * FROM events WHERE center_id IN (${placeholders}) ORDER BY happened_at DESC,created_at DESC LIMIT 5000`).bind(...ids).all()).results:[];
    let visibleAnimals=animals.map(r=>({...JSON.parse(r.data),id:r.id,centerId:r.center_id,updatedAt:r.updated_at}));
    if(user.demo&&user.selectedShelter)visibleAnimals=visibleAnimals.filter(a=>a.sourceShelterCode===user.selectedShelter.code||a.sourceShelter===user.selectedShelter.name);
    else if(user.demo&&user.role!=='government')visibleAnimals=visibleAnimals.filter(a=>a.source!=='api');
    const visibleIds=new Set(visibleAnimals.map(a=>a.id));const {_sessionHash,...publicUser}=user;
    return json({user:publicUser,centers,animals:visibleAnimals,events:events.filter(e=>visibleIds.has(e.animal_id)).map(e=>({...e,data:JSON.parse(e.data)})),today:day(),apiConfigured:!!env.ANIMAL_API_KEY});
   }
   if(path==='/api/animals'&&req.method==='POST'){
    requireStaff(user);const b=await body(req);const a={id:id(),centerId:user.centerId,name:text(b.name,50),breed:text(b.breed,80),species:text(b.species,10),sex:text(b.sex,10),age:text(b.age,50),weight:'',status:'보호중',health:text(b.health,30)||'관찰 필요',enteredAt:text(b.enteredAt,10),noticeNo:text(b.noticeNo,60),note:text(b.note,1000),source:'manual',sourceStatus:null,image:null,coat:'#d3b998',lastCheck:null,createdAt:now()};
    if(user.demo&&user.selectedShelter){a.sourceShelterCode=user.selectedShelter.code;a.sourceShelter=user.selectedShelter.name;}
    if(!a.name||!['개','고양이','기타'].includes(a.species)||!['수컷','암컷','미상'].includes(a.sex))fail(400,'이름, 동물 종류와 성별을 확인해주세요.');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(a.enteredAt)||!Number.isFinite(Date.parse(a.enteredAt))||a.enteredAt>day())fail(400,'입소일을 확인해주세요.');
    if(!['양호','주의','관찰 필요','위급'].includes(a.health))fail(400,'건강 상태를 확인해주세요.');
    await env.DB.batch([env.DB.prepare('INSERT INTO animals (id,center_id,data,updated_at) VALUES (?,?,?,?)').bind(a.id,a.centerId,JSON.stringify(a),now()),env.DB.prepare('INSERT INTO events (id,animal_id,center_id,kind,data,author,actor_role,happened_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(id(),a.id,a.centerId,'입소',JSON.stringify({title:'보호센터 입소',body:a.note||'입소 등록',health:a.health}),user.name,user.role,`${a.enteredAt}T00:00:00.000Z`,now())]);return json({ok:true,animalId:a.id},201);
   }
   const match=path.match(/^\/api\/animals\/([^/]+)\/events$/);
   if(match&&req.method==='POST'){
    const a=await getAnimal(env.DB,user,decodeURIComponent(match[1]));const b=await body(req),kind=text(b.kind,20);
    if(kind!=='확인의견')requireStaff(user);
    const data=eventData(kind,b,user);const date=text(b.happenedAt,30);const dt=date?new Date(date):new Date();
    if(!Number.isFinite(dt.getTime())||dt.getTime()>Date.now()+60000||dayFrom(dt)<a.enteredAt)fail(400,'기록 일시는 입소 이후부터 현재까지 입력해주세요.');
    if(kind==='진료'&&['입양','반환','자연사','안락사','이관'].includes(a.status))fail(400,'종결된 동물은 진료 기록을 추가할 수 없습니다.');
    if(data.health&&kind!=='확인의견')a.health=data.health;
    if(kind==='상태변경'){a.status=data.status;if(['자연사','안락사'].includes(data.status))a.health='기록종결';}
    if(kind==='돌봄')a.lastCheck=[a.lastCheck||'',dayFrom(dt)].sort().at(-1);
    if(kind==='진료'&&data.weight)a.weight=data.weight;
    const statements=[env.DB.prepare('INSERT INTO events (id,animal_id,center_id,kind,data,author,actor_role,happened_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(id(),a.id,a.centerId,kind,JSON.stringify(data),user.name,user.role,dt.toISOString(),now())];
    if(kind!=='확인의견')statements.push(env.DB.prepare('UPDATE animals SET data=?,updated_at=? WHERE id=? AND center_id=?').bind(JSON.stringify(a),now(),a.id,a.centerId));
    await env.DB.batch(statements);return json({ok:true},201);
   }
   if(path==='/api/catalog'&&req.method==='GET'){
    const op=url.searchParams.get('type');if(!['sido','sigungu','shelter'].includes(op))fail(400,'조회 항목을 확인해주세요.');
    return json(await apiCall(env,op,{upr_cd:url.searchParams.get('sido'),org_cd:url.searchParams.get('sigungu'),numOfRows:1000,pageNo:1}));
   }
   if(path==='/api/sync'&&req.method==='POST'){
    requireStaff(user);const b=await body(req);const code=text(b.shelterCode,30),sido=text(b.sido,20),sigungu=text(b.sigungu,20);if(!/^\d+$/.test(code)||!/^\d+$/.test(sido)||!/^\d+$/.test(sigungu))fail(400,'시도, 시군구, 보호소를 선택해주세요.');
    const catalog=await apiCall(env,'shelter',{upr_cd:sido,org_cd:sigungu,numOfRows:1000});const shelter=catalog.items.find(s=>String(s.careRegNo)===code);if(!shelter)fail(400,'선택한 지역에서 보호소를 확인할 수 없습니다.');
    const fetched=[];
    for(const state of ['notice','protect']){
     let read=0;
     for(let page=1;page<=20;page++){const result=await apiCall(env,'abandonmentPublic',{care_reg_no:code,state,numOfRows:1000,pageNo:page});fetched.push(...result.items);read+=result.items.length;if(read>=result.total||!result.items.length)break;if(page===20)fail(502,'조회 대상이 많아 동기화를 완료하지 못했습니다. 데이터 반영은 하지 않았습니다.');}
    }
    const all=[...new Map(fetched.filter(r=>r.desertionNo).map(r=>[String(r.desertionNo),r])).values()];
    const currentCenter=(await allowedCenters(env.DB,user))[0];if(!user.demo&&currentCenter.shelter_code&&currentCenter.shelter_code!==code)fail(409,'이미 다른 공공 보호소와 연결된 센터입니다. 관리자 확인이 필요합니다.');
    const existing=(await env.DB.prepare('SELECT id,data FROM animals WHERE center_id=?').bind(user.centerId).all()).results;
    const existingMap=new Map(existing.map(r=>[r.id,JSON.parse(r.data)]));
    const statements=[];let created=0,updated=0;
    for(const raw of all){
     if(raw.careRegNo&&String(raw.careRegNo)!==code)continue;
     const animalId=`api-${user.centerId}-${raw.desertionNo}`;
     const old=existingMap.get(animalId)||null;
     const species=raw.upKindNm||(String(raw.kindNm||raw.kindFullNm||'').includes('[고양이]')?'고양이':'개');
     const initialStatus=String(raw.processState||'').includes('입양')?'입양':String(raw.processState||'').includes('반환')?'반환':String(raw.processState||'').includes('자연사')?'자연사':String(raw.processState||'').includes('안락사')?'안락사':'보호중';
     const a={...old,id:animalId,centerId:user.centerId,name:old?.name||String(raw.kindNm||raw.kindFullNm||'구조동물').replace(/^\[.*?\]\s*/,''),species:species==='고양이'?'고양이':species==='개'?'개':'기타',breed:String(raw.kindNm||raw.kindFullNm||'미상').replace(/^\[.*?\]\s*/,''),sex:raw.sexCd==='M'?'수컷':raw.sexCd==='F'?'암컷':'미상',age:String(raw.age||'미상'),weight:old?.weight||String(raw.weight||'').replace(/[^\d.]/g,''),enteredAt:String(raw.happenDt||'').replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3')||day(),noticeNo:raw.noticeNo||String(raw.desertionNo),status:old?.status||initialStatus,health:old?.health||'관찰 필요',note:old?.note||'공공 API에서 가져온 공고입니다. 현재 건강 상태는 담당자가 확인해야 합니다.',lastCheck:old?.lastCheck||null,image:publicPhoto(raw.popfile1||raw.popfile||raw.filename),coat:'#c5ad92',source:'api',sourceStatus:String(raw.processState||'미상'),sourceShelter:String(shelter.careNm),sourceShelterCode:code,sourceUpdatedAt:now(),createdAt:old?.createdAt||now()};
     if(old){
      updated++;
      statements.push(env.DB.prepare("UPDATE animals SET data=json_set(data, '$.sourceStatus', ?, '$.sourceUpdatedAt', ?, '$.image', ?, '$.sourceShelter', ?, '$.sourceShelterCode', ?),updated_at=? WHERE id=? AND center_id=?").bind(a.sourceStatus,a.sourceUpdatedAt,a.image,a.sourceShelter,code,now(),a.id,a.centerId));
     }else{
      created++;
      statements.push(env.DB.prepare('INSERT OR IGNORE INTO animals (id,center_id,data,updated_at) VALUES (?,?,?,?)').bind(a.id,a.centerId,JSON.stringify(a),now()));
      statements.push(env.DB.prepare('INSERT OR IGNORE INTO events (id,animal_id,center_id,kind,data,author,actor_role,happened_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(a.id+'-import',a.id,a.centerId,'공공연동',JSON.stringify({title:'공공 공고 가져오기',body:`${shelter.careNm} / 원본 처리 상태: ${a.sourceStatus}. 건강 상태와 내부 관리 상태는 별도 확인이 필요합니다.`}),'공공 API','system',now(),now()));
     }
    }
    if(!user.demo)await env.DB.prepare('UPDATE centers SET shelter_code=? WHERE id=?').bind(code,user.centerId).run();
    // Fetch every page first; idempotent bounded batches support retry without duplicate histories.
    try{for(let start=0;start<statements.length;start+=80)await env.DB.batch(statements.slice(start,start+80))}catch{fail(502,'일부 공고 반영 중 오류가 발생했습니다. 같은 보호소로 다시 가져오면 이어서 갱신합니다. 기존 관리 이력은 보존됩니다.');}
    if(user.demo)await env.DB.prepare('UPDATE sessions SET selected_shelter=? WHERE token=?').bind(JSON.stringify({code,name:String(shelter.careNm),sido,sigungu}),user._sessionHash).run();
    return json({ok:true,created,updated,shelter:shelter.careNm});
   }
   if(path==='/api/local-key'&&req.method==='POST'){
    if(env.LOCAL_SETUP!=='true')fail(404,'로컬 설정에서만 사용할 수 있습니다.');requireStaff(user);const b=await body(req);const key=text(b.key,1000);if(!key||key.length<20)fail(400,'인증키 형식을 확인해주세요.');await env.saveKey(key);return json({ok:true});
   }
   fail(404,'요청한 기능을 찾을 수 없습니다.');
  }
  if(req.method!=='GET'&&req.method!=='HEAD')fail(405,'지원하지 않는 요청입니다.');
  if(path==='/hospital')return Response.redirect(url.origin+'/hospital/',302);
  const asset=env.FILES[path.endsWith('/')?path+'index.html':path];if(!asset)return new Response('Not found',{status:404});
  return new Response(req.method==='HEAD'?null:asset.content,{headers:{'Content-Type':asset.type,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cache-Control':'no-cache','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'"}});
 }catch(error){return json({error:error.status?error.message:'요청을 처리하지 못했습니다. 잠시 후 다시 시도해주세요.'},error.status||500)}
}
function dayFrom(d){return d.toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'})}
function publicPhoto(value){try{const u=new URL(value);if(u.protocol==='http:'&&(u.hostname==='animal.go.kr'||u.hostname.endsWith('.animal.go.kr')))u.protocol='https:';return u.protocol==='https:'?u.href:null}catch{return null}}
