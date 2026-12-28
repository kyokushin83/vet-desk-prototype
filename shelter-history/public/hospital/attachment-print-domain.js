'use strict';
(function(root){
 const chart=typeof module!=='undefined'&&module.exports?require('./chart-domain.js'):root.ChartDomain;
 const attachments=typeof module!=='undefined'&&module.exports?require('./referral-images-domain.js'):root.ChartAttachments;
 function select(db,patientId,options={}){if(!patientId||!(db.patients||[]).some(p=>p.id===patientId&&!p.archived))throw Error('이미지를 출력할 동물을 선택해주세요.');const limit=options.limit??24;if(!Number.isInteger(limit)||limit<1||limit>24)throw Error('이미지 출력은 한 번에 1~24장까지 가능합니다.');const times=new Map((db.visits||[]).map(v=>[v.id,Date.parse(v.createdAt)]));const rows=chart.filterRecords(attachments.images(db,patientId),{from:options.from||'',to:options.to||''}).sort((a,b)=>((times.get(a.visitId)-times.get(b.visitId))||a.id.localeCompare(b.id))*(options.latestFirst?-1:1));return {images:rows.slice(0,limit),total:rows.length,omitted:Math.max(0,rows.length-limit)}}
 const api={select};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartAttachmentPrint=api;
})(typeof globalThis==='undefined'?this:globalThis);
