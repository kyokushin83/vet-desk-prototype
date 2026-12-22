const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),history=require('../patient-history-domain.js');
function setup(){
 const elements=new Map(),handlers={};
 const element=id=>{if(!elements.has(id))elements.set(id,{value:'',innerHTML:'',textContent:'',disabled:false,dataset:{},addEventListener(type,fn){this[type]=fn},before(){}});return elements.get(id)};
 const context={db:{patients:[{id:'p',name:'가상 <동물>',owner:'가상 고객'},{id:'q',name:'다른 동물'}],referrals:[{id:'ref',patientId:'p',date:'2026-12-22',direction:'의뢰보냄',clinic:'가상 기관 <QA>',status:'결과확인',response:'가상 결과 <응답>',dueDate:'2026-12-27'},{id:'private',patientId:'q',date:'2026-12-22',clinic:'다른 동물 기관'}]},ChartPatientHistory:history,$:element,esc:value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),detailDialog(){return {querySelector:element,showModal(){},close(){}}},document:{activeElement:{},createElement(){return element('button')},addEventListener(type,fn){handlers[type]=fn}},guard:fn=>fn(),notify(){},render(){},setView(){},showReportPreview(){context.prints++},prints:0,reportReturnFocus:null};
 vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../patient-history.js'),'utf8'),context);
 vm.runInContext("patientHistoryId='p';",context);element('#patient-history-order').value='desc';
 const click=dataset=>handlers.click({target:{closest:()=>({dataset})}});
 return {context,element,click,run:code=>vm.runInContext(code,context)};
}
test('actual unified history renders referral details and prints escaped saved text without action controls',()=>{
 const {context,element,click,run}=setup();run('renderPatientHistory()');assert.match(element('#patient-history-type').innerHTML,/진료 의뢰 \(1\)/);assert.doesNotMatch(element('#patient-history-records').innerHTML,/다른 동물 기관/);
 const id=run('patientHistoryData.rows[0].id');click({patientHistoryRow:id});const detail=element('#patient-history-detail').innerHTML;assert.match(detail,/가상 결과 &lt;응답&gt;/);assert.match(detail,/2026-12-27/);assert.match(detail,/의뢰일 · 상태는 현재 저장값/);
 click({patientHistory:'print-one'});const paper=element('#report-paper').innerHTML;assert.match(paper,/가상 &lt;동물&gt;/);assert.match(paper,/가상 결과 &lt;응답&gt;/);assert.doesNotMatch(paper,/<button|<응답>|data-patient-history/);assert.equal(context.prints,1);
});
test('changing unified history filters clears hidden details and blocks stale prints and visit actions',()=>{
 const {context,element,click,run}=setup();run('renderPatientHistory()');click({patientHistoryRow:run('patientHistoryData.rows[0].id')});element('#patient-history-from').value='2026-12-27';element('#patient-history-to').value='2026-12-27';run('renderPatientHistory()');assert.equal(run('patientHistorySelected'),null);assert.equal(element('[data-patient-history="print-one"]').disabled,true);assert.equal(element('[data-patient-history="print-list"]').disabled,true);assert.equal(element('[data-patient-history="visit"]').disabled,true);assert.doesNotMatch(element('#patient-history-detail').innerHTML,/가상 결과/);click({patientHistory:'print-one'});click({patientHistory:'print-list'});assert.equal(context.prints,0);
 element('#patient-history-from').value='2026-12-28';run('renderPatientHistory()');assert.ok(element('#patient-history-error').textContent);assert.equal(run('patientHistoryData'),null);click({patientHistory:'reset'});assert.equal(run('patientHistoryData.matched'),1);assert.equal(run('patientHistorySelected'),null);
});
