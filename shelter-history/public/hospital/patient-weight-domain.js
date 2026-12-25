'use strict';
(function(root){
 const chart=typeof module!=='undefined'&&module.exports?require('./chart-domain.js'):root.ChartDomain;
 function series(db,patientId,today,limit=7){
  if(!chart.validDate(today)||!Number.isInteger(limit)||limit<1||limit>30)throw Error('체중 조회의 날짜와 표시 한도를 확인해주세요.');
  if(!(db.patients||[]).some(p=>p.id===patientId&&!p.archived))throw Error('체중을 확인할 동물을 선택해주세요.');
  const visits=new Map((db.visits||[]).filter(v=>!v.archived&&v.patientId===patientId).map(v=>[v.id,v])),points=[];
  const add=(r,type,date,time,basis)=>{if(r.archived||r.patientId!==patientId||!chart.validDate(date)||date>today||time&&!Number.isFinite(chart.minutes(time)))return;const display=String(r.weight??'').trim(),weight=Number(display);if(!display||!Number.isFinite(weight)||weight<=0)return;points.push({id:r.id||'',type,date,time:time||'',basis,weight,display,sequence:points.length})};
  for(const r of db.notes||[]){const v=visits.get(r.visitId);if(!v||!Number.isFinite(Date.parse(v.createdAt)))continue;const d=new Date(v.createdAt),date=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),time=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');add(r,'notes',date,time,'SOAP 접수일')}
  for(const r of db.vitals||[]){if(r.visitId&&!visits.has(r.visitId))continue;add(r,'vitals',r.date,r.time,'바이탈 측정일')}
  points.sort((a,b)=>(a.date+' '+a.time).localeCompare(b.date+' '+b.time)||a.sequence-b.sequence);
  return {points:points.slice(-limit),total:points.length,omitted:Math.max(0,points.length-limit)};
 }
 const api={series};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartPatientWeight=api;
})(typeof globalThis==='undefined'?this:globalThis);
