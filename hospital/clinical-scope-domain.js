'use strict';
(function(root){
 function visits(db,patientId){if(!(db.patients||[]).some(p=>p.id===patientId&&!p.archived))return [];return (db.visits||[]).filter(v=>!v.archived&&v.patientId===patientId&&Number.isFinite(Date.parse(v.createdAt)))}
 function notes(db,patientId){const ids=new Set(visits(db,patientId).map(v=>v.id));return (db.notes||[]).filter(n=>!n.archived&&n.patientId===patientId&&ids.has(n.visitId)).slice().sort((a,b)=>String(b.savedAt||'').localeCompare(String(a.savedAt||'')))}
 function document(db,patientId,visitId,field){if(!['s','o','a','p'].includes(field)||!visits(db,patientId).some(v=>v.id===visitId))return;return (db.soapDocuments||[]).find(d=>!d.archived&&d.patientId===patientId&&d.visitId===visitId&&d.field===field)}
 const api={visits,notes,document};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartClinicalScope=api;
})(typeof globalThis==='undefined'?this:globalThis);
