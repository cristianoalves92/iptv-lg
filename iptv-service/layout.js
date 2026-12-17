'use strict';
var fs=require('fs'),path='/lineup.json';
exports.read=function(){
  try{return JSON.parse(fs.readFileSync(path,'utf8'));}catch(e){return {};}
};
function prepare(catalog,rows,existing,validateUrl){
  if(!Array.isArray(rows)||!catalog.length||catalog.length!==rows.length)throw Error();
  var byKey=Object.create(null),numbers=Object.create(null),visible=0;
  catalog.forEach(function(c){byKey[c.key]=c;});
  rows.forEach(function(r){
    var c=byKey[r.key];
    if(!c||typeof r.number!=='number'||r.number%1||r.number<1||r.number>99999||numbers[r.number])throw Error();
    numbers[r.number]=true;
    delete byKey[r.key];
    if(typeof r.name!=='string'||!r.name.trim()||r.name.length>120 ||
       typeof r.category!=='string'||!r.category.trim()||r.category.length>48 ||
       typeof r.logo!=='string'||typeof r.hidden!=='boolean'||typeof r.primary!=='string')throw Error();
    if(r.primary&&!c.options.some(function(o){return o.id===r.primary;}))throw Error();
    if(!r.hidden)visible++;
    existing[c.key]={number:r.number,name:r.name.trim(),category:r.category.trim(),hidden:r.hidden,
      logo:r.logo?validateUrl(r.logo):'',primary:r.primary};
  });
  if(!visible)throw Error();
  return existing;
}
exports.prepare=prepare;
exports.save=function(catalog,raw,validateUrl){
  var data=raw==='reset'?{}:prepare(catalog,JSON.parse(raw),exports.read(),validateUrl);
  var text=JSON.stringify(data);
  if(Buffer.byteLength(text)>384000)throw Error();
  fs.writeFileSync(path+'.new',text,{mode:384});
  fs.renameSync(path+'.new',path);
};
