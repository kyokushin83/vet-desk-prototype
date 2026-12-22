'use strict';
(function(root){
 function route(event,surface={}){const key=String(event.key||'');if(['F2','F4','F6'].includes(key)){if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return 'native';return surface.modalOpen||surface.previewOpen?'block-navigation':'pass'}if((event.ctrlKey||event.metaKey)&&key.toLowerCase()==='s'&&surface.previewOpen)return 'block-preview-save';return 'pass'}
 const api={route};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartKeyboardContext=api;
})(typeof globalThis==='undefined'?this:globalThis);
