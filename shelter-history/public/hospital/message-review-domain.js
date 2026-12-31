'use strict';
(function(root){
 const node=typeof module!=='undefined'&&module.exports,messages=node?require('./message-draft-domain.js'):root.ChartMessageDrafts;
 function source(db,id,filter={}){const row=messages.rows(db,filter).find(r=>r.id===id);if(!row)throw Error('현재 조회의 메시지 초안을 다시 선택해주세요.');if(!messages.kinds.includes(row.kind)||typeof row.body!=='string'||!row.body.trim()||row.body.length>1000||typeof row.subject!=='string'||row.subject.length>60)throw Error('저장된 초안 문구 형식을 확인해주세요.');return row}
 function copy(db,id,filter={}){const row=source(db,id,filter),owner=(db.owners||[]).find(o=>o.id===row.ownerId&&!o.archived);if(!owner)throw Error('새 초안을 만들 고객 정보를 확인해주세요.');if(!messages.targets(db,owner.id).length)throw Error('고객의 전화 연락처를 등록한 뒤 새 초안을 작성해주세요.');const patient=(db.patients||[]).find(p=>p.id===row.patientId&&p.ownerId===owner.id&&!p.archived);return {ownerId:owner.id,patientId:patient?.id||'',contactId:'',kind:row.kind,subject:row.subject,body:row.body}}
 function report(db,id,filter={},limit=100){const row=source(db,id,filter);if(!Number.isInteger(limit)||limit<1||limit>100||row.history!==undefined&&!Array.isArray(row.history))throw Error('초안 처리 이력과 표시 한도를 확인해주세요.');const history=row.history||[];return {row,readiness:messages.readiness(db,row),history:history.slice(-limit),omitted:Math.max(0,history.length-limit),total:history.length}}
 const api={copy,report};if(node)module.exports=api;else root.ChartMessageReview=api;
})(typeof globalThis==='undefined'?this:globalThis);
