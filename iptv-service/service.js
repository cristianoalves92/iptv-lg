'use strict';
var Service=require('webos-service'),service=new Service('io.github.cristianoalves92.sintoniza.iptv',null,{idleTimer:45});
var parse=require('./parse'),url=require('url'),fs=require('fs'),zlib=require('zlib');
var partial=false;
var sources=[],cache={},loading=false,stamp=0,local=false;
function readConfig(){
  try{
    sources=JSON.parse(fs.readFileSync('/sources.local.json','utf8'));
    local=true;
  }catch(e){sources=require('./sources.json');local=false;}
}
function fetch(address,parser,callback,tries){
  var finished=false;
  function end(e,v){if(finished)return;finished=true;clearTimeout(timer);callback(e,v);}
  var timer=setTimeout(function(){end(true);if(req)req.abort();},45000);
  var req;
  try {
    var u=url.parse(address);
    if(!/^https?:$/.test(u.protocol))return end(true);
    req=require(u.protocol.slice(0,-1)).get(address,function(res){
      if(res.statusCode>=300 && res.statusCode<400 && res.headers.location && (tries||0)<4){
        res.resume();clearTimeout(timer);finished=true;
        return fetch(url.resolve(address,res.headers.location),parser,callback,(tries||0)+1);
      }
      if(res.statusCode!==200){res.resume();return end(true);}
      var stream=res,size=0,text='';
      res.on('error',function(){end(true);});
      if(res.headers['content-encoding']==='gzip'||/\.gz$/i.test(u.pathname))stream=res.pipe(zlib.createGunzip());
      stream.setEncoding('utf8');
      stream.on('error',function(){end(true);});
      stream.on('data',function(chunk){
        if(finished)return;
        size+=chunk.length;
        try{
          if(size>(parser?96000000:12000000))throw Error();
          if(parser){stream.pause();parser.write(chunk);setTimeout(function(){stream.resume();},1);}else text+=chunk;
        }catch(e){end(true);req.abort();}
      });
      stream.on('end',function(){if(!finished){try{end(false,parser?parser.finish():text);}catch(e){end(true);}}});
    });
    req.on('error',function(){end(true);});
  }catch(e){end(true);}
}
var cacheFile='/sintoniza-guide.json', restored=false;
function restore(){
  readConfig();
  try{
    var disk=JSON.parse(fs.readFileSync(cacheFile,'utf8'));
    if(disk.version===1){cache=disk.cache;stamp=disk.stamp;partial=!!disk.partial;}
  }catch(e){}
}
function commit(){
  if(!Object.keys(cache).length)return;
  var text=JSON.stringify({version:1,stamp:stamp,partial:partial,cache:cache});
  if(Buffer.byteLength(text)>16000000)return;
  try{
    fs.writeFileSync(cacheFile+'.new',text,{mode:384});
    fs.renameSync(cacheFile+'.new',cacheFile);
  }catch(e){}
}
function collect(list,done){
  var items={}, i=0;
  function next(){
    if(i===list.length)return done(items);
    var index=i++, s=list[index];
    var address=s.m3u||s.server.replace(/\/+$/,'')+'/player_api.php?username='+encodeURIComponent(s.username)+'&password='+encodeURIComponent(s.password)+'&action=get_live_streams';
    fetch(address,null,function(err,text){
      var item;
      try{
        if(err)throw Error();
        item=s.m3u?parse.m3u(s,text):parse.xtream(s,text);
        if(!item.channels.length)throw Error();
      }catch(e){return next();}
      item.events={};
      items[index]=item;
      if(!item.xml)return next();
      fetch(item.xml,parse.xml(item.channels,Date.now()),function(e,events){
        if(!e && Object.keys(events).length)item.events=events;
        next();
      });
    });
  }
  next();
}
function sync(){
  loading=true;
  collect(sources,function(items){
    partial=Object.keys(items).length!==sources.length;
    Object.keys(items).forEach(function(k){
      if(items[k].xml && !Object.keys(items[k].events).length)partial=true;
      if(!Object.keys(items[k].events).length && cache[k])items[k].events=cache[k].events;
      cache[k]=items[k];
    });
    loading=false;
    if(!partial)stamp=Date.now();
    if(Object.keys(items).length)commit();
  });
}
require('./setup')(service,function(){
  if(!restored){restore();restored=true;}
  return sources;
},function(list,active,done){
  if(loading)return done('The guide is updating. Try again in a few seconds.');
  loading=true;
  collect(list,function(items){
    loading=false;
    if(!active())return;
    if(Object.keys(items).length!==list.length)return done('Some sources did not return channels. Your settings have not changed.');
    if(list.some(function(s,i){return s.xml && !Object.keys(items[i].events).length;}))
      return done('No XMLTV listings matched these channels. Your settings have not changed.');
    try{
      fs.writeFileSync('/sources.local.new',JSON.stringify(list),{mode:384});
      fs.renameSync('/sources.local.new','/sources.local.json');
    }catch(e){return done('Could not save sources on the TV.');}
    sources=list;cache=items;partial=false;local=true;stamp=Date.now();commit();
    done(null,list.reduce(function(n,s,i){return n+items[i].channels.length;},0));
  });
});
service.register('page',function(m){
  if(m.sender!=='io.github.cristianoalves92.sintoniza')return m.respond({returnValue:false,errorText:'Access denied'});
  if(!restored){restore();restored=true;}
  if(!loading && sources.length && m.payload.force){
    readConfig();
    sync();
  }
  var rows=[],events={},offset=Number(m.payload.offset)||0;
  Object.keys(cache).forEach(function(k){rows=rows.concat(cache[k].channels);});
  // Let the first screen use saved channel identities before transferring the EPG.
  var startup;
  if(m.payload.startup && !offset && rows.length && rows.length<=500 &&
     Buffer.byteLength(JSON.stringify(rows))<=180000)startup=rows;
  var page=rows.slice(offset,offset+8);
  page.forEach(function(c){Object.keys(cache).forEach(function(k){
    if(cache[k].events[c.channelId])events[c.channelId]=cache[k].events[c.channelId];
  });});
  m.respond({returnValue:true,configured:sources.length>0,layout:offset===0?require('./layout').read():undefined,stamp:stamp,loading:loading,local:local,partial:partial || Object.keys(cache).length!==sources.length,total:rows.length,startup:startup,channels:page,events:events});
});

require('./logos')(service,'/logo-cache');
require('./logos')(service,'/poster-cache',null,'poster');
require('./posters')(service);
