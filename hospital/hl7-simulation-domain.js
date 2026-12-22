'use strict';
(function(root){
 const devices=typeof module!=='undefined'&&module.exports?require('./device-domain.js'):root.ChartDevices;
 // Deliberately restricted synthetic file profile; not a general HL7/device adapter.
 function fail(label){throw Error('합성 HL7 시험 파일의 '+label+'을 확인해주세요. 실제 장비 파일은 지원하지 않습니다.')}
 function fields(row,allowed){for(let i=1;i<row.length;i++)if(row[i]&&!allowed.includes(i))fail(row[0]+' 미지원 필드')}
 function atom(value,label,max){if(typeof value!=='string'||!value||value!==value.trim()||value.length>max||/[|^~\\&\x00-\x1f\x7f]/.test(value))fail(label);return value}
 function testId(value,label,max){atom(value,label,max);if(!/^TEST-[A-Za-z0-9._-]+$/.test(value))fail(label);return value}
 function timestamp(value){if(typeof value!=='string'||!/^\d{14}[+-]\d{4}$/.test(value))fail('시간대 포함 일시');return value.slice(0,4)+'-'+value.slice(4,6)+'-'+value.slice(6,8)+'T'+value.slice(8,10)+':'+value.slice(10,12)+':'+value.slice(12,14)+value.slice(14,17)+':'+value.slice(17,19)}
 function parse(source){
  if(typeof source!=='string'||new TextEncoder().encode(source).length>131072||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\ufffd]/.test(source))fail('파일 크기·문자');
  const rows=source.replace(/^\ufeff/,'').replace(/\r\n/g,'\r').replace(/\n/g,'\r').replace(/\r$/,'').split('\r').map(line=>line.split('|'));
  if(rows.length<4||rows.length>53||rows[0][0]!=='MSH'||rows[1][0]!=='PID'||rows[2][0]!=='OBR'||rows.slice(3).some(row=>row[0]!=='OBX'))fail('단일 MSH/PID/OBR/OBX 순서');
  const [m,p,o]=rows;
  fields(m,[1,2,4,6,8,9,10,11]);if(m[1]!=='^~\\&'||m[2]!=='VETDESK-SIM'||m[4]!=='VETDESK'||m[8]!=='ORU^R01'||m[10]!=='T'||m[11]!=='2.5')fail('시험 발신자·수신자·메시지 형식');testId(m[9],'메시지 식별번호',100);
  fields(p,[1,3,5]);if(p[1]!=='1'||p[5]!=='TEST^ANIMAL')fail('합성 동물 표시');const patientCode=testId(p[3],'시험 동물 식별번호',80);
  fields(o,[1,2,4,7]);if(o[1]!=='1'||o[4]!=='TEST^Synthetic panel')fail('시험 검사 묶음');const sampleId=testId(o[2],'시험 검체 식별번호',100),collectedAt=timestamp(o[7]);
  const results=rows.slice(3).map((r,index)=>{
   fields(r,[1,2,3,5,6,11]);if(r[1]!==String(index+1)||!['NM','ST'].includes(r[2])||r[11]!=='F')fail('결과 순서·자료형·최종 상태');
   const identity=(r[3]||'').split('^');if(identity.length!==2)fail('항목 코드와 이름');const code=atom(identity[0],'항목 코드',80),name=atom(identity[1],'항목 이름',180),value=atom(r[5],'결과 값',200),unit=r[6]?atom(r[6],'단위',80):'';
   if(r[2]==='NM'&&(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)||!Number.isFinite(Number(value))))fail('숫자 결과');
   return {code,name,value,unit};
  });
  const payload=devices.normalize({schema:devices.schema,simulation:true,deviceId:'file-simulation',patientCode,sampleId,collectedAt,results});
  // Validate message timestamp with the same strict date rules without storing unused headers.
  devices.normalize({...payload,collectedAt:timestamp(m[6])});return payload;
 }
 const api={parse};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartHL7Simulation=api;
})(typeof globalThis==='undefined'?this:globalThis);
