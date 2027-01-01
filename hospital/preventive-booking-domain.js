'use strict';
(function(root){
 const node=typeof module!=='undefined'&&module.exports,preventive=node?require('./preventive-domain.js'):root.ChartPreventive,chart=node?require('./chart-domain.js'):root.ChartDomain;
 function proposal(db,key,filter,today){const row=preventive.build(db,today,filter).rows.find(r=>r.id===key);if(!row||!row.pending||typeof row.content!=='string'||!row.content.trim())throw Error('현재 조회의 미완료 예정 기록을 선택해주세요.');const date=row.date<today?today:row.date,existing=(db.appointments||[]).filter(a=>!a.archived&&a.patientId===row.patientId&&a.date===date&&['예약','내원'].includes(a.status)&&Number.isFinite(chart.minutes(a.time)));return {source:{id:row.id,type:row.type,sourceId:row.sourceId,patientId:row.patientId,date:row.date,content:row.content,status:row.status},defaults:{patientId:row.patientId,date,time:'',duration:'30',provider:'',status:'예약',content:(row.kind+' · '+row.content).slice(0,120),memo:''},existing:existing.map(a=>({time:a.time,status:a.status,content:String(a.content||'')}))}}
 const api={proposal};if(node)module.exports=api;else root.ChartPreventiveBooking=api;
})(typeof globalThis==='undefined'?this:globalThis);
