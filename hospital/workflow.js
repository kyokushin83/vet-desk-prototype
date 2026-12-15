'use strict';
// Detail-list navigation and draft protection for browser-local fictional records.
const detailListFilters={};
const filterBar=document.createElement('div');
filterBar.id='details-list-filters';
filterBar.className='detail-list-filters';
filterBar.innerHTML='<label>내용 검색<input id="detail-search" type="search" placeholder="항목·내용·담당자" maxlength="100"></label><label>시작일<input id="detail-from" type="date"></label><label>종료일<input id="detail-to" type="date"></label><label>상태<select id="detail-status"><option value="">전체</option></select></label><button id="detail-filter-reset" type="button">조건 초기화</button><span id="detail-filter-count" role="status"></span><p id="detail-filter-error" class="detail-error" role="alert"></p>';
$('#details-list-toolbar').after(filterBar);
function currentListFilter(){return detailListFilters[activeDetailList]||{query:'',from:'',to:'',status:''}}
const beforeFilteredDetailList=renderDetailList;
renderDetailList=function(){
 beforeFilteredDetailList();
 if(!activeDetailList)return;
 const type=activeDetailList,filter=currentListFilter(),all=detailRows(type),statusField=detailSpecs[type].fields.find(([key])=>key==='status');
 $('#detail-search').value=filter.query;$('#detail-from').value=filter.from;$('#detail-to').value=filter.to;
 $('#detail-status').innerHTML='<option value="">전체</option>'+(statusField?statusField[2].map(value=>`<option value="${esc(value)}">${esc(value)}</option>`).join(''):'');
 $('#detail-status').value=filter.status;$('#detail-status').disabled=!statusField;
 let rows=[];
 try{rows=detailDomain.filterRecords(all,filter,record=>detailSpecs[type].columns.map(([key])=>String(detailLabel(record,key))).join(' '));$('#detail-filter-error').textContent=''}catch(error){$('#detail-filter-error').textContent=error.message}
 if(!rows.some(record=>record.id===detailsState.selected[type]))delete detailsState.selected[type];
 $('#details-list-content').innerHTML=detailTable(type,rows);
 if(!rows.length&&all.length)$('#details-list-content .detail-empty').textContent=$('#detail-filter-error').textContent?'조회 날짜를 확인해주세요.':'검색 조건에 맞는 기록이 없습니다.';
 syncListSelection();
 $('#detail-filter-count').textContent=`조회 ${rows.length} / 전체 ${all.length}건`;
 if(type==='vitals')$('#details-list-caption').textContent=detailCaption(type)+' 그래프는 날짜 검색과 관계없이 최근 측정값을 표시합니다.';
};
function syncListSelection(){if(!activeDetailList)return;const selected=detailsState.selected[activeDetailList];$('#details-list-toolbar').querySelectorAll('[data-detail="edit"],[data-detail="archive"]').forEach(button=>button.disabled=!selected)}
const beforeFilteredSelect=selectDetail;selectDetail=function(type,id){beforeFilteredSelect(type,id);if(type===activeDetailList)syncListSelection()};
filterBar.addEventListener('input',updateListFilters);
filterBar.addEventListener('change',updateListFilters);
function updateListFilters(event){
 if(!activeDetailList||!event.target.matches('input,select'))return;
 const active=event.target.id,start=event.target.selectionStart,end=event.target.selectionEnd;
 detailListFilters[activeDetailList]={query:$('#detail-search').value,from:$('#detail-from').value,to:$('#detail-to').value,status:$('#detail-status').value};
 renderDetailList();
 const control=$('#'+active);control.focus();if(control.type==='search'&&start!==null)control.setSelectionRange(start,end);
}
$('#detail-filter-reset').addEventListener('click',()=>{delete detailListFilters[activeDetailList];renderDetailList();$('#detail-search').focus()});

