'use strict';
(function(root){
 const chart=typeof module!=='undefined'&&module.exports?require('./chart-domain.js'):root.ChartDomain;
 const devices=typeof module!=='undefined'&&module.exports?require('./device-domain.js'):root.ChartDevices;
 function receivedDay(value){if(typeof value!=='string'||!value||!Number.isFinite(Date.parse(value)))return '';const d=new Date(value);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
 function patientFor(db,record){const links=devices.matches(db,record.payload);const id=record.patientId||(links.length===1?links[0].patientId:null);return (db.patients||[]).find(p=>p.id===id)}
 function receiptTime(value){const n=Date.parse(value);return Number.isFinite(n)?n:-Infinity}
 function filter(db,options={}){const {from='',to='',query='',status='',patientId,deviceId=''}=options;if(deviceId)devices.validDevice(deviceId);if(!['','대기','보류','반영완료'].includes(status))throw Error('수신 상태를 확인해주세요.');const rows=(db.deviceInbox||[]).map(r=>({...r,date:receivedDay(r.receivedAt)})).filter(r=>(!deviceId||r.payload.deviceId===deviceId)&&(!from&&!to||chart.validDate(r.date))&&(patientId===undefined||patientFor(db,r)?.id===patientId));return chart.filterRecords(rows,{from,to,query,status},r=>{const p=patientFor(db,r);return [r.payload.sampleId,r.payload.patientCode,r.payload.deviceId,p?.name,p?.owner,r.status,r.holdReason,...r.payload.results.flatMap(value=>[value.code,value.name,value.value,value.unit])].join(' ')}).sort((a,b)=>(receiptTime(a.receivedAt)-receiptTime(b.receivedAt))||a.id.localeCompare(b.id)).map(r=>(db.deviceInbox||[]).find(original=>original.id===r.id))}
 const api={receivedDay,patientFor,filter};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartDeviceQuery=api;
})(typeof globalThis==='undefined'?this:globalThis);
