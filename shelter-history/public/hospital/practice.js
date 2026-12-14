'use strict';
const practiceDomain=ChartPractice;
const vaccineCategories=['종합백신','코로나장염백신','기관지염백신','광견병백신','신종인플루엔자백신','심장사상충 예방','외부기생충 예방','구충제'];
detailSpecs.vaccines.fields.splice(1,0,['time','접종·실시 시간','time']);
detailSpecs.vaccines.fields.splice(4,0,['product','제품명 — 직접 입력','text']);
detailSpecs.vaccines.columns.splice(1,0,['time','시간']);
detailSpecs.vaccines.columns.splice(3,0,['product','제품명']);
detailSpecs.admissions.fields.splice(6,0,['provider','담당자','text']);
detailSpecs.admissions.fields.push(['dischargeMemo','퇴원·퇴실 메모','textarea']);
detailSpecs.admissions.columns.push(['provider','담당자']);
let vaccineCategory='',vaccineSelectedId=null;
const vaccineWorkspace=detailDialog('practice-vaccines-dialog','백신 · 예방 관리',`<div class="detail-window-body"><p id="practice-vaccine-patient" class="detail-patient"></p><div class="vaccine-category-layout"><aside><div class="mini-heading">백신 Category</div><div id="practice-vaccine-categories" class="vaccine-category-list"></div></aside><section><div class="mini-heading">Vaccine / Medicine</div><div class="practice-category-card"><h3 id="practice-vaccine-category-title"></h3><p>항목명·제품·회차·실시일·다음 예정일을 직접 입력합니다.</p><p>권장 접종 간격, 가격, 자동 처방은 설정되어 있지 않습니다.</p><button data-practice="vaccine-new" class="native-primary">＋ 접종·예방 기록</button><button data-detail="list" data-type="vaccines">전체 목록 / 검색</button></div></section></div><div class="vaccine-history-layout"><section><div class="mini-heading">백신 내역 · 항목별 최종 기록</div><div id="practice-vaccine-summary" class="detail-table-scroll"></div></section><section><div class="mini-heading">백신 접종 내역</div><div class="detail-toolbar"><button data-practice="vaccine-edit">선택 기록 수정 / 예정일 변경</button><button data-practice="vaccine-archive">선택 기록 보관</button><button data-report="vaccine">접종내역 출력</button></div><div id="practice-vaccine-history" class="detail-table-scroll"></div></section></div><p class="detail-caption">선택한 동물의 가상 접종 이력입니다. 분류를 선택해도 기록을 자동 생성하지 않습니다. 다음 예정일은 직접 지정하며 알림을 발송하지 않습니다.</p></div><div class="dialog-actions"><button data-close="practice-vaccines-dialog">닫기</button></div>`,'vaccine-workspace-window');
function renderVaccineWorkspace(){
 const p=patient(),history=practiceDomain.vaccineHistory(db,selectedPatientId,vaccineCategory),summary=practiceDomain.vaccineSummary(db,selectedPatientId,vaccineCategories);
 $('#practice-vaccine-patient').textContent=p?p.owner+' / '+p.name:'동물 선택 없음';
 $('#practice-vaccine-categories').innerHTML=['',...summary.map(s=>s.name)].map(name=>`<button data-vaccine-category="${esc(name)}" class="${name===vaccineCategory?'selected':''}" aria-pressed="${String(name===vaccineCategory)}">${esc(name||'전체 접종 내역')}</button>`).join('');
 $('#practice-vaccine-category-title').textContent=vaccineCategory||'전체 접종·예방 항목';
 $('#practice-vaccine-summary').innerHTML=`<table class="native-table"><thead><tr><th>백신명</th><th>최종 회차</th><th>최종일</th><th>예정일</th></tr></thead><tbody>${summary.map(({name,record:r})=>`<tr><td><button data-vaccine-category="${esc(name)}">${esc(name)}</button></td><td>${esc(r?.dose||'')}</td><td>${esc(r?.date||'')}</td><td>${esc(r?.next||'')}</td></tr>`).join('')}</tbody></table>`;
 if(!history.some(r=>r.id===vaccineSelectedId))vaccineSelectedId=null;
 $('#practice-vaccine-history').innerHTML=`<table class="native-table"><thead><tr><th>선택</th><th>회차</th><th>항목 / 제품명</th><th>날짜</th><th>시간</th><th>다음 예정일</th><th>담당</th><th>제조번호</th><th>메모</th></tr></thead><tbody>${history.length?history.map(r=>`<tr class="${r.id===vaccineSelectedId?'selected':''}"><td><button data-vaccine-record="${esc(r.id)}" aria-pressed="${String(r.id===vaccineSelectedId)}">선택</button></td><td>${esc(r.dose)}</td><td>${esc(r.name)}${r.product?'<br>'+esc(r.product):''}</td><td>${esc(r.date)}</td><td>${esc(r.time||'')}</td><td>${esc(r.next||'')}</td><td>${esc(r.provider||'')}</td><td>${esc(r.batch||'')}</td><td>${esc(r.memo||'')}</td></tr>`).join(''):'<tr><td colspan="9" class="detail-empty">선택한 항목의 기록이 없습니다.</td></tr>'}</tbody></table>`;
 for(const action of ['vaccine-edit','vaccine-archive'])vaccineWorkspace.querySelector(`[data-practice="${action}"]`).disabled=!vaccineSelectedId;
}
function openVaccineWorkspace(){if(!patient()){notify('동물을 먼저 선택해주세요.');return}vaccineCategory='';vaccineSelectedId=null;renderVaccineWorkspace();vaccineWorkspace.showModal()}

