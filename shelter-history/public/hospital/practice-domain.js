'use strict';
(function(root){
 const chart=typeof module!=='undefined'&&module.exports?require('./chart-domain.js'):root.ChartDomain;
 function vaccineHistory(db,patientId,name=''){return (db.vaccines||[]).filter(r=>!r.archived&&r.patientId===patientId&&(!name||r.name===name)).slice().sort((a,b)=>[b.date,b.time||'',b.updatedAt||b.createdAt||''].join(' ').localeCompare([a.date,a.time||'',a.updatedAt||a.createdAt||''].join(' ')))}
 function vaccineSummary(db,patientId,names=[]){const history=vaccineHistory(db,patientId),all=[...new Set([...names,...history.map(r=>r.name)])];return all.map(name=>({name,record:history.find(r=>r.name===name)||null}))}
 function dayCount(start,end){if(!chart.validDate(start)||!chart.validDate(end)||end<start)return 0;return Math.floor((Date.parse(end+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/86400000)+1}
 function admissions(db,filter={},today){
  if(!chart.validDate(today))throw Error('조회 기준일을 확인해주세요.');chart.filterRecords([],filter);
  const rows=(db.admissions||[]).filter(r=>!r.archived).map(r=>{const p=db.patients.find(p=>p.id===r.patientId),o=(db.owners||[]).find(o=>o.id===p?.ownerId),end=r.status==='퇴원'?r.endDate:today;return {...r,patientName:p?.name||'동물 정보 없음',owner:o?.name||p?.owner||'',phone:o?.phone||'',days:dayCount(r.date,end)}}).filter(r=>(!filter.kind||r.kind===filter.kind)&&(!filter.status||r.status===filter.status)&&(!filter.from||(r.status==='퇴원'?r.endDate:today)>=filter.from)&&(!filter.to||r.date<=filter.to));
  // The period selects stays overlapping the requested days, including stays started earlier.
  return chart.filterRecords(rows,{query:filter.query},r=>[r.owner,r.patientName,r.phone,r.kind,r.location,r.content,r.provider,r.memo,r.dischargeMemo].join(' ')).sort((a,b)=>b.date.localeCompare(a.date));
 }
 const api={vaccineHistory,vaccineSummary,dayCount,admissions};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartPractice=api;
})(typeof globalThis==='undefined'?this:globalThis);
