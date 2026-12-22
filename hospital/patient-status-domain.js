'use strict';
(function(root){
 const chart=typeof module!=='undefined'&&module.exports?require('./chart-domain.js'):root.ChartDomain;
 const statuses=Object.freeze(['정상','관찰','보호','입원','사망']);
 function status(p){const value=p?.status??'정상';if(!statuses.includes(value))throw Error('기존 동물 상태를 확인해주세요. 지원하지 않는 상태를 덮어쓰지 않습니다.');return value}
 function stamp(at){if(typeof at!=='string'||!Number.isFinite(Date.parse(at))||new Date(at).toISOString()!==at)throw Error('상태 기록 시각을 확인해주세요.');return at}
 function reason(value){if(typeof value!=='string'||!value.trim()||value.trim().length>1000||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value))throw Error('변경 사유를 1~1,000자로 입력해주세요.');return value.trim()}
 function history(p){const rows=p?.statusHistory??[];if(!Array.isArray(rows))throw Error('동물 상태 이력 형식을 확인해주세요.');let previous=null;for(const r of rows){if(!r||!statuses.includes(r.from)||!statuses.includes(r.to)||r.from===r.to||!chart.validDate(r.effectiveDate)||previous&&(previous.to!==r.from||previous.effectiveDate>r.effectiveDate))throw Error('동물 상태 이력 순서를 확인해주세요.');reason(r.reason);stamp(r.at);previous=r}if(previous&&previous.to!==status(p))throw Error('현재 동물 상태와 변경 이력이 일치하지 않습니다.');return rows}
 function change(db,id,next,effectiveDate,note,at,today){const p=(db.patients||[]).find(p=>p.id===id&&!p.archived);if(!p)throw Error('상태를 변경할 동물을 선택해주세요.');const from=status(p),records=history(p);if(!statuses.includes(next)||next===from)throw Error('현재와 다른 동물 상태를 선택해주세요.');if(!chart.validDate(today)||!chart.validDate(effectiveDate)||effectiveDate>today)throw Error('변경 날짜는 오늘까지의 날짜로 입력해주세요.');if(p.birth&&(!chart.validDate(p.birth)||effectiveDate<p.birth))throw Error('변경 날짜와 동물 생년월일을 확인해주세요.');if(records.length&&effectiveDate<records.at(-1).effectiveDate)throw Error('이전 상태 변경일보다 앞선 날짜를 입력할 수 없습니다.');const entry={from,to:next,effectiveDate,reason:reason(note),at:stamp(at)};return {...p,status:next,statusUpdatedAt:at,statusHistory:[...records,entry]}}
 const api={statuses,status,history,change};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartPatientStatus=api;
})(typeof globalThis==='undefined'?this:globalThis);