// Modal draft checks compare field values, so returning to the original values clears the warning.
const draftForms=[['details-form-dialog','details-record-form'],['patient-dialog','patient-form'],['registry-owner-dialog','registry-owner-form']].map(([dialogId,formId])=>({dialog:$('#'+dialogId),form:$('#'+formId),baseline:null}));
function formSnapshot(form){return JSON.stringify([...new FormData(form)].filter(([key])=>key!=='visitId'))}
function hasFormDraft(entry){return entry.dialog.open&&entry.baseline!==null&&formSnapshot(entry.form)!==entry.baseline}
let pendingFormClose=null;
const formDiscardDialog=detailDialog('workflow-discard-dialog','저장하지 않은 입력',`<p class="detail-callout">입력한 내용이 아직 저장되지 않았습니다.</p><p id="workflow-discard-context" class="detail-patient"></p><div class="dialog-actions"><button type="button" data-workflow="stay">계속 작성</button><button type="button" data-workflow="discard">변경 버리고 닫기</button><button type="button" data-workflow="save" class="native-primary">저장 후 닫기</button></div>`,'detail-form-window');
function requestFormClose(entry){
 if(!hasFormDraft(entry)){entry.dialog.close();return}
 pendingFormClose=entry;$('#workflow-discard-context').textContent=entry.dialog.querySelector('h2')?.textContent||'작성 중인 기록';formDiscardDialog.showModal();
}
for(const entry of draftForms){
 new MutationObserver(()=>{entry.baseline=entry.dialog.open?formSnapshot(entry.form):null}).observe(entry.dialog,{attributes:true,attributeFilter:['open']});
 entry.dialog.addEventListener('cancel',event=>{event.preventDefault();requestFormClose(entry)});
}
document.addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button)return;
 const entry=draftForms.find(entry=>entry.dialog.id===button.dataset.close);
 if(entry){event.preventDefault();event.stopImmediatePropagation();requestFormClose(entry);return}
 const action=button.dataset.workflow;if(!action)return;
 const pending=pendingFormClose;formDiscardDialog.close();pendingFormClose=null;
 if(!pending||!pending.dialog.open)return;
 if(action==='discard')pending.dialog.close();
 else if(action==='save')pending.form.requestSubmit();
},true);
// While the draft decision is open, Ctrl+S must take the same path as “save and close”.
window.addEventListener('keydown',event=>{
 if(formDiscardDialog.open&&(event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){
  event.preventDefault();event.stopImmediatePropagation();const pending=pendingFormClose;formDiscardDialog.close();pendingFormClose=null;if(pending?.dialog.open)pending.form.requestSubmit();
 }
},true);
window.addEventListener('beforeunload',event=>{if(draftForms.some(hasFormDraft)){event.preventDefault();event.returnValue=''}});

// Search saved visits using the same fictional local database as the reception and SOAP views.
const historyDialog=detailDialog('workflow-history-dialog','진료기록 검색',`<div class="detail-window-body"><div class="detail-callout">이 브라우저에 저장한 가상 접수·진료기록을 조회합니다.</div><div class="detail-list-filters"><label>진료 내용 검색<input id="history-query" type="search" maxlength="100" placeholder="보호자·동물·진료 내용"></label><label>진료 시작일<input id="history-from" type="date"></label><label>진료 종료일<input id="history-to" type="date"></label><label>진료 상태<select id="history-status"><option value="">전체</option><option value="waiting">진료 대기</option><option value="examining">진료 중</option><option value="completed">진료 완료</option><option value="cancelled">접수 취소</option></select></label><label class="history-scope"><input id="history-patient-only" type="checkbox" checked>선택 동물만</label><button data-history="reset">조건 초기화</button></div><p id="history-summary" class="detail-patient" role="status"></p><p id="history-error" class="detail-error" role="alert"></p><div id="history-records" class="detail-table-scroll detail-list"></div></div><div class="dialog-actions"><button data-close="workflow-history-dialog">닫기</button></div>`);
function renderVisitHistory(){
 const selectedOnly=$('#history-patient-only').checked,visits=db.visits.filter(v=>!selectedOnly||v.patientId===selectedPatientId).map(v=>({...v,status:v.archived?'cancelled':v.status,date:localDate(new Date(v.createdAt))})).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 const filter={query:$('#history-query').value,from:$('#history-from').value,to:$('#history-to').value,status:$('#history-status').value};
 let rows=[];
 try{rows=detailDomain.filterRecords(visits,filter,v=>{const p=db.patients.find(p=>p.id===v.patientId),n=db.notes.find(n=>n.visitId===v.id);return [p?.name,p?.owner,p?.breed,v.reason,v.provider,...['s','o','a','p'].map(k=>n?.[k])].join(' ')});$('#history-error').textContent=''}catch(error){$('#history-error').textContent=error.message}
 $('#history-summary').textContent=`${selectedOnly?(patient()?patient().owner+' / '+patient().name:'선택한 동물 없음'):'전체 동물'} · 조회 ${rows.length} / 전체 ${visits.length}건`;
 $('#history-records').innerHTML=`<table class="native-table"><thead><tr><th>접수일</th><th>시간</th><th>동물</th><th>보호자</th><th>내원 사유</th><th>상태</th><th>SOAP</th><th>조회</th></tr></thead><tbody>${rows.length?rows.map(v=>{const p=db.patients.find(p=>p.id===v.patientId),n=db.notes.find(n=>n.visitId===v.id);return `<tr><td>${esc(v.date)}</td><td>${esc(time(v.createdAt))}</td><td>${esc(p?.name||'—')}</td><td>${esc(p?.owner||'—')}</td><td>${esc(v.reason)}</td><td>${esc(statusLabels[v.status])}</td><td>${n?'저장됨':'미작성'}</td><td><button data-history-visit="${esc(v.id)}">차트 열기</button></td></tr>`}).join(''):'<tr><td colspan="8" class="detail-empty">조회 조건에 맞는 진료기록이 없습니다.</td></tr>'}</tbody></table>`;
}
historyDialog.addEventListener('input',renderVisitHistory);historyDialog.addEventListener('change',renderVisitHistory);
const beforeWorkflowModule=showModule;showModule=function(title){if(title==='입원/호텔')return openDetailList('admissions');if(title==='검색/출력'){renderVisitHistory();historyDialog.showModal();return}return beforeWorkflowModule(title)};
document.addEventListener('click',event=>{const button=event.target.closest('button');if(!button)return;if(button.dataset.history==='reset'){for(const id of ['history-query','history-from','history-to','history-status'])$('#'+id).value='';$('#history-patient-only').checked=true;renderVisitHistory()}if(button.dataset.historyVisit){const v=db.visits.find(v=>v.id===button.dataset.historyVisit);if(!v)return;historyDialog.close();guard(()=>{selectedPatientId=v.patientId;selectedVisitId=v.id;render();setView('chart')})}});
