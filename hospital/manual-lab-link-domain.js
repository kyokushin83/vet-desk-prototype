'use strict';
(function(root){
 function patient(db,id){if(!(db.patients||[]).some(p=>p.id===id&&!p.archived))throw Error('검사 결과를 연결할 동물을 확인해주세요.')}
 function options(db,patientId){patient(db,patientId);return (db.visits||[]).filter(v=>v.patientId===patientId&&!v.archived&&['waiting','examining'].includes(v.status)).slice().sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||''))||String(a.id).localeCompare(String(b.id)))}
 function resolve(db,patientId,visitId){patient(db,patientId);if(visitId===undefined||visitId===null||visitId==='')return '';if(typeof visitId!=='string'||!options(db,patientId).some(v=>v.id===visitId))throw Error('같은 동물의 진행 중인 진료를 선택해주세요. 완료·취소·보관된 진료에는 새 검사 결과를 연결할 수 없습니다.');return visitId}
 const api={options,resolve};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartManualLabLink=api;
})(typeof globalThis==='undefined'?this:globalThis);
