export const demoAccounts = {
  centerA:{id:'centerA',name:'김보호',role:'center',centerId:'demo-a',authority:'demo-gov',label:'온유동물보호센터',password:'care-demo'},
  vetA:{id:'vetA',name:'이수의',role:'vet',centerId:'demo-a',authority:'demo-gov',label:'온유동물보호센터 · 수의사',password:'care-demo'},
  centerB:{id:'centerB',name:'박돌봄',role:'center',centerId:'demo-b',authority:'demo-other',label:'다온동물보호센터',password:'care-demo'},
  government:{id:'government',name:'정담당',role:'government',centerId:null,authority:'demo-gov',label:'해온시 동물보호팀',password:'care-demo'},
};
export const centerSeeds=[{id:'demo-a',name:'온유동물보호센터',authority:'demo-gov',region:'해온시',shelter_code:null},{id:'demo-b',name:'다온동물보호센터',authority:'demo-other',region:'다온시',shelter_code:null}];
export function animalSeeds(){
 const today=new Date(); const day=(ago)=>{const d=new Date(today);d.setUTCDate(d.getUTCDate()-ago);return d.toISOString().slice(0,10)};
 return [
  {id:'demo-cloud',name:'구름',breed:'믹스견',species:'개',sex:'수컷',age:'2024년생',weight:'8.2',status:'보호중',health:'양호',enteredAt:day(19),coat:'#e7b878',note:'사람을 좋아하고 산책할 때 차분해요.',lastCheck:day(0)},
  {id:'demo-bomi',name:'봄이',breed:'코리안 숏헤어',species:'고양이',sex:'암컷',age:'2025년생',weight:'3.1',status:'치료중',health:'관찰 필요',enteredAt:day(9),coat:'#919caf',note:'식욕 회복 중. 오른쪽 앞발 상처 관찰이 필요해요.',lastCheck:day(1)},
  {id:'demo-dubu',name:'두부',breed:'말티즈',species:'개',sex:'수컷',age:'2022년생',weight:'4.2',status:'보호중',health:'양호',enteredAt:day(43),coat:'#f4eee4',note:'기본 검진 완료. 조용한 공간을 좋아해요.',lastCheck:day(2)},
  {id:'demo-bada',name:'바다',breed:'믹스견',species:'개',sex:'암컷',age:'2023년생',weight:'12.5',status:'입양',health:'양호',enteredAt:day(34),coat:'#94715d',note:'입양 후 첫 확인 기록을 기다리고 있어요.',lastCheck:day(3)},
  {id:'demo-maru',name:'마루',breed:'치즈태비',species:'고양이',sex:'수컷',age:'2024년생',weight:'4.0',status:'보호중',health:'주의',enteredAt:day(17),coat:'#dfaa66',note:'낯선 환경에 예민해요. 적응 상태를 확인해 주세요.',lastCheck:day(0)},
  {id:'demo-star',name:'별이',breed:'믹스견',species:'개',sex:'암컷',age:'2018년생',weight:'6.7',status:'자연사',health:'기록종결',enteredAt:day(62),coat:'#b2a399',note:'사망 경위 및 수의사 확인 기록이 남아 있습니다.',lastCheck:day(10)},
  {id:'demo-mong',name:'몽이',breed:'푸들',species:'개',sex:'수컷',age:'2021년생',weight:'5.5',status:'반환',health:'양호',enteredAt:day(6),coat:'#8b6c53',note:'원보호자에게 반환되었습니다.',lastCheck:day(4)},
  {id:'demo-leaf',name:'나뭇잎',breed:'믹스견',species:'개',sex:'암컷',age:'2025년생',weight:'7.3',status:'보호중',health:'양호',enteredAt:day(2),coat:'#c4b8a0',note:'입소 초기 적응 중입니다.',lastCheck:null},
  {id:'demo-other',centerId:'demo-b',name:'초코',breed:'믹스견',species:'개',sex:'수컷',age:'2023년생',weight:'9.5',status:'보호중',health:'양호',enteredAt:day(7),coat:'#8b6650',note:'다른 센터의 가상 동물입니다.',lastCheck:day(0)},
 ].map((a,i)=>({...a,centerId:a.centerId||'demo-a',noticeNo:`체험-${String(i+1).padStart(5,'0')}`,source:'demo',sourceStatus:null,image:null,createdAt:today.toISOString()}));
}
export async function seedDemo(db){
 for(const c of centerSeeds)await db.prepare('INSERT OR IGNORE INTO centers (id,name,authority,region,shelter_code,created_at) VALUES (?,?,?,?,?,?)').bind(c.id,c.name,c.authority,c.region,c.shelter_code,new Date().toISOString()).run();
 for(const a of animalSeeds()){
  const inserted=await db.prepare('INSERT OR IGNORE INTO animals (id,center_id,data,updated_at) VALUES (?,?,?,?)').bind(a.id,a.centerId,JSON.stringify(a),new Date().toISOString()).run();
  if(!inserted.meta?.changes)continue;
  const timeline=[{kind:'입소',date:a.enteredAt,data:{title:'구조 후 보호센터 입소',body:'신원 및 등록 여부 확인, 기본 상태 점검을 마쳤습니다. 이 기록은 가상 사례입니다.',health:'관찰 필요'}},{kind:'진료',date:a.enteredAt,data:{title:'입소 기본 검진',s:'입소 시 기본 건강 확인 (가상 사례)',o:'체중 및 전신 상태 확인',a:'경과 관찰',p:'생활 환경 적응 및 일일 관찰',weight:a.weight,temperature:'38.3',vet:'이수의',health:a.health}}];
  if(a.lastCheck)timeline.push({kind:'돌봄',date:a.lastCheck,data:{title:'일일 돌봄 체크',body:a.note,meal:'정상',water:'정상',stool:'정상',activity:'보통',health:a.health}});
  if(['입양','반환','자연사'].includes(a.status))timeline.push({kind:'상태변경',date:a.lastCheck||a.enteredAt,data:{title:`${a.status} 처리`,body:a.status==='자연사'?'가상 사례: 경과 관찰 중 자연사. 담당 수의사 확인 기록.':'가상 사례: 인계 사실 및 담당자 확인 완료.',status:a.status,confirmedBy:'이수의',document:'체험 확인서'}});
  for(let i=0;i<timeline.length;i++){const e=timeline[i];await db.prepare('INSERT OR IGNORE INTO events (id,animal_id,center_id,kind,data,author,actor_role,happened_at,created_at) VALUES (?,?,?,?,?,?,?,?,?)').bind(`${a.id}-seed-${i}`,a.id,a.centerId,e.kind,JSON.stringify(e.data),e.kind==='진료'?'이수의':'김보호',e.kind==='진료'?'vet':'center',`${e.date}T01:00:00.000Z`,new Date().toISOString()).run()}
 }
}
