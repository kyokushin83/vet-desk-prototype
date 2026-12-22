'use strict';
(function(root){
 const globalTypes=new Set(['appointments','admissions','board','templates']);
 function assertRecord(type,record,patientId,explicitRows){if(!record||record.archived)throw Error('현재 조회에서 수정할 기록을 다시 선택해주세요.');if(Array.isArray(explicitRows)){if(!explicitRows.some(r=>r.id===record.id&&r.patientId===record.patientId&&!r.archived))throw Error('현재 화면에 표시된 기록을 다시 선택해주세요.');return record}if(!globalTypes.has(type)&&(!patientId||record.patientId!==patientId))throw Error('현재 동물의 기록을 다시 선택해주세요.');return record}
 function retained(type,id,rows){if(!id)return null;return rows.some(r=>r.id===id&&!r.archived)?id:null}
 function assertClinicalWritable(db,type,record){if(!['orders','diagnoses'].includes(type))return record;const visit=(db.visits||[]).find(v=>v.id===record?.visitId&&v.patientId===record?.patientId);if(!visit||visit.archived||!['waiting','examining'].includes(visit.status))throw Error('연결된 진행 중 진료가 없는 평가·오더는 조회 전용입니다.');return record}
 const api={assertRecord,retained,assertClinicalWritable};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartDetailScope=api;
})(typeof globalThis==='undefined'?this:globalThis);
