'use strict';

// All sample people and animals below are fictional; no production data is used.
const STORAGE_KEY = 'vet-desk-demo-v1';
const labels = { waiting: '진료 대기', examining: '진료 중', completed: '진료 완료' };
const $ = (selector) => document.querySelector(selector);
const localDate = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const uid = () => globalThis.crypto?.randomUUID?.() || `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const time = (iso) => new Date(iso).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
function seed() {
  const makeVisit = (id, patientId, hoursAgo, reason, status) => ({ id, patientId, createdAt: new Date(Date.now() - hoursAgo * 3600000).toISOString(), reason, status });
  return {
    patients: [
      { id: 'demo-001', owner: '가상 보호자 A', name: '구름', species: '개', breed: '비숑 프리제', sex: '중성화 수컷', birth: '2022-04-08' },
      { id: 'demo-002', owner: '가상 보호자 B', name: '별이', species: '고양이', breed: '코리안 숏헤어', sex: '중성화 암컷', birth: '2023-07-15' },
      { id: 'demo-003', owner: '가상 보호자 C', name: '콩이', species: '개', breed: '푸들', sex: '중성화 암컷', birth: '2021-11-03' },
    ],
    visits: [makeVisit('visit-001', 'demo-001', 0, '정기 건강검진', 'waiting'), makeVisit('visit-002', 'demo-002', 0, '귀 상태 확인', 'examining'), makeVisit('visit-003', 'demo-003', 0, '예방접종 상담', 'completed')],
    notes: [{ id: 'note-001', visitId: 'visit-003', patientId: 'demo-003', savedAt: new Date().toISOString(), weight: '4.8', temperature: '38.4', s: '예방접종 일정 확인을 위해 내원한 가상 사례입니다.', o: '시제품 화면 확인을 위한 예시 기록입니다.', a: '테스트 기록', p: '이 기록은 실제 진료 판단에 사용할 수 없습니다.' }],
  };
}
let storageAvailable = true;
function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw);
    if (!parsed || !['patients', 'visits', 'notes'].every((key) => Array.isArray(parsed[key]))) throw new Error('잘못된 저장 형식');
    if (!parsed.patients.every((p) => p && typeof p.id === 'string' && typeof p.name === 'string') || !parsed.visits.every((v) => v && labels[v.status] && parsed.patients.some((p) => p.id === v.patientId) && Number.isFinite(Date.parse(v.createdAt))) || !parsed.notes.every((n) => n && typeof n.patientId === 'string')) throw new Error('잘못된 저장 내용');
    return parsed;
  } catch {
    storageAvailable = false;
    return seed();
  }
}
let db = load();
let selectedPatientId = db.patients[0]?.id || null;
let selectedVisitId = null;
let filter = 'all';
let dirty = false;
let pendingNavigation = null;
let toastTimer;
function notify(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3500);
}
function persist() {
  if (!storageAvailable) {
    $('#storage-status').textContent = '임시 보관 중 · 새로고침 시 사라질 수 있음';
    notify('브라우저 저장소를 사용할 수 없어 현재 화면에만 보관합니다.');
    return false;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    $('#storage-status').textContent = `이 브라우저에 저장됨 · ${time(new Date().toISOString())}`;
    return true;
  } catch {
    $('#storage-status').textContent = '저장 실패 · 현재 화면에서만 보관 중';
    notify('저장 공간 또는 브라우저 권한 문제로 저장하지 못했습니다.');
    return false;
  }
}
function todayVisits() { return db.visits.filter((v) => localDate(new Date(v.createdAt)) === localDate()); }
function selectedPatient() { return db.patients.find((p) => p.id === selectedPatientId); }
function selectedVisit() { return db.visits.find((v) => v.id === selectedVisitId); }
function chooseVisitForPatient() {
  const visits = todayVisits().filter((v) => v.patientId === selectedPatientId);
  selectedVisitId = (visits.find((v) => v.status !== 'completed') || visits.at(-1))?.id || null;
}
function guardNavigation(action) {
  if (!dirty) { action(); return; }
  pendingNavigation = action;
  $('#unsaved-dialog').showModal();
}
function renderPatients() {
  const query = $('#search').value.trim().toLowerCase();
  const patients = db.patients.filter((p) => [p.name, p.owner, p.breed, p.id].join(' ').toLowerCase().includes(query));
  $('#patient-count').textContent = `${db.patients.length}마리`;
  $('#patient-list').innerHTML = patients.length ? patients.map((p) => `<button class="patient-item ${p.id === selectedPatientId ? 'active' : ''}" data-patient="${escapeHTML(p.id)}" aria-pressed="${p.id === selectedPatientId}"><span class="avatar">${p.species === '고양이' ? '묘' : p.species === '개' ? '견' : '동'}</span><span><span class="patient-name">${escapeHTML(p.name)}</span><span class="patient-sub"> · ${escapeHTML(p.species)}</span><span class="patient-owner">${escapeHTML(p.owner)} · ${escapeHTML(p.breed)}</span></span></button>`).join('') : '<p class="empty">검색 결과가 없습니다.</p>';
  const p = selectedPatient();
  $('#patient-detail').innerHTML = p ? `<h2 class="detail-title">${escapeHTML(p.name)}</h2><p class="detail-subtitle">${escapeHTML(p.breed)} · ${escapeHTML(p.sex)}</p><dl class="detail-grid"><dt>보호자</dt><dd>${escapeHTML(p.owner)}</dd><dt>동물 종류</dt><dd>${escapeHTML(p.species)}</dd><dt>생년월일</dt><dd>${escapeHTML(p.birth || '미등록')}</dd><dt>등록번호</dt><dd>${escapeHTML(p.id.slice(0, 12))}</dd></dl>` : '<p class="empty">환자를 등록하세요.</p>';
}
function renderQueue() {
  const visits = todayVisits();
  $('#stats').innerHTML = ['waiting', 'examining', 'completed'].map((status) => `<div class="stat ${status}"><span>${labels[status]}</span><strong>${visits.filter((v) => v.status === status).length}</strong></div>`).join('');
  document.querySelectorAll('[data-filter]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
  const visible = visits.filter((v) => filter === 'all' || v.status === filter);
  $('#queue').innerHTML = visible.length ? visible.map((v) => {
    const p = db.patients.find((patient) => patient.id === v.patientId);
    return `<tr class="${v.id === selectedVisitId ? 'selected-visit' : ''}"><td>${time(v.createdAt)}</td><td><button class="queue-select" data-visit="${escapeHTML(v.id)}">${escapeHTML(p.name)}</button><small>${escapeHTML(p.owner)}</small></td><td>${escapeHTML(v.reason)}</td><td><span class="badge ${v.status}">${labels[v.status]}</span></td></tr>`;
  }).join('') : '<tr><td colspan="4" class="empty">해당 상태의 접수가 없습니다.</td></tr>';
}
function renderChartPatient() {
  const p = selectedPatient();
  const visit = selectedVisit();
  $('#chart-patient').innerHTML = p ? `<strong>${escapeHTML(p.name)}</strong><span>${escapeHTML(p.species)} · ${escapeHTML(p.breed)}</span><p>${escapeHTML(p.owner)}${visit ? ` / ${escapeHTML(visit.reason)} / ${labels[visit.status]}` : ' / 오늘 접수 내역 없음'}</p>` : '환자를 선택하세요.';
}
function renderChart() {
  const visit = selectedVisit();
  const note = db.notes.find((n) => n.visitId === selectedVisitId);
  renderChartPatient();
  const history = db.notes.filter((n) => n.patientId === selectedPatientId && n.visitId !== selectedVisitId).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  $('#history').innerHTML = history.length ? history.map((n) => `<div class="history-card"><div class="history-date">${escapeHTML(localDate(new Date(n.savedAt)))} ${time(n.savedAt)}</div><div class="history-content">${escapeHTML(['s', 'o', 'a', 'p'].filter((key) => n[key]).map((key) => `${key.toUpperCase()} · ${n[key]}`).join('\n'))}</div></div>`).join('') : '<p class="history-empty">이전 진료기록이 없습니다.</p>';
  const form = $('#chart-form');
  ['weight', 'temperature', 's', 'o', 'a', 'p'].forEach((key) => { form.elements[key].value = note?.[key] || ''; form.elements[key].disabled = !visit || visit.status === 'completed'; });
  $('#chart-state').textContent = note ? `저장 ${time(note.savedAt)}` : '새 기록';
  $('#start-exam').disabled = !visit || visit.status !== 'waiting';
  $('#complete-exam').disabled = !visit || visit.status !== 'examining';
  form.querySelector('[type=submit]').disabled = !visit || visit.status === 'completed';
  $('#editor-hint').textContent = !visit ? '왼쪽에서 환자를 선택하고 상단의 진료 접수를 눌러주세요.' : visit.status === 'completed' ? '완료된 진료기록입니다. 이 시제품에서는 조회만 가능합니다.' : '기록 저장 후 진료 완료를 누르세요. 약물 처방·수납 기능은 다음 단계입니다.';
  dirty = false;
}
function render() { renderPatients(); renderQueue(); renderChart(); }
function saveNote(announce = true) {
  const visit = selectedVisit();
  if (!visit || visit.status === 'completed') return false;
  if (!$('#chart-form').reportValidity()) return false;
  const fields = Object.fromEntries(new FormData($('#chart-form')));
  if (!['s', 'o', 'a', 'p', 'weight', 'temperature'].some((key) => fields[key]?.trim())) { notify('진료기록 또는 바이탈을 입력해주세요.'); return false; }
  const old = db.notes.find((n) => n.visitId === visit.id);
  const note = { ...fields, id: old?.id || uid(), visitId: visit.id, patientId: visit.patientId, savedAt: new Date().toISOString() };
  if (old) db.notes[db.notes.indexOf(old)] = note; else db.notes.push(note);
  const saved = persist();
  // Keep the dirty marker if durable browser storage failed.
  dirty = !saved;
  $('#chart-state').textContent = saved ? `저장 ${time(note.savedAt)}` : '저장 실패 · 임시 보관';
  if (saved && announce) notify('진료기록을 저장했습니다.');
  return saved;
}
$('#today').textContent = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
$('#search').addEventListener('input', renderPatients);
$('#patient-list').addEventListener('click', (event) => {
  const button = event.target.closest('[data-patient]');
  if (!button || button.dataset.patient === selectedPatientId) return;
  guardNavigation(() => { selectedPatientId = button.dataset.patient; chooseVisitForPatient(); render(); });
});
$('#queue').addEventListener('click', (event) => {
  const button = event.target.closest('[data-visit]');
  if (!button || button.dataset.visit === selectedVisitId) return;
  guardNavigation(() => { selectedVisitId = button.dataset.visit; selectedPatientId = selectedVisit().patientId; render(); });
});
document.querySelectorAll('[data-filter]').forEach((button) => button.addEventListener('click', () => { filter = button.dataset.filter; renderQueue(); }));
document.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', () => $(`#${button.dataset.close}`).close()));
$('#new-patient').addEventListener('click', () => { $('#patient-form').reset(); $('#patient-form').elements.birth.max = localDate(); $('#patient-dialog').showModal(); });
$('#patient-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(event.target));
  ['owner', 'name', 'breed'].forEach((key) => { fields[key] = fields[key].trim(); });
  if (!fields.owner || !fields.name || !fields.breed) { notify('이름과 품종을 공백 없이 입력해주세요.'); return; }
  const patient = { ...fields, id: uid() };
  $('#patient-dialog').close();
  guardNavigation(() => { db.patients.push(patient); selectedPatientId = patient.id; selectedVisitId = null; $('#search').value = ''; const saved = persist(); render(); if (saved) notify('보호자와 동물을 등록했습니다.'); });
});
$('#check-in').addEventListener('click', () => {
  const p = selectedPatient();
  if (!p) { notify('먼저 환자를 등록해주세요.'); return; }
  const active = todayVisits().find((v) => v.patientId === p.id && v.status !== 'completed');
  if (active) { guardNavigation(() => { selectedVisitId = active.id; render(); notify('이미 접수된 환자입니다. 기존 접수를 선택했습니다.'); }); return; }
  $('#visit-form').reset();
  $('#visit-patient').textContent = `${p.name} · ${p.owner}`;
  $('#visit-dialog').showModal();
});
$('#visit-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const reason = new FormData(event.target).get('reason').trim();
  if (!reason) { notify('내원 사유를 입력해주세요.'); return; }
  $('#visit-dialog').close();
  guardNavigation(() => { const visit = { id: uid(), patientId: selectedPatientId, createdAt: new Date().toISOString(), reason, status: 'waiting' }; db.visits.push(visit); selectedVisitId = visit.id; filter = 'all'; const saved = persist(); render(); if (saved) notify('진료 접수가 완료되었습니다.'); });
});
$('#open-chart').addEventListener('click', () => { if (!selectedVisit()) { notify('진료 접수를 먼저 진행해주세요.'); return; } $('#chart-form').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('#chart-form').elements.s.focus(); });
$('#chart-form').addEventListener('input', () => { dirty = true; $('#chart-state').textContent = '저장하지 않은 변경'; });
$('#chart-form').addEventListener('submit', (event) => { event.preventDefault(); saveNote(); });
$('#start-exam').addEventListener('click', () => {
  const visit = selectedVisit();
  if (!visit || visit.status !== 'waiting') return;
  visit.status = 'examining';
  const saved = persist();
  renderQueue();
  renderChartPatient();
  $('#start-exam').disabled = true;
  $('#complete-exam').disabled = false;
  if (saved) notify('진료를 시작했습니다.');
});
$('#complete-exam').addEventListener('click', () => {
  const visit = selectedVisit();
  if (!visit || visit.status !== 'examining') return;
  if (dirty && !saveNote(false)) return;
  if (!db.notes.some((n) => n.visitId === visit.id)) { notify('완료하기 전에 진료기록을 저장해주세요.'); return; }
  visit.status = 'completed';
  const saved = persist();
  if (!saved) { visit.status = 'examining'; return; }
  render(); notify('진료를 완료했습니다.');
});
function finishNavigation() { const action = pendingNavigation; pendingNavigation = null; $('#unsaved-dialog').close(); action?.(); }
$('#stay-editor').addEventListener('click', () => { pendingNavigation = null; $('#unsaved-dialog').close(); });
$('#discard-editor').addEventListener('click', () => { dirty = false; finishNavigation(); });
$('#save-editor').addEventListener('click', () => { if (saveNote(false)) finishNavigation(); });
$('#unsaved-dialog').addEventListener('cancel', () => { pendingNavigation = null; });
window.addEventListener('beforeunload', (event) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
chooseVisitForPatient();
render();
if (!storageAvailable) { $('#storage-status').textContent = '브라우저 저장소를 읽지 못함 · 임시 데이터 표시 중'; notify('저장소를 읽지 못했습니다. 기존 저장 내용을 덮어쓰지 않고 임시 데이터를 표시합니다.'); }
