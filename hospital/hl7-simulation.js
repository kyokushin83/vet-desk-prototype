'use strict';
const hl7TestInput=document.createElement('input');hl7TestInput.type='file';hl7TestInput.accept='.hl7,text/plain';hl7TestInput.hidden=true;hl7TestInput.id='device-hl7-simulation-file';deviceDialog.append(hl7TestInput);
const hl7TestButton=document.createElement('button');hl7TestButton.type='button';hl7TestButton.textContent='합성 HL7 시험 파일 읽기';deviceFileButton.after(hl7TestButton);
hl7TestButton.addEventListener('click',()=>hl7TestInput.click());
hl7TestInput.addEventListener('change',async event=>{
 const file=event.target.files?.[0];hl7TestInput.value='';if(!file)return;hl7TestButton.disabled=true;
 try{
  if(!file.name.toLowerCase().endsWith('.hl7')||file.size>131072)throw Error('128KB 이하 합성 시험 .hl7 파일을 선택해주세요.');
  const payload=ChartHL7Simulation.parse(await file.text());
  if(!deviceDialog.open||!devicesReadable||!detailsReadable)throw Error('장비 수신함을 열고 다시 시험해주세요.');
  $('#device-error').textContent='';receiveDeviceSample(payload);
 }catch(error){$('#device-error').textContent=error.message}finally{hl7TestButton.disabled=false}
});
const hl7TestNote=document.createElement('p');hl7TestNote.className='detail-caption';hl7TestNote.textContent='합성 HL7 파일 시험: VETDESK-SIM 발신·시험 모드·TEST 식별번호의 제한된 예제만 읽습니다. 실제 장비 지원 형식이 아닙니다. 파일 원문 대신 시험 식별번호·검사값을 변환해 저장합니다.';deviceDialog.querySelector('.device-contract').append(hl7TestNote);
