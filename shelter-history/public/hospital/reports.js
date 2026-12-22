'use strict';
// Read-only views of fictional local records. No reference hospital data or proprietary catalogues.
const reportDomain=ChartReports;
const mainRibbon=$('.ribbon');
const searchRibbon=document.createElement('div');searchRibbon.className='ribbon search-ribbon';searchRibbon.hidden=true;
searchRibbon.innerHTML=[['quick','search','빠른검색'],['customers','user','고객전체조회'],['history','list','차트내역검색'],['chart','document','차트인쇄'],['vaccine','vaccine','백신접종내역']].map(([action,ico,title])=>`<div class="ribbon-group"><button class="ribbon-button" data-report="${action}">${icon(ico)}<span>${title}</span></button><div class="ribbon-caption">조회 / 출력</div></div>`).join('')+'<div class="ribbon-group"><button class="ribbon-button" disabled title="검사 항목별 전용 서식은 준비 중입니다.">'+icon('lab')+'<span>병성검사인쇄</span></button><div class="ribbon-caption">준비 중</div></div><div class="ribbon-banner"><strong>검색 / 출력</strong><span>고객·동물 조회와<br>저장한 진료기록 미리보기</span></div>';
mainRibbon.after(searchRibbon);
function setReportRibbon(active){mainRibbon.hidden=active;searchRibbon.hidden=!active;document.querySelectorAll('.menubar [data-menu]').forEach(b=>b.classList.toggle('selected',b.dataset.menu===(active?'검색/출력':'메인메뉴')))}
const beforeReportsModule=showModule;showModule=function(title){if(title==='검색/출력'||title==='메인메뉴'){setReportRibbon(title==='검색/출력');return}return beforeReportsModule(title)};
clinicalToolbar.insertAdjacentHTML('beforeend','<button data-report="chart">차트 인쇄</button>');

