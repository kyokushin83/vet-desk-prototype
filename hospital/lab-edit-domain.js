'use strict';
(function(root){
 const fields=['date','time','panel','analyte','value','unit','low','high','sample','provider','interpretation','memo'];
 const identity=['id','patientId','visitId','sourceInboxId','sourceDeviceId','sourceResultCode','createdAt'];
 function writable(db,r){if(!r?.visitId)return true;const v=(db.visits||[]).find(v=>v.id===r.visitId&&v.patientId===r.patientId&&!v.archived);return !!v&&['waiting','examining'].includes(v.status)}
 function assertWritable(db,r){if(!writable(db,r))throw Error('완료·취소·보관 진료의 검사 결과는 조회 전용입니다.')}
 function snapshot(r){return Object.fromEntries(fields.map(k=>[k,String(r[k]??'')]))}
 function changes(before,after){return fields.filter(k=>String(before[k]??'')!==String(after[k]??''))}
 function check(db,old,next,reason){assertWritable(db,old);assertWritable(db,next);if(identity.some(k=>String(old[k]??'')!==String(next[k]??'')))throw Error('검사 결과의 동물·진료·수신 연결은 변경할 수 없습니다.');const changed=changes(old,next);if(changed.length&&(typeof reason!=='string'||!reason.trim()||reason.trim().length>1000))throw Error('검사 결과 수정 사유를 1~1,000자로 입력해주세요.');return changed}
 function revision(db,old,next,reason,at,id){const changed=check(db,old,next,reason);if(!changed.length)return null;if(!id||(db.labRevisions||[]).some(r=>r.id===id)||!Number.isFinite(Date.parse(at)))throw Error('수정 이력 식별번호와 시각을 확인해주세요.');return {id,recordId:old.id,patientId:old.patientId,visitId:old.visitId||null,sourceInboxId:old.sourceInboxId||null,at,reason:reason.trim(),changed,before:snapshot(old),after:snapshot(next)}}
 const api={fields,identity,writable,assertWritable,snapshot,changes,check,revision};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartLabEdits=api;
})(typeof globalThis==='undefined'?this:globalThis);
