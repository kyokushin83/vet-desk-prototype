'use strict';
(function(root){
 const node=typeof module!=='undefined'&&module.exports;
 const chart=node?require('./chart-domain.js'):root.ChartDomain,states=node?require('./patient-status-domain.js'):root.ChartPatientStatus,owners=node?require('./patient-ownership-domain.js'):root.ChartPatientOwnership;
 const labels=Object.freeze({visits:'진료 접수',notes:'SOAP 진료기록',labResults:'검사 결과',vaccines:'백신 / 예방',vitals:'바이탈',appointments:'예약 일정',followups:'Follow UP',admissions:'입원 / 퇴원',careLogs:'돌봄 / 관찰',wardVisits:'면회',grooming:'미용',problems:'문제 목록',orders:'검사·처치 계획',diagnoses:'진단 평가',referrals:'진료 의뢰',patientStatus:'동물 상태 변경',ownership:'소속 고객 변경'});
 const visitStates=Object.freeze(Object.assign(Object.create(null),{waiting:'진료대기',examining:'진료중',completed:'진료완료',cancelled:'접수취소'}));
 function day(at){if(typeof at!=='string'||!Number.isFinite(Date.parse(at)))return '';const d=new Date(at);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
 function clock(at){if(!day(at))return '';const d=new Date(at);return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
 function collect(db,patientId){
  const p=(db.patients||[]).find(p=>p.id===patientId&&!p.archived);if(!p)throw Error('이력을 조회할 동물을 선택해주세요.');
  const visits=new Map((db.visits||[]).map(v=>[v.id,v])),stays=new Map((db.admissions||[]).map(a=>[a.id,a])),events=[],warnings=[];let sequence=0;
  const add=(type,r,date,time,basis,title,status,fields,part='')=>{const v=r.visitId?visits.get(r.visitId):null;if(v&&(v.archived||v.patientId!==p.id))return;events.push({id:JSON.stringify([type,r.id||sequence,part]),type,typeTitle:labels[type],date:chart.validDate(date)?date:'',time:/^([01]\d|2[0-3]):[0-5]\d$/.test(time||'')?time:'',basis,title:String(title||'기록 내용 없음'),status:String(status||''),fields:fields.map(([label,value])=>[label,String(value??'')]),visitId:v?.patientId===p.id&&!v.archived?v.id:null,sequence:sequence++})};
  for(const type of Object.keys(labels).filter(t=>!['patientStatus','ownership'].includes(t))){for(const r of (db[type]||[]).filter(r=>r.patientId===p.id&&!r.archived)){
   if(['careLogs','wardVisits'].includes(type)){const a=stays.get(r.admissionId);if(!a||a.archived||a.patientId!==p.id)continue}
   const v=r.visitId?visits.get(r.visitId):null,fields=[['내용',r.content],['담당자',r.provider||r.operator],['메모',r.memo]];
   if(type==='visits'){add(type,{...r,visitId:r.id},day(r.createdAt),clock(r.createdAt),'접수일',r.reason,visitStates[r.status]||r.status,[['내원 사유',r.reason],['담당자',r.provider],['진료실',r.room],['접수 시각',r.createdAt]]);continue}
   if(type==='notes'){add(type,r,day(v?.createdAt||r.savedAt),clock(v?.createdAt||r.savedAt),v?'진료 접수일':'기록 저장일',v?.reason||'저장된 SOAP',v?visitStates[v.status]||v.status:'진료 연결 미확인',[['Subjective',r.s],['Objective',r.o],['Assessment',r.a],['Plan',r.p],['저장 시각',r.savedAt]]);continue}
   if(type==='labResults'){add(type,r,r.date,r.time,'검사일',r.analyte,r.interpretation||'미선택',[['검사 분류',r.panel],['항목',r.analyte],['결과',r.value],['단위',r.unit],['직접 입력한 하한',r.low],['직접 입력한 상한',r.high],['검체',r.sample],['담당자 / 기관',r.provider],['소견 / 메모',r.memo]]);continue}
   if(type==='vaccines'){add(type,r,r.date,r.time,'실시일',r.name,'저장된 예방 기록',[['예방 항목',r.name],['제품',r.product],['제조번호 / Lot',r.batch],['회차',r.dose],['직접 지정한 다음 예정일',r.next],['담당자',r.provider],['메모',r.memo]]);continue}
   if(type==='vitals'){add(type,r,r.date,r.time,'측정일','바이탈 측정','측정 기록',[['체중(kg)',r.weight],['체온(℃)',r.temperature],['맥박',r.pulse],['호흡수',r.respiration],['수축기 혈압',r.systolic],['이완기 혈압',r.diastolic],['BCS',r.bcs],['BSA · 수동 입력',r.bsa]]);continue}
   if(type==='admissions'){add(type,r,r.date,'','입원 / 입실일',r.kind+' / '+(r.content||''),r.status,[['병실',r.location],...fields]);if(r.status==='퇴원'&&r.endDate)add(type,r,r.endDate,'','퇴원 / 퇴실일',r.kind+' 퇴원 / 퇴실 기록','퇴원',[['병실',r.location],['퇴원 안내',r.dischargeMemo],['담당자',r.provider]],'end');continue}
   if(type==='referrals'){add(type,r,r.date,r.time,'의뢰일 · 상태는 현재 저장값',[r.direction||'의뢰',r.clinic||'기관 미기록'].join(' / '),r.status||'상태 미기록',[['의뢰 구분',r.direction],['의뢰 기관',r.clinic],['의뢰 내용',r.content],['확인한 결과',r.response],['직접 지정한 확인 예정일',r.dueDate],['담당자',r.provider],['메모',r.memo]]);continue}
   const extra={appointments:[['소요 시간(분)',r.duration]],followups:[['구분',r.kind]],orders:[['계획 분류',r.category],['계획 수량',r.quantity]],diagnoses:[['진단 구분',r.kind]],careLogs:[['돌봄 / 관찰 분류',r.category]],wardVisits:[['면회 종료 시간',r.endTime],['면회자',r.visitor]],grooming:[['미용 종료 시간',r.endTime],['미용 전 상태',r.beforeMemo],['미용 후 상태',r.afterMemo],['보호자 안내',r.guideMemo],['직접 지정한 다음 예정일',r.nextDate]]}[type]||[];
   if(['careLogs','wardVisits'].includes(type)){const a=stays.get(r.admissionId);extra.unshift(['연결 입원 구분',a.kind],['연결 입원일',a.date],['연결 병실 / 케이지',a.location])}
   const basis={appointments:'예약일 · 상태는 현재 저장값',followups:'예정일 · 상태는 현재 저장값',orders:'계획일 · 상태는 현재 저장값',wardVisits:'면회 기준일 · 예약/취소 포함',grooming:'미용 기준일 · 상태는 현재 저장값'}[type]||'기록 기준일';
   add(type,r,r.date,r.time,basis,r.content,r.status||'기록',[...extra,...fields]);
  }}
  try{states.history(p).forEach((r,i)=>add('patientStatus',{id:String(i)},r.effectiveDate,'','직접 지정한 상태 변경일',r.from+' → '+r.to,r.to,[['변경 / 정정 사유',r.reason],['기록 시각',r.at]]))}catch(error){warnings.push(error.message)}
  try{owners.history(p).forEach((r,i)=>add('ownership',{id:String(i)},day(r.at),clock(r.at),'소속 변경 기록일',r.fromOwnerName+' → '+r.toOwnerName,'변경 기록',[['변경 사유',r.reason],['기록 시각',r.at]]))}catch(error){warnings.push(error.message)}
  return {patient:p,events,warnings};
 }
 function build(db,patientId,filter={},limit=100){if(!Number.isInteger(limit)||limit<1||limit>100)throw Error('이력 표시 한도를 확인해주세요.');if(filter.type&&!Object.hasOwn(labels,filter.type))throw Error('조회할 이력 구분을 확인해주세요.');if(filter.order&&!['asc','desc'].includes(filter.order))throw Error('이력 정렬 순서를 확인해주세요.');const data=collect(db,patientId),scoped=data.events.filter(r=>!filter.type||r.type===filter.type),undated=scoped.filter(r=>!r.date).length,dated=filter.from||filter.to?scoped.filter(r=>r.date):scoped,rows=chart.filterRecords(dated,filter,r=>[r.typeTitle,r.basis,r.title,r.status,...r.fields.flat()].join(' '));rows.sort((a,b)=>{if(!a.date||!b.date)return a.date?-1:b.date?1:b.sequence-a.sequence;return ((a.date+' '+a.time).localeCompare(b.date+' '+b.time)||a.sequence-b.sequence)*(filter.order==='asc'?1:-1)});return {...data,rows:rows.slice(0,limit),matched:rows.length,total:data.events.length,omitted:Math.max(0,rows.length-limit),undated,types:Object.entries(labels).map(([id,label])=>({id,label,count:data.events.filter(r=>r.type===id).length}))}}
 const api={labels,day,clock,collect,build};if(node)module.exports=api;else root.ChartPatientHistory=api;
})(typeof globalThis==='undefined'?this:globalThis);
