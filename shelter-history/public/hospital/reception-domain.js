'use strict';
(function(root){
 const day=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?'':`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
 const active=v=>!v.archived&&['waiting','examining'].includes(v.status);
 function fields(input){const r={};for(const key of ['reason','provider','room','purpose','department','receptionMemo'])r[key]=String(input[key]||'').trim();if(!r.reason||r.reason.length>120)throw Error('내원 사유는 1~120자로 입력해주세요.');if(r.provider.length>40||r.room.length>40||r.department.length>60||r.receptionMemo.length>1000)throw Error('담당자·진료실·접수 메모 길이를 확인해주세요.');if(!['일반','검진','예방접종'].includes(r.purpose))throw Error('외래접수 구분을 선택해주세요.');r.provider=r.provider||'가상 수의사';return r}
 function create(db,patientId,input,stamp,id){if(!db.patients.some(p=>p.id===patientId))throw Error('접수할 동물을 선택해주세요.');if(!day(stamp)||!id||db.visits.some(v=>v.id===id))throw Error('접수 일시와 번호를 확인해주세요.');if(db.visits.some(v=>v.patientId===patientId&&active(v)&&day(v.createdAt)===day(stamp)))throw Error('이미 진행 중인 당일 접수가 있습니다.');return {id,patientId,createdAt:stamp,status:'waiting',...fields(input)}}
 function edit(db,id,input){const v=db.visits.find(v=>v.id===id);if(!v||!active(v))throw Error('진행 중인 접수만 수정할 수 있습니다.');return {...v,...fields(input)}}
 function cancel(db,id,reason,stamp){const v=db.visits.find(v=>v.id===id);if(!v||v.archived||v.status!=='waiting')throw Error('진료 대기 중인 접수만 취소할 수 있습니다.');reason=String(reason||'').trim();if(!reason||reason.length>200)throw Error('취소 사유를 1~200자로 입력해주세요.');
  for(const type of ['notes','soapDocuments','diagnoses','orders','problems','labResults','vitals','vaccines','followups'])if((db[type]||[]).some(r=>!r.archived&&r.visitId===id))throw Error('연결된 진료기록이 있어 취소할 수 없습니다. 진료 내용을 먼저 확인해주세요.');
  const appointments=(db.appointments||[]).filter(a=>!a.archived&&a.visitId===id).map(a=>({...a,status:'예약',visitId:null,lastCancelledVisitId:id,lastArrivalAt:a.arrivedAt||null,arrivedAt:null}));
  return {visit:{...v,archived:true,cancelReason:reason,cancelledAt:stamp,cancelledAppointmentIds:appointments.map(a=>a.id)},appointments};
 }
 function restore(db,id,today,stamp){const v=db.visits.find(v=>v.id===id&&v.archived);if(!v||v.status!=='waiting'||day(v.createdAt)!==today)throw Error('당일 취소한 대기 접수만 복원할 수 있습니다.');if(db.visits.some(other=>other.id!==id&&other.patientId===v.patientId&&active(other)&&day(other.createdAt)===today))throw Error('다른 당일 접수가 이미 진행 중입니다.');
  const appointments=(v.cancelledAppointmentIds||[]).map(id=>{const a=(db.appointments||[]).find(a=>a.id===id);if(!a||a.archived||a.status!=='예약'||a.visitId||a.patientId!==v.patientId||a.date!==today||a.lastCancelledVisitId!==v.id)throw Error('연결 예약이 변경되었습니다. 예약 상태를 먼저 확인해주세요.');return {...a,status:'내원',visitId:v.id,arrivedAt:a.lastArrivalAt||stamp}});
  return {visit:{...v,archived:false,restoredAt:stamp},appointments};
 }
 function apply(db,proposal){const index=db.visits.findIndex(v=>v.id===proposal.visit.id);if(index<0)throw Error('접수 정보를 찾을 수 없습니다.');db.visits[index]=proposal.visit;for(const a of proposal.appointments){const i=db.appointments.findIndex(old=>old.id===a.id);if(i<0)throw Error('연결 예약을 찾을 수 없습니다.');db.appointments[i]=a}}
 const api={day,active,fields,create,edit,cancel,restore,apply};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartReception=api;
})(typeof globalThis==='undefined'?this:globalThis);