let wardSelectedId=null,wardResults=[];
const wardDialog=detailDialog('practice-ward-dialog','입원 / 퇴원 · 호텔 조회',`<div class="detail-window-body"><div class="detail-list-filters"><label>동물·보호자·병실 검색<input id="ward-query" type="search" maxlength="100"></label><label>재원 기간 시작<input id="ward-from" type="date"></label><label>재원 기간 종료<input id="ward-to" type="date"></label><label>구분<select id="ward-kind"><option value="">전체</option><option>입원</option><option>호텔</option></select></label><label>상태<select id="ward-status"><option value="">전체</option><option>입원</option><option>퇴원</option></select></label><button data-practice="ward-reset">조건 초기화</button></div><div class="detail-toolbar"><button data-practice="ward-new">입원 등록</button><button data-practice="hotel-new">호텔 등록</button><button data-practice="ward-edit">선택 내역 수정 / 퇴원</button><button data-practice="ward-open">동물 차트 열기</button><button data-detail="list" data-type="admissions">전체 목록 / 보관</button></div><p id="ward-error" class="detail-error" role="alert"></p><div class="ward-layout"><div id="ward-records" class="detail-table-scroll"></div><aside><div class="mini-heading">입원·입실 메모</div><p id="ward-admission-memo" class="report-text"></p><div class="mini-heading">퇴원·퇴실 메모</div><p id="ward-discharge-memo" class="report-text"></p></aside></div><p id="ward-count" class="detail-patient" role="status"></p><p class="detail-caption">재원 기간과 겹치는 기록을 조회합니다. 사용일은 입실·퇴실 당일을 포함한 달력 일수이며 입원 중이면 오늘까지 표시합니다. 금액·정산과 연결되지 않습니다.</p></div><div class="dialog-actions"><button data-close="practice-ward-dialog">닫기</button></div>`,'ward-workspace-window');
function renderWard(){
 try{wardResults=practiceDomain.admissions(db,{query:$('#ward-query').value,from:$('#ward-from').value,to:$('#ward-to').value,kind:$('#ward-kind').value,status:$('#ward-status').value},localDate());$('#ward-error').textContent=''}catch(error){wardResults=[];$('#ward-error').textContent=error.message}
 if(!wardResults.some(r=>r.id===wardSelectedId))wardSelectedId=null;
 $('#ward-records').innerHTML=`<table class="native-table"><thead><tr><th>선택</th><th>구분</th><th>입원실명</th><th>입원/입실일</th><th>퇴원/퇴실일</th><th>사용일</th><th>상태</th><th>보호자</th><th>전화번호</th><th>입원동물</th><th>담당자</th><th>사유</th></tr></thead><tbody>${wardResults.length?wardResults.map(r=>`<tr class="${wardSelectedId===r.id?'selected':''}"><td><button data-ward-record="${esc(r.id)}">선택</button></td>${['kind','location','date','endDate','days','status','owner','phone','patientName','provider','content'].map(key=>`<td>${esc(r[key]??'')}</td>`).join('')}</tr>`).join(''):'<tr><td colspan="12" class="detail-empty">조회 조건에 맞는 입원·호텔 기록이 없습니다.</td></tr>'}</tbody></table>`;
 const selected=wardResults.find(r=>r.id===wardSelectedId);$('#ward-admission-memo').textContent=selected?.memo||'기록 없음';$('#ward-discharge-memo').textContent=selected?.dischargeMemo||'기록 없음';
 for(const action of ['ward-edit','ward-open'])wardDialog.querySelector(`[data-practice="${action}"]`).disabled=!selected;
 $('#ward-count').textContent=`조회 ${wardResults.length}건 · 입원/호텔 이용 중 ${wardResults.filter(r=>r.status==='입원').length}건 · 퇴원/퇴실 ${wardResults.filter(r=>r.status==='퇴원').length}건`;
}
function openWard(){renderWard();wardDialog.showModal()}
const wardRibbon=document.createElement('div');wardRibbon.className='ribbon';wardRibbon.hidden=true;wardRibbon.innerHTML=[['ward-new','bed','입원'],['hotel-new','bed','호텔'],['ward-query','search','입퇴원 조회'],['ward-calendar','calendar','예약 일정']].map(([action,ico,label])=>`<div class="ribbon-group"><button class="ribbon-button" data-practice="${action}">${icon(ico)}<span>${label}</span></button><div class="ribbon-caption">입원 / 호텔</div></div>`).join('')+'<div class="ribbon-banner"><strong>입원 / 호텔</strong><span>병실·담당·입퇴원 기록<br>가상 자료로 관리 흐름 확인</span></div>';searchRibbon.after(wardRibbon);
const beforePracticeModule=showModule;showModule=function(title){if(title==='입원/호텔'){mainRibbon.hidden=true;searchRibbon.hidden=true;wardRibbon.hidden=false;document.querySelectorAll('.menubar [data-menu]').forEach(b=>b.classList.toggle('selected',b.dataset.menu===title));return}if(title==='입원')return openWard();if(title==='검색/출력'||title==='메인메뉴')wardRibbon.hidden=true;return beforePracticeModule(title)};
// The original main-menu handler changes the view directly; restore its ribbon in capture phase.
document.addEventListener('click',event=>{const b=event.target.closest('button');if(!b)return;if(b.dataset.menu==='메인메뉴'){wardRibbon.hidden=true;setReportRibbon(false)}if(b.dataset.action==='vaccine'){event.preventDefault();event.stopImmediatePropagation();openVaccineWorkspace()}},true);
const wardQueueButton=$('#reception-pane .queue-tabs button:nth-last-child(2)');wardQueueButton.disabled=false;wardQueueButton.dataset.practice='ward-query';
const beforePracticeRefresh=refreshDetails;refreshDetails=function(){beforePracticeRefresh();if(vaccineWorkspace.open)renderVaccineWorkspace();if(wardDialog.open)renderWard()};
const beforePracticeSidebar=renderSidebar;renderSidebar=function(){beforePracticeSidebar();$('#vaccines').innerHTML=practiceDomain.vaccineSummary(db,selectedPatientId,vaccineCategories).map(({name,record:r})=>`<tr><td>${esc(name)}</td><td>${esc(r?.dose||'')}</td><td>${esc(r?.date||'')}</td><td>${esc(r?.next||'')}</td></tr>`).join('')};
const beforePracticeTimeline=renderClinicalTimeline;renderClinicalTimeline=function(){beforePracticeTimeline();clinicalToolbar.querySelector('[data-action="complete"]').disabled=!visit()||visit().status==='completed'};
document.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b)return;
 if(b.dataset.vaccineCategory!==undefined){vaccineCategory=b.dataset.vaccineCategory;vaccineSelectedId=null;renderVaccineWorkspace()}
 if(b.dataset.vaccineRecord){vaccineSelectedId=b.dataset.vaccineRecord;renderVaccineWorkspace()}
 if(b.dataset.wardRecord){wardSelectedId=b.dataset.wardRecord;renderWard()}
 const action=b.dataset.practice;
 if(action==='vaccine-new')openDetailForm('vaccines',null,{name:vaccineCategory,dose:'1',time:time(new Date().toISOString())});
 if(action==='vaccine-edit'&&vaccineSelectedId)openDetailForm('vaccines',vaccineSelectedId);
 if(action==='vaccine-archive'&&vaccineSelectedId){detailsState.selected.vaccines=vaccineSelectedId;archiveDetail('vaccines')}
 if(action==='ward-query')openWard();if(action==='ward-calendar')openCalendar();
 if(action==='ward-new'||action==='hotel-new')openDetailForm('admissions',null,{kind:action==='hotel-new'?'호텔':'입원'});
 if(action==='ward-edit'&&wardSelectedId)openDetailForm('admissions',wardSelectedId);
 if(action==='ward-reset'){for(const id of ['ward-query','ward-from','ward-to','ward-kind','ward-status'])$('#'+id).value='';renderWard()}
 if(action==='ward-open'){const r=wardResults.find(r=>r.id===wardSelectedId);if(r){wardDialog.close();guard(()=>{selectedPatientId=r.patientId;chooseVisit();render();setView('chart')})}}
});
wardDialog.addEventListener('input',event=>{if(event.target.matches('input'))renderWard()});wardDialog.addEventListener('change',event=>{if(event.target.matches('select'))renderWard()});
renderSidebar();
renderClinicalTimeline();
