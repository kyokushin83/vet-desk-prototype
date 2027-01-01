'use strict';
(function(root){
 const chart=typeof module!=='undefined'&&module.exports?require('./chart-domain.js'):root.ChartDomain;
 function referrals(db,patientId,filter={}){
  if(patientId!==undefined&&!(db.patients||[]).some(p=>p.id===patientId&&!p.archived))throw Error('의뢰를 조회할 동물을 선택해주세요.');
  const dateKind=filter.dateKind||'date';if(!['date','dueDate'].includes(dateKind))throw Error('의뢰 조회의 날짜 기준을 확인해주세요.');
  if(filter.overdueOnly&&!chart.validDate(filter.today))throw Error('확인 예정일 경과 조회의 기준일을 확인해주세요.');
  const patients=new Map((db.patients||[]).filter(p=>!p.archived).map(p=>[p.id,p]));
  const rows=(db.referrals||[]).filter(r=>!r.archived&&patients.has(r.patientId)&&(patientId===undefined||r.patientId===patientId)).filter(r=>!filter.overdueOnly||(['준비','의뢰중'].includes(r.status)&&chart.validDate(r.dueDate)&&r.dueDate<filter.today)).map(row=>({row,date:row[dateKind],status:row.status})).filter(r=>!(filter.from||filter.to)||chart.validDate(r.date));
  return chart.filterRecords(rows,filter,entry=>{const r=entry.row,p=patients.get(r.patientId);return [p.name,p.owner,r.direction,r.clinic,r.content,r.response,r.provider,r.memo,r.status].join(' ')}).slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).map(entry=>entry.row);
 }
 function referralReport(db,patientId,filter={},limit=100){if(!Number.isInteger(limit)||limit<1||limit>100)throw Error('의뢰 목록 출력 한도를 확인해주세요.');const rows=referrals(db,patientId,filter);return {rows:rows.slice(0,limit),matched:rows.length,omitted:Math.max(0,rows.length-limit)}}
 function safeSource(src){return typeof src==='string'&&src.length<=830000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src)?src:''}
 function images(db,patientId){const rows=[];for(const doc of db.soapDocuments||[]){if(doc.archived||doc.field!=='o'||(patientId!==undefined&&doc.patientId!==patientId))continue;const p=(db.patients||[]).find(p=>p.id===doc.patientId&&!p.archived),v=(db.visits||[]).find(v=>v.id===doc.visitId&&!v.archived&&v.patientId===doc.patientId);if(!p||!v||!Array.isArray(doc.images))continue;const d=new Date(v.createdAt);if(Number.isNaN(d.getTime()))continue;const date=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');doc.images.forEach((image,index)=>{const src=safeSource(image?.src);if(src)rows.push({id:(doc.id||doc.visitId)+'|'+index,patientId:p.id,visitId:v.id,date,name:String(image.name||'첨부 이미지'),originalName:typeof image.originalName==='string'?image.originalName:'',src,patientName:p.name,owner:p.owner,reason:v.reason||'',provider:v.provider||''})})}return rows.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id))}
 const api={safeSource,images,referrals,referralReport};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartAttachments=api;
})(typeof globalThis==='undefined'?this:globalThis);
