'use strict';
(function(root){
 const statuses=['waiting','examining','completed'],purposes=['일반','검진','예방접종'];
 function metadata(v){return {provider:typeof v.provider==='string'&&v.provider.trim()?v.provider.trim():'가상 수의사',room:typeof v.room==='string'?v.room.trim():'',purpose:v.purpose||'일반'}}
 function rows(db,visits,filter={}){if(filter.status&&filter.status!=='all'&&!statuses.includes(filter.status)||filter.purpose&&!purposes.includes(filter.purpose))throw Error('접수 조회 조건을 확인해주세요.');const ids=new Set(db.patients.map(p=>p.id));return visits.filter(v=>!v.archived&&statuses.includes(v.status)&&ids.has(v.patientId)).filter(v=>{const m=metadata(v);return (!filter.status||filter.status==='all'||v.status===filter.status)&&(!filter.provider||m.provider===filter.provider)&&(!filter.purpose||m.purpose===filter.purpose)&&(!filter.roomMissing||!m.room)&&(!filter.room||m.room===filter.room)})}
 function options(visits,settings={}){const sorted=rows=>[...new Set(rows.filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim()))].sort((a,b)=>a.localeCompare(b,'ko'));return {providers:sorted([...(settings.providers||[]),...visits.map(v=>metadata(v).provider)]),rooms:sorted([...(settings.rooms||[]),...visits.map(v=>metadata(v).room)])}}
 const api={metadata,rows,options};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartQueueQuery=api;
})(typeof globalThis==='undefined'?this:globalThis);