const customerColumns=[['ownerCode','고객번호'],['owner','고객이름'],['patientCode','등록번호'],['name','동물이름'],['phone','대표전화'],['address','주소'],['ownerDate','고객 등록일'],['lastVisit','최근 방문일'],['species','종'],['breed','품종'],['sex','성별'],['birth','생년월일'],['status','상태'],['microchip','동물등록번호'],['color','털색 / 외형'],['neuterDate','중성화일']];
let customerTab='lookup',customerSelection=null,customerResults=[];
const customerDialog=detailDialog('report-customers-dialog','고객 전체조회',`<div class="detail-window-body"><div class="report-actions"><button data-customer="refresh">새로고침</button><button data-customer="csv">조회 목록 CSV</button><span>가상 고객 · 브라우저 저장 자료</span></div><div class="detail-tabs" role="tablist" aria-label="고객 조회 방식"><button data-customer-tab="lookup" role="tab">고객 조회</button><button data-customer-tab="registered" role="tab">고객 등록 리스트</button><button data-customer-tab="period" role="tab">기간별 리스트</button></div><div class="detail-list-filters"><label>고객·동물 검색<input id="customer-query" type="search" placeholder="이름·번호·연락처·품종" maxlength="100"></label><div id="customer-period" class="customer-period" hidden><label>기간 기준<select id="customer-date-kind"><option value="ownerDate">고객 등록일</option><option value="lastVisit">최근 방문일</option></select></label><label>시작일<input id="customer-from" type="date"></label><label>종료일<input id="customer-to" type="date"></label></div><button data-customer="reset">조건 초기화</button></div><p id="customer-error" class="detail-error" role="alert"></p><div id="customer-layout" class="customer-lookup-layout"><div id="customer-grid" class="detail-table-scroll"></div><aside id="customer-preview" class="customer-preview"></aside></div><p id="customer-count" class="detail-patient" role="status"></p></div><div class="dialog-actions"><button data-customer="select" class="native-primary">선택 고객 열기</button><button data-close="report-customers-dialog">닫기</button></div>`,'customer-lookup-window');
function rowKey(r){return r.ownerId+'|'+r.patientId}
function renderCustomers(){
 const period=customerTab==='period';$('#customer-period').hidden=!period;
 customerDialog.querySelectorAll('[data-customer-tab]').forEach(b=>{const active=b.dataset.customerTab===customerTab;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active))});
 try{customerResults=reportDomain.customers(db,{query:$('#customer-query').value,...(period?{dateKind:$('#customer-date-kind').value,from:$('#customer-from').value,to:$('#customer-to').value}:{})});$('#customer-error').textContent=''}catch(error){customerResults=[];$('#customer-error').textContent=error.message}
 const lookup=customerTab==='lookup',owners=[...new Map(customerResults.map(r=>[r.ownerId,r])).values()],rows=lookup?owners:customerResults;
 if(!rows.some(r=>rowKey(r)===customerSelection))customerSelection=rows[0]?rowKey(rows[0]):null;
 const columns=lookup?customerColumns.filter(([key])=>['ownerCode','owner','phone','ownerDate'].includes(key)):customerColumns;
 $('#customer-grid').innerHTML=`<table class="native-table"><thead><tr>${columns.map(([,label])=>`<th>${label}</th>`).join('')}<th>열기</th></tr></thead><tbody>${rows.length?rows.map(r=>`<tr class="${rowKey(r)===customerSelection?'selected-visit':''}">${columns.map(([key])=>`<td>${esc(r[key]||'—')}</td>`).join('')}<td><button data-customer-row="${esc(rowKey(r))}" aria-label="${esc(r.owner)} ${esc(r.name)} 선택">선택</button><button data-customer-open="${esc(rowKey(r))}">열기</button></td></tr>`).join(''):`<tr><td colspan="${columns.length+1}" class="detail-empty">검색 조건에 맞는 고객이 없습니다.</td></tr>`}</tbody></table>`;
 $('#customer-layout').classList.toggle('list-mode',!lookup);$('#customer-preview').hidden=!lookup;
 renderCustomerPreview();
 $('#customer-count').textContent=`고객 ${owners.length}명 · 동물 ${customerResults.filter(r=>r.patientId).length}마리 · 목록 ${rows.length}행`;
 customerDialog.querySelector('[data-customer="select"]').disabled=!customerSelection;customerDialog.querySelector('[data-customer="csv"]').disabled=!rows.length;
}
function renderCustomerPreview(){
 const row=customerResults.find(r=>rowKey(r)===customerSelection),o=db.owners.find(o=>o.id===row?.ownerId);
 if(!o){$('#customer-preview').textContent='조회할 고객을 선택해주세요.';return}
 const pets=db.patients.filter(p=>p.ownerId===o.id);
 $('#customer-preview').innerHTML=`<div class="mini-heading">고객 정보</div><table class="info-table"><tbody>${[['고객 이름',o.name],['대표 연락처',o.phone],['이메일',o.email],['주소',o.address],['내원 경로',o.source]].map(([label,value])=>`<tr><th>${label}</th><td>${esc(value||'미등록')}</td></tr>`).join('')}</tbody></table><div class="mini-heading">등록 동물 (${pets.length})</div><table class="native-table"><thead><tr><th>동물 이름</th><th>종 / 품종</th><th>상태</th><th>열기</th></tr></thead><tbody>${pets.length?pets.map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.species)} / ${esc(p.breed)}</td><td>${esc(p.status||'정상')}</td><td><button data-customer-open="${esc(o.id+'|'+p.id)}">열기</button></td></tr>`).join(''):'<tr><td colspan="4">등록 동물이 없습니다.</td></tr>'}</tbody></table><div class="mini-heading">메모</div><p class="report-text">${esc(o.memo||'기록 없음')}</p>`;
}
function openCustomerSelection(key){const [ownerId,patientId]=(key||'').split('|');if(!db.owners.some(o=>o.id===ownerId))return;customerDialog.close();guard(()=>{activeOwnerId=ownerId;selectedPatientId=db.patients.find(p=>p.id===patientId&&p.ownerId===ownerId)?.id||null;selectedVisitId=null;chooseVisit();$('#search').value='';render();setView('reception')})}
function exportCustomers(){
 if($('#customer-error').textContent||!customerResults.length)return;
 const csv=reportDomain.csv(customerColumns.map(([,label])=>label),customerResults.map(r=>customerColumns.map(([key])=>r[key]))),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='vet-desk-demo-customers-'+localDate()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('조회한 가상 고객·동물 목록을 CSV로 저장했습니다.');
}
customerDialog.addEventListener('input',event=>{if(event.target.matches('input'))renderCustomers()});customerDialog.addEventListener('change',event=>{if(event.target.matches('select'))renderCustomers()});

const reportSections=[['problems','Problem List'],['s','Subject'],['o','Object'],['a','Assessment'],['p','Plan'],['vaccines','Vaccine'],['labResults','Lab Exam'],['vitals','Vital'],['orders','Order'],['careLogs','입원 돌봄·관찰'],['wardVisits','입원 면회']];
let reportMode='chart',reportReturnFocus=null,reportSuspendedDialogs=[];
const printDialog=detailDialog('report-print-dialog','Print - SOAP',`<form id="report-options"><p id="report-patient" class="detail-patient"></p><div class="report-period"><label><input type="radio" name="period" value="all" checked>기간 전체</label><label><input type="radio" name="period" value="range">기간 검색</label></div><div class="detail-list-filters"><label>시작일<input name="from" type="date" disabled></label><label>종료일<input name="to" type="date" disabled></label></div><label class="report-check"><input name="latest" type="checkbox" checked>최신순 출력</label><label class="report-check"><input name="hideOwner" type="checkbox">보호자 연락처·주소 제외</label><fieldset class="report-section-options"><legend>포함할 기록</legend>${reportSections.map(([key,label])=>`<label><input type="checkbox" name="section" value="${key}" checked>${label}</label>`).join('')}</fieldset><p class="detail-caption">저장된 가상 기록만 출력합니다. 원제품의 전용 서식·PACS 영상은 포함하지 않습니다. 미리보기에서 인쇄 또는 PDF 저장을 선택할 수 있습니다.</p><p id="report-error" class="detail-error" role="alert"></p><div class="dialog-actions"><button type="button" data-close="report-print-dialog">닫기</button><button type="submit" class="native-primary">인쇄 미리보기</button></div></form>`,'report-options-window');
const reportRoot=document.createElement('section');reportRoot.id='report-preview-root';reportRoot.hidden=true;reportRoot.setAttribute('aria-label','진료기록 인쇄 미리보기');reportRoot.innerHTML='<header class="report-preview-toolbar"><strong>인쇄 미리보기 · 가상 기록</strong><span id="report-preview-summary" role="status"></span><button data-report="print">인쇄 / PDF 저장</button><button data-report="options">출력 설정</button><button data-report="close">닫기</button></header><article id="report-paper" class="report-paper"></article>';document.body.append(reportRoot);
function openPrintOptions(mode='chart'){
 if(!patient()){notify('출력할 동물을 먼저 선택해주세요.');return}
 reportMode=mode;reportReturnFocus=document.activeElement;
 $('#report-print-dialog h2').textContent=mode==='vaccine'?'백신 접종내역 출력':'Print - SOAP';$('#report-patient').textContent=patient().owner+' / '+patient().name;
 for(const input of $('#report-options').querySelectorAll('[name="section"]'))input.checked=mode==='vaccine'?input.value==='vaccines':true;
 $('#report-error').textContent='';printDialog.showModal();
}
function reportTable(title,rows,columns){return `<section class="report-section"><h2>${esc(title)} (${rows.length})</h2>${rows.length?`<table><thead><tr>${columns.map(([,label])=>`<th>${esc(label)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${columns.map(([key])=>`<td>${esc(r[key]??'')}</td>`).join('')}</tr>`).join('')}</tbody></table>`:'<p class="report-no-data">해당 기간에 저장된 기록 없음</p>'}</section>`}
function buildReport(){
 const form=$('#report-options'),range=form.elements.period.value==='range',from=range?form.elements.from.value:'',to=range?form.elements.to.value:'';
 const sections=new Set(new FormData(form).getAll('section'));
 if(!sections.size)throw Error('출력할 기록을 하나 이상 선택해주세요.');
 if(range&&(!from||!to))throw Error('시작일과 종료일을 선택해주세요.');
 const report=reportDomain.report(db,selectedPatientId,{from,to,latestFirst:form.elements.latest.checked}),p=report.patient,o=report.owner;
 const meta=[['보호자',o?.name||p.owner],['동물명',p.name],['동물번호',numberFor(p)],['종 / 품종',[p.species,p.breed].join(' / ')],['성별',p.sex],['생년월일',p.birth],['출력 기간',range?from+' ~ '+to:'전체 기간']];
 for(const [label,value]of [['동물등록번호',p.microchip],['털색 / 외형',p.color],['중성화일 · 직접 기록',p.neuterDate]])if(typeof value==='string'&&value)meta.push([label,value]);
 if(!form.elements.hideOwner.checked)meta.push(['연락처',o?.phone||'미등록'],['주소',o?.address||'미등록']);
 let html=`<header class="report-heading"><p>VET DESK · DEMO</p><h1>${reportMode==='vaccine'?'백신 접종내역':'진료기록'}</h1><small>출력일 ${esc(localDate())} · 가상 자료 / 실제 진료용 아님</small></header><dl class="report-meta">${meta.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value||'미등록')}</dd></div>`).join('')}</dl>`;
 const soapFields=['s','o','a','p'].filter(key=>sections.has(key));
 if(soapFields.length){html+='<section class="report-section"><h2>SOAP 진료기록 ('+report.visits.length+')</h2>';
 html+=report.visits.length?report.visits.map(v=>{const meta=v.documents.find(d=>d.field==='s')?.meta;return `<section class="report-visit"><h3>${esc(v.date)} ${esc(time(v.createdAt))} · ${esc(v.reason)} · ${esc(statusLabels[v.status])}</h3>${meta?`<p>${esc([meta.visitKind,meta.provider,meta.department,meta.cc?'CC: '+meta.cc:''].filter(Boolean).join(' / '))}</p>`:''}${v.note?.weight||v.note?.temperature?`<p>진료기록 측정값: ${esc([v.note.weight?'체중 '+v.note.weight+' kg':'',v.note.temperature?'체온 '+v.note.temperature+' ℃':''].filter(Boolean).join(' / '))}</p>`:''}${soapFields.map(key=>{const d=v.documents.find(d=>d.field===key);return `<div class="report-soap"><h4>${esc(soapNames[key])}</h4><p class="report-text">${esc(d?.text||v.note?.[key]||'저장된 소견 없음')}</p>${key==='a'&&v.diagnoses.length?`<ul>${v.diagnoses.map(d=>`<li>${esc(d.kind)} · ${esc(d.content)} (${esc(d.status)})${d.memo?`<p class="report-text">${esc(d.memo)}</p>`:''}</li>`).join('')}</ul>`:''}</div>`}).join('')}</section>`}).join(''):'<p class="report-no-data">해당 기간의 접수·진료기록 없음</p>';html+='</section>'}
 const tables={problems:[['date','날짜'],['content','문제'],['status','경과'],['memo','상세 메모']],vaccines:[['date','접종일'],['name','항목'],['dose','회차'],['next','예정일'],['provider','담당'],['batch','제조번호'],['memo','메모']],labResults:[['date','검사일'],['analyte','항목'],['value','결과'],['unit','단위'],['low','하한'],['high','상한']],vitals:[['date','측정일'],['time','시간'],['weight','kg'],['temperature','℃'],['pulse','맥박'],['respiration','호흡수'],['systolic','수축기'],['diastolic','이완기'],['bcs','BCS'],['bsa','BSA · 수동 입력']],orders:[['date','날짜'],['category','구분'],['content','계획'],['quantity','수량'],['status','현재 저장 상태'],['memo','상세 계획']]};
 tables.careLogs=[['date','일자'],['time','시간'],['admissionLabel','입원 건'],['category','분류'],['status','상태'],['content','관찰·돌봄'],['provider','담당'],['memo','상세']];
 tables.wardVisits=[['date','면회일'],['time','시작'],['endTime','종료'],['admissionLabel','입원 건'],['visitor','가상 면회자'],['status','상태'],['content','내용'],['provider','담당'],['memo','메모']];
 tables.vaccines.splice(2,0,['product','제품명']);
 tables.labResults.splice(1,0,['panel','분류']);tables.labResults.push(['interpretation','직접 판독']);
 for(const [key,label]of reportSections)if(tables[key]&&sections.has(key)){html+=reportTable(label,report[key],tables[key]);if(key==='labResults')html+=report.labResults.filter(r=>r.sample||r.provider||r.memo).map(r=>`<section class="report-soap"><h4>${esc(r.date)} ${esc(r.time||'')} · ${esc(r.analyte)}</h4><p>${esc([r.sample?'검체/부위: '+r.sample:'',r.provider?'담당/기관: '+r.provider:''].filter(Boolean).join(' / '))}</p><p class="report-text">${esc(r.memo||'')}</p></section>`).join('')}
 const linkWarnings=reportSections.filter(([key])=>sections.has(key)&&report.linkExclusions?.[key]).map(([key,label])=>`${label} ${report.linkExclusions[key]}건`);if(linkWarnings.length)html+=`<p class="report-text">진료·입원 연결을 확인할 수 없어 제외한 기록: ${esc(linkWarnings.join(' / '))}. 원본의 연결 정보를 확인해주세요.</p>`;
 html+='<footer class="report-footer">브라우저에 저장된 가상 기록의 사본입니다. 장비·처방·수납 자료는 연결되어 있지 않습니다.</footer>';
 $('#report-paper').innerHTML=html;$('#report-preview-summary').textContent=p.name+' · '+(range?from+' ~ '+to:'전체 기간');
}
$('#report-options').addEventListener('change',()=>{const range=$('#report-options').elements.period.value==='range';for(const name of ['from','to'])$('#report-options').elements[name].disabled=!range});
function showReportPreview(summary,allowOptions=true){reportSuspendedDialogs=[...document.querySelectorAll('dialog[open]')].filter(d=>d!==printDialog);for(const dialog of reportSuspendedDialogs)dialog.close();if(printDialog.open)printDialog.close();$('#report-preview-summary').textContent=summary;reportRoot.querySelector('[data-report="options"]').disabled=!allowOptions;reportRoot.hidden=false;document.body.classList.add('report-preview-open');$('.desktop-app').inert=true;reportRoot.querySelector('[data-report="print"]').focus()}
$('#report-options').addEventListener('submit',event=>{event.preventDefault();try{buildReport();$('#report-error').textContent='';showReportPreview($('#report-preview-summary').textContent)}catch(error){$('#report-error').textContent=error.message}});
function closeReportPreview(){reportRoot.hidden=true;document.body.classList.remove('report-preview-open');$('.desktop-app').inert=false;for(const dialog of reportSuspendedDialogs)if(dialog.isConnected&&!dialog.open)dialog.showModal();reportSuspendedDialogs=[];if(reportReturnFocus?.isConnected)reportReturnFocus.focus()}
document.addEventListener('keydown',event=>{if(!reportRoot.hidden&&event.key==='Escape'){event.preventDefault();closeReportPreview()}});
window.addEventListener('keydown',event=>{if(reportRoot.hidden)return;if(['F2','F4','F6'].includes(event.key)&&(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)){event.stopImmediatePropagation();return}const save=(event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s';if(save||['F2','F4','F6'].includes(event.key)){event.preventDefault();event.stopImmediatePropagation();$('#report-preview-summary').textContent='차트 작업은 미리보기를 닫고 계속하세요. PDF는 인쇄 버튼을 이용하세요.'}},true);
document.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b)return;
 if(b.dataset.customerTab){customerTab=b.dataset.customerTab;renderCustomers()}
 if(b.dataset.customerRow){customerSelection=b.dataset.customerRow;renderCustomers()}
 if(b.dataset.customerOpen)openCustomerSelection(b.dataset.customerOpen);
 const customerAction=b.dataset.customer;if(customerAction==='select')openCustomerSelection(customerSelection);if(customerAction==='csv')exportCustomers();if(customerAction==='refresh')renderCustomers();if(customerAction==='reset'){$('#customer-query').value='';$('#customer-from').value='';$('#customer-to').value='';$('#customer-date-kind').value='ownerDate';renderCustomers()}
 const action=b.dataset.report;
 if(action==='quick'){$('#search').focus();$('#patient-list').hidden=false;renderLookup()}
 if(action==='customers'){renderCustomers();customerDialog.showModal()}
 if(action==='history'){renderVisitHistory();historyDialog.showModal()}
 if(action==='chart'||action==='vaccine')openPrintOptions(action);
 if(action==='close')closeReportPreview();
 if(action==='options'){closeReportPreview();printDialog.showModal()}
 if(action==='print')window.print();
});
