'use strict';
(function(root){
 function contacts(owner={}){if(owner.contacts!==undefined&&!Array.isArray(owner.contacts))throw Error('연락처 저장 형식을 확인해주세요.');if(Array.isArray(owner.contacts))return owner.contacts.map(c=>({...c}));const rows=[];if(owner.phone)rows.push({id:'legacy-phone',kind:'전화',value:owner.phone,label:'',receive:false,primary:true});if(owner.email)rows.push({id:'legacy-email',kind:'이메일',value:owner.email,label:'',receive:false,primary:!rows.length});return rows}
 function validate(rows){
  if(!Array.isArray(rows)||rows.length>20)throw Error('연락처는 최대 20개까지 입력할 수 있습니다.');
  const ids=new Set(),values=new Set();const result=rows.map(row=>{const r={id:String(row.id||''),kind:row.kind,value:String(row.value||'').trim(),label:String(row.label||'').trim(),receive:row.receive===true,primary:row.primary===true};if(!r.id||ids.has(r.id))throw Error('연락처 항목을 다시 확인해주세요.');ids.add(r.id);if(!['전화','이메일'].includes(r.kind)||!r.value||r.value.length>100||r.label.length>120)throw Error('연락처와 기타사항을 확인해주세요.');if(r.kind==='이메일'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.value))throw Error('가상 이메일 형식을 확인해주세요.');const key=r.kind+':'+(r.kind==='전화'?r.value.replace(/[\s()\-]/g,''):r.value).toLowerCase();if(values.has(key))throw Error('같은 연락처가 중복되었습니다.');values.add(key);return r});
  if(result.length&&result.filter(r=>r.primary).length!==1)throw Error('대표 연락처를 하나 선택해주세요.');return result;
 }
 function legacyFields(rows){const primary=rows.find(r=>r.primary);return {phone:(primary?.kind==='전화'?primary:rows.find(r=>r.kind==='전화'))?.value||'',email:(primary?.kind==='이메일'?primary:rows.find(r=>r.kind==='이메일'))?.value||''}}
 const api={contacts,validate,legacyFields};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartContacts=api;
})(typeof globalThis==='undefined'?this:globalThis);
