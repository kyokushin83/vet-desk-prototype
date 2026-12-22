'use strict';
(function(root){
 const chart=typeof module!=='undefined'&&module.exports?require('./chart-domain.js'):root.ChartDomain;
 function dateOf(value){if(!value)return '';const d=new Date(value);return Number.isNaN(d.getTime())?'':`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
 function customerRows(db){
  return (db.owners||[]).flatMap((o,index)=>{const pets=db.patients.filter(p=>p.ownerId===o.id);return (pets.length?pets:[null]).map(p=>{const dates=(db.visits||[]).filter(v=>p&&!v.archived&&v.patientId===p.id).map(v=>dateOf(v.createdAt)).filter(Boolean).sort();return {ownerId:o.id,patientId:p?.id||'',ownerCode:String(1001+index),owner:o.name,phone:o.phone||'',email:o.email||'',address:o.address||'',ownerDate:dateOf(o.createdAt),patientCode:p?String(1001+db.patients.indexOf(p)):'',name:p?.name||'',species:p?.species||'',breed:p?.breed||'',sex:p?.sex||'',birth:p?.birth||'',status:p?(p.status||'정상'):'',patientDate:dateOf(p?.createdAt),lastVisit:dates.at(-1)||'',microchip:typeof p?.microchip==='string'?p.microchip:'',color:typeof p?.color==='string'?p.color:'',neuterDate:typeof p?.neuterDate==='string'?p.neuterDate:''}})});
 }
 function customers(db,filter={}){const rows=customerRows(db).map(r=>({...r,date:filter.dateKind==='lastVisit'?r.lastVisit:r.ownerDate})).filter(r=>!(filter.from||filter.to)||r.date);return chart.filterRecords(rows,filter,r=>{const o=db.owners.find(o=>o.id===r.ownerId);return [r.ownerCode,r.owner,r.phone,r.email,r.patientCode,r.name,r.species,r.breed,r.microchip,r.color,...(Array.isArray(o?.contacts)?o.contacts.flatMap(c=>[c.value,c.label]):[])].join(' ')})}
 function report(db,patientId,options={}){
  const patient=db.patients.find(p=>p.id===patientId);if(!patient)throw Error('출력할 동물을 선택해주세요.');
  const owner=(db.owners||[]).find(o=>o.id===patient.ownerId),filter={from:options.from||'',to:options.to||''};
  // Validate the range even when no matching records exist. Never infer missing dates.
  chart.filterRecords([],filter);
  const visitIndex=new Map((db.visits||[]).map(v=>[v.id,v])),admissionIndex=new Map((db.admissions||[]).map(a=>[a.id,a])),linkExclusions={};
  const rows=type=>chart.filterRecords((db[type]||[]).filter(r=>!r.archived&&r.patientId===patientId&&(!(filter.from||filter.to)||chart.validDate(r.date))),filter).filter(r=>{const v=r.visitId?visitIndex.get(r.visitId):null,a=['careLogs','wardVisits'].includes(type)?admissionIndex.get(r.admissionId):null,invalidVisit=r.visitId&&(!v||v.archived||v.patientId!==patientId),invalidAdmission=['careLogs','wardVisits'].includes(type)&&(!a||a.patientId!==patientId);if(invalidVisit||invalidAdmission){linkExclusions[type]=(linkExclusions[type]||0)+1;return false}return true}).slice().sort((a,b)=>(a.date+' '+(a.time||'')).localeCompare(b.date+' '+(b.time||''))*(options.latestFirst?-1:1));
  const visits=chart.filterRecords((db.visits||[]).filter(v=>!v.archived&&v.patientId===patientId).map(v=>({...v,date:dateOf(v.createdAt)})),filter).sort((a,b)=>a.createdAt.localeCompare(b.createdAt)*(options.latestFirst?-1:1));
  const wardRows=type=>rows(type).map(r=>{const a=(db.admissions||[]).find(a=>a.id===r.admissionId&&a.patientId===patientId);return {...r,admissionLabel:a?[a.date,a.kind,a.location||'병실 미등록',a.archived?'보관된 입원':''].filter(Boolean).join(' / '):'연결 확인 필요'}});
  return {patient,owner,linkExclusions,visits:visits.map(v=>({...v,note:(db.notes||[]).find(n=>!n.archived&&n.patientId===patientId&&n.visitId===v.id),documents:(db.soapDocuments||[]).filter(d=>!d.archived&&d.patientId===patientId&&d.visitId===v.id),diagnoses:(db.diagnoses||[]).filter(d=>!d.archived&&d.patientId===patientId&&d.visitId===v.id)})),problems:rows('problems'),vaccines:rows('vaccines'),vitals:rows('vitals'),labResults:rows('labResults'),orders:rows('orders'),careLogs:wardRows('careLogs'),wardVisits:wardRows('wardVisits')};
 }
 function csv(headers,rows){const cell=value=>{let s=String(value??'');if(/^[\s\uFEFF]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};return '\uFEFF'+[headers,...rows].map(row=>row.map(cell).join(',')).join('\r\n')}
 const api={dateOf,customerRows,customers,report,csv};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartReports=api;
})(typeof globalThis==='undefined'?this:globalThis);
