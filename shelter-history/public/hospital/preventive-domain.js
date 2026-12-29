'use strict';
(function(root){
 const node=typeof module!=='undefined'&&module.exports,chart=node?require('./chart-domain.js'):root.ChartDomain;
 function build(db,today,filter={},limit=100){
  if(!chart.validDate(today)||!Number.isInteger(limit)||limit<1||limit>100)throw Error('예정 조회 기준일과 표시 한도를 확인해주세요.');
  if(filter.type&&!['vaccines','followups'].includes(filter.type))throw Error('예정 업무 구분을 확인해주세요.');
  const patients=new Map((db.patients||[]).filter(p=>!p.archived).map(p=>[p.id,p])),owners=new Map((db.owners||[]).map(o=>[o.id,o]));
  if(filter.patientId!==undefined&&!patients.has(filter.patientId))throw Error('예정을 조회할 동물을 선택해주세요.');
  const active=r=>r&&!r.archived&&patients.has(r.patientId),linked=r=>!r.visitId||(db.visits||[]).some(v=>v.id===r.visitId&&v.patientId===r.patientId&&!v.archived&&Number.isFinite(Date.parse(v.createdAt))),latest=new Map(),items=[];
  for(const r of (db.vaccines||[]).filter(r=>active(r)&&linked(r)&&chart.validDate(r.date)&&r.date<=today&&typeof r.name==='string'&&r.name.trim())){const key=JSON.stringify([r.patientId,r.name]),old=latest.get(key),stamp=r.date+' '+(r.time||'')+' '+(r.updatedAt||r.createdAt||'');if(!old||stamp>=old.stamp)latest.set(key,{r,stamp})}
  const add=(type,r,date,basis,status,sourceDate,pending)=>{const p=patients.get(r.patientId),o=owners.get(p.ownerId);items.push({id:JSON.stringify([type,r.id]),sourceId:r.id,type,patientId:p.id,patientName:p.name,ownerName:o?.name||p.owner||'',date,basis,status,sourceDate,content:type==='vaccines'?r.name:r.content,kind:type==='vaccines'?'예방 예정':r.kind||'Follow UP',pending,overdue:pending&&date<today})};
  for(const {r} of latest.values())if(chart.validDate(r.next)&&r.next>=r.date)add('vaccines',r,r.next,'예방 기록의 직접 지정 다음 예정일','직접 지정 예정',r.date,true);
  for(const r of (db.followups||[]).filter(r=>active(r)&&linked(r)&&chart.validDate(r.date)&&['예정','통화완료','내원완료','취소'].includes(r.status)))add('followups',r,r.date,'Follow UP 직접 지정 예정일',r.status,'',['예정','통화완료'].includes(r.status));
  const scoped=items.filter(r=>(filter.patientId===undefined||r.patientId===filter.patientId)&&(!filter.type||r.type===filter.type)&&(filter.includeClosed||r.pending)&&(!filter.overdueOnly||r.overdue));
  const rows=chart.filterRecords(scoped,filter,r=>[r.patientName,r.ownerName,r.kind,r.content,r.status,r.basis].join(' ')).slice().sort((a,b)=>a.date.localeCompare(b.date)||a.patientName.localeCompare(b.patientName,'ko')||a.id.localeCompare(b.id));
  return {rows:rows.slice(0,limit),matched:rows.length,omitted:Math.max(0,rows.length-limit),today};
 }
 const api={build};if(node)module.exports=api;else root.ChartPreventive=api;
})(typeof globalThis==='undefined'?this:globalThis);
