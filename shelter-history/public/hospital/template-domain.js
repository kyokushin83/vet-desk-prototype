'use strict';
(function(root){
 function render(content,context={}){const tokens={'동물명':context.patientName,'보호자명':context.ownerName,'품종':context.breed,'진료일':context.date};return String(content||'').replace(/\{\{(동물명|보호자명|품종|진료일)\}\}/g,(token,key)=>tokens[key]===undefined||tokens[key]===null?token:String(tokens[key]))}
 const api={render};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartTemplates=api;
})(typeof globalThis==='undefined'?this:globalThis);
