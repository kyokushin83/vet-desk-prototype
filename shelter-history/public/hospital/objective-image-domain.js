'use strict';
(function(root){
 const attachments=typeof module!=='undefined'&&module.exports?require('./referral-images-domain.js'):root.ChartAttachments;
 function selected(images,index){if(!Array.isArray(images)||images.length>4||!Number.isInteger(index)||index<0||index>=images.length)throw Error('수정할 첨부 이미지를 선택해주세요.');const image=images[index];if(!image||!attachments.safeSource(image.src))throw Error('선택 이미지의 원본을 확인해주세요.');return image}
 function rename(images,index,name){const image=selected(images,index);if(typeof name!=='string'||!name.trim()||name.trim().length>100||/[\x00-\x1f\x7f]/.test(name))throw Error('표시 이름은 제어문자 없이 1~100자로 입력해주세요.');const updated={...image,name:name.trim(),originalName:typeof image.originalName==='string'?image.originalName:String(image.name||'첨부 이미지')};return images.map((r,i)=>i===index?updated:r)}
 function move(images,index,direction){selected(images,index);if(![-1,1].includes(direction)||index+direction<0||index+direction>=images.length)throw Error('이동할 이미지 순서를 확인해주세요.');const rows=images.slice();[rows[index],rows[index+direction]]=[rows[index+direction],rows[index]];return {images:rows,index:index+direction}}
 const api={rename,move};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ChartObjectiveImages=api;
})(typeof globalThis==='undefined'?this:globalThis);
