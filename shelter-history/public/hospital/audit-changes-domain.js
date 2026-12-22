'use strict';
(function(root){
 const common={name:'이름',date:'기준일',time:'시각',status:'상태',archived:'보관 여부',content:'내용',memo:'메모',provider:'담당자',patientId:'동물 식별번호',ownerId:'고객 식별번호',owner:'소속 고객 이름',visitId:'연결 진료 식별번호',reason:'사유'};
 const specs={
  owners:{name:'고객 이름',gender:'성별',birth:'생년월일',source:'내원 경로',customerType:'고객 분류',lifecycleStatus:'고객 상태',memo:'고객 메모',extra:'고객 기타정보'},
  patients:{name:'동물 이름',ownerId:'소속 고객 식별번호',owner:'소속 고객 이름',species:'종',breed:'품종',sex:'성별',birth:'생년월일',doctor:'담당자',status:'동물 상태',animalMemo:'동물 메모',animalAlert:'진료 특이사항',microchip:'동물등록번호',color:'털색 / 외형',neuterDate:'중성화일'},
  visits:{patientId:common.patientId,reason:'내원 사유',provider:common.provider,room:'진료실',department:'진료과목',purpose:'접수 구분',status:common.status,archived:common.archived},
  appointments:{patientId:common.patientId,date:'예약일',time:'예약 시각',duration:'소요 시간',provider:common.provider,status:common.status,content:common.content,memo:common.memo},
  admissions:{patientId:common.patientId,kind:'입원 / 호텔 구분',date:'입실일',endDate:'퇴실일',location:'병실',status:common.status,provider:common.provider,content:'입원 사유',memo:common.memo,dischargeMemo:'퇴원 안내',archived:common.archived},
  labResults:{date:'검사일',time:'검사 시각',panel:'검사 분류',analyte:'항목',value:'결과',unit:'단위',low:'직접 입력한 하한',high:'직접 입력한 상한',interpretation:'직접 입력한 판독',sample:'검체',provider:common.provider,memo:common.memo,visitId:common.visitId,archived:common.archived},
  vaccines:{date:'실시일',time:'실시 시각',name:'예방 항목',product:'제품',dose:'회차',next:'다음 예정일',provider:common.provider,batch:'제조번호',memo:common.memo,archived:common.archived},
  grooming:{date:common.date,time:common.time,endTime:'종료 시각',content:'미용 내용',status:common.status,operator:'담당자',before:'관리 전',after:'관리 후',guide:'안내',memo:common.memo,next:'다음 예정일',archived:common.archived},
  followups:{kind:'구분',date:'예정일',content:common.content,status:common.status,memo:common.memo,archived:common.archived},
  problems:{date:common.date,content:'문제 항목',status:common.status,memo:common.memo,visitId:common.visitId,archived:common.archived},
  orders:{date:'계획일',category:'분류',content:'계획 내용',quantity:'수량',status:common.status,memo:common.memo,visitId:common.visitId,archived:common.archived},
  diagnoses:{date:common.date,kind:'진단 구분',content:'진단 평가 항목',status:common.status,memo:'소견',visitId:common.visitId,archived:common.archived},
  careLogs:{date:common.date,time:common.time,category:'분류',status:common.status,content:'돌봄 / 관찰',provider:common.provider,memo:common.memo,archived:common.archived},
  wardVisits:{date:common.date,time:common.time,endTime:'종료 시각',status:common.status,content:'면회 내용',provider:common.provider,memo:common.memo,archived:common.archived},
  referrals:{date:'의뢰일',direction:'의뢰 구분',clinic:'의뢰 기관',provider:common.provider,status:common.status,dueDate:'확인 예정일',content:'의뢰 내용',response:'확인한 결과',memo:common.memo,archived:common.archived},
  soapDocuments:{field:'SOAP 구분',text:'상세 소견',visitId:common.visitId,archived:common.archived},
  labCatalog:{code:'항목 코드',panel:'분류',name:'항목명',unit:'단위',memo:'항목 설명',archived:common.archived}
 };
 function snapshot(type,record){if(!Object.hasOwn(specs,type))return null;const values={};for(const key of Object.keys(specs[type])){const value=record?.[key];if(value===undefined||value===null)values[key]='';else if(typeof value==='string')values[key]=value;else if(typeof value==='boolean')values[key]=value?'예':'아니오';else if(typeof value==='number'&&Number.isFinite(value))values[key]=String(value)}return values}
 function clipped(value){const points=Array.from(value??'');return {value:points.slice(0,2000).join(''),truncated:points.length>2000}}
 function compare(type,before,record){if(!Object.hasOwn(specs,type)||before===null)return null;const after=snapshot(type,record),fields=[];for(const [key,label]of Object.entries(specs[type])){const a=before[key]??'',b=after[key]??'';if(a===b)continue;const previous=clipped(a),next=clipped(b);fields.push({key,label,before:previous.value,after:next.value,beforeTruncated:previous.truncated,afterTruncated:next.truncated})}return {version:1,fields}}
 function read(input){if(input===undefined||input===null)return null;if(!input||input.version!==1||!Array.isArray(input.fields)||input.fields.length>30||input.fields.some(r=>!r||!['key','label','before','after'].every(k=>typeof r[k]==='string')||r.key.length>80||r.label.length>100||Array.from(r.before).length>2000||Array.from(r.after).length>2000||typeof r.beforeTruncated!=='boolean'||typeof r.afterTruncated!=='boolean'))throw Error('저장된 변경 상세 형식을 확인해주세요. 원본 이력을 수정하지 않았습니다.');return input}
 const api={snapshot,compare,read};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartAuditChanges=api;
})(typeof globalThis==='undefined'?this:globalThis);
