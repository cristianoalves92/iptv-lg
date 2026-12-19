'use strict';
var sax=require('./sax'),url=require('url'),crypto=require('crypto');
function attrs(s){
  var obj=Object.create(null);
  s.replace(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s,]+))/g,function(_,k,a,b,c){obj[k.toLowerCase()]=a||b||c||'';});
  return obj;
}
function make(src,key,name,num,epg,stream,logo){
  if(!/^https?:\/\//i.test(stream))return null;
  var hash=crypto.createHash('sha256').update(src.id+'|'+key).digest('hex').slice(0,20);
  return {channelId:'ip-'+hash,channelName:String(name).slice(0,120),channelNumber:String(num||''),epg:String(epg||''),stream:stream,
    logo:/^https?:\/\//i.test(logo)?logo:'',iptv:true};
}
exports.m3u=function(src,text){
  var list=[],a={},name='',xml=src.xml,seen=Object.create(null);
  text.split(/\r?\n/).forEach(function(line){
    line=line.trim();
    if(!line)return;
    if(/^#EXTM3U/i.test(line)){
      var header=attrs(line);
      xml=xml||header['url-tvg']||header['x-tvg-url'];
    }else if(/^#EXTINF/i.test(line)){
      a=attrs(line);
      name=line.replace(/^(?:[^",]|"[^"]*")*,/,'');
    }else if(line[0]!=='#'){
      var address=url.resolve(src.m3u,line);
      var id=a.channelid||a['tvg-id']||name||address;
      seen[id]=(seen[id]||0)+1;
      var c=make(src,id+'|'+seen[id],name||a['tvg-name']||'IPTV',a['tvg-chno'],a['tvg-id'],address,a['tvg-logo']);
      if(c)list.push(c);
      a={};name='';
    }
  });
  return {channels:list,xml:xml?url.resolve(src.m3u,xml.split(',')[0]):null};
};
exports.xtream=function(src,text){
  var list=JSON.parse(text),base=src.server.replace(/\/+$/,''),user=encodeURIComponent(src.username),pass=encodeURIComponent(src.password);
  return {channels:list.map(function(s){
    return make(src,s.stream_id,s.name,s.num,s.epg_channel_id,base+'/live/'+user+'/'+pass+'/'+encodeURIComponent(s.stream_id)+'.'+(src.format==='ts'?'ts':'m3u8'),s.stream_icon);
  }).filter(Boolean),xml:src.xml||base+'/xmltv.php?username='+user+'&password='+pass};
};
function stamp(s){
  var m=/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?(?:\s*([+-])(\d\d):?(\d\d))?/.exec(s||'');
  if(!m)return NaN;
  return Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0))-(m[7]==='-'?-1:1)*(+(m[8]||0)*60+ +(m[9]||0))*60000;
}
exports.xml=function(channels,now){
  var parser=sax.parser(false,{lowercase:true}),map=Object.create(null),names=Object.create(null),events=Object.create(null);
  var field='',text='',id,p,rating=false;
  function norm(n){return n.toLowerCase().replace(/^\w{2}:\s*/,'').replace(/\s+/g,' ').trim();}
  function bind(key,c){if(key)(map[key]||(map[key]=[])).push(c.channelId);}
  channels.forEach(function(c){
    bind(c.epg,c);
    var n=norm(c.channelName);
    names[n]=names[n]===undefined?c:null;
  });
  parser.onopentag=function(t){
    if(t.name==='channel')id=t.attributes.id;
    if(t.name==='programme'){
      id=t.attributes.channel;rating=false;
      var a=stamp(t.attributes.start),b=stamp(t.attributes.stop);
      p=map[id] && b>now && a<b && a<now+48*3600000?[a,b,'','']:null;
    }
    if(p && t.name==='icon' && !p[4]){
      var src=t.attributes.src||'';
      if(/^https?:\/\//i.test(src) && src.length<=2048)p[4]=src;
    }
    if(t.name==='star-rating')rating=true;
    if(p && (t.name==='date'||(rating && t.name==='value'))){field=t.name;text='';}
    if(t.name==='display-name'||(p&&(t.name==='title'||t.name==='desc'))){field=t.name;text='';}
  };
  parser.ontext=parser.oncdata=function(s){if(field && text.length<500)text+=s.slice(0,500);};
  parser.onclosetag=function(tag){
    if(tag==='star-rating')rating=false;
    if(field===tag){
      if(p && tag==='date' && /^(19|20)\d{2}$/.test(text.trim()))p[5]=text.trim();
      if(p && tag==='value' && rating && /^\d+(?:\.\d+)?(?:\s*\/\s*\d+)?$/.test(text.trim()))p[6]=text.trim().slice(0,16);
      if(tag==='display-name' && !map[id] && names[norm(text)])bind(id,names[norm(text)]);
      if(p && tag==='title' && !p[2])p[2]=text.trim().slice(0,180);
      if(p && tag==='desc' && !p[3])p[3]=text.trim().slice(0,400);
      field='';
    }
    if(tag==='programme' && p){
      if(p[2])map[id].forEach(function(k){(events[k]||(events[k]=[])).push(p);});
      p=null;
    }
  };
  return {write:function(s){parser.write(s);},finish:function(){
    parser.close();
    Object.keys(events).forEach(function(k){events[k].sort(function(a,b){return a[0]-b[0];});});
    return events;
  }};
};
