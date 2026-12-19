'use strict';
// Node 0.12. Cache only image bytes, never playlist URLs or credentials.
var fs=require('fs'),crypto=require('crypto'),url=require('url');
var limit=192*1024, budget=6*1024*1024, week=7*86400000;
function valid(address){
  if(typeof address!=='string'||address.length>4096||!/^https?:\/\//i.test(address)||/[\s\\]/.test(address))return false;
  try{
    var u=url.parse(address);
    return !!u.hostname && !u.auth && !/^(localhost$|127\.|0\.|169\.254\.|::1$)/i.test(u.hostname);
  }catch(e){return false;}
}
function image(data){
  if(!data || !data.length || data.length>limit)return null;
  var hex=data.toString('hex',0,12), type;
  if(/^89504e470d0a1a0a/.test(hex))type='png';
  else if(/^ffd8ff/.test(hex))type='jpeg';
  else if(/^47494638/.test(hex))type='gif';
  else if(/^52494646........57454250/.test(hex))type='webp';
  else if(/^\s*(?:<\?xml[^>]*>\s*)?<svg[\s>]/i.test(data.toString('utf8',0,512)))type='svg+xml';
  return type?'data:image/'+type+';base64,'+data.toString('base64'):null;
}
function download(address,done){
  var req,finished=false,timer=setTimeout(function(){end();},8000);
  function end(data){
    if(finished)return;
    finished=true;
    clearTimeout(timer);
    if(!data && req)req.abort();
    done(data);
  }
  function get(u,left){
    if(!valid(u)||left<0)return end();
    try{
      var opt=url.parse(u);
      if(opt.hostname==='images.metahub.space' && opt.protocol==='https:' && fs.existsSync('/etc/ssl/certs/ISRG_Root_X1.pem')){
        opt.ca=[fs.readFileSync('/etc/ssl/certs/ISRG_Root_X1.pem','utf8')];
        opt.agent=false;
        opt.servername=opt.hostname;
      }
      req=require(opt.protocol.slice(0,-1)).get(opt,function(res){
        if(finished)return res.resume();
        res.on('error',function(){end();});
        if(res.statusCode>=300&&res.statusCode<400&&res.headers.location){
          res.resume();
          try{return get(url.resolve(u,res.headers.location),left-1);}catch(e){return end();}
        }
        if(res.statusCode!==200||Number(res.headers['content-length'])>limit)return end();
        var chunks=[],size=0;
        res.on('data',function(chunk){
          if((size+=chunk.length)>limit)return end();
          chunks.push(chunk);
        });
        res.on('end',function(){if(!finished)end(Buffer.concat(chunks));});
      });
      req.on('error',function(){end();});
    }catch(e){end();}
  }
  get(address,3);
}
module.exports=function(service,dir,load,method){
  load=load||download;
  var pending=Object.create(null),queue=[],running=0;
  try{fs.mkdirSync(dir,448);}catch(e){}
  function save(path,data){
    var size=data.length;
    var entries=fs.readdirSync(dir).filter(function(f){return /^[a-f0-9]{64}$/.test(f)&&dir+'/'+f!==path;}).map(function(f){
      var name=dir+'/'+f,st=fs.statSync(name);
      size+=st.size;
      return {name:name,time:+st.mtime,size:st.size};
    }).sort(function(a,b){return a.time-b.time;});
    for(var i=0;size>budget||entries.length-i>=256;i++){
      fs.unlinkSync(entries[i].name);
      size-=entries[i].size;
    }
    fs.writeFileSync(dir+'/new',data,{mode:384});
    fs.renameSync(dir+'/new',path);
  }
  function pump(){
    if(!queue.length||running>=3)return;
    var item=queue.shift();
    running++;
    load(item.address,function(data){
      var src=image(data);
      if(src)try{save(item.path,data);}catch(e){}
      var messages=pending[item.path];
      delete pending[item.path];
      running--;
      messages.forEach(function(m){m.respond({returnValue:!!src,src:src});});
      pump();
    });
  }
  service.register(method||'logo',function(m){
    var address=m.payload.url;
    if(m.sender!=='io.github.cristianoalves92.sintoniza'||!valid(address))return m.respond({returnValue:false});
    var path=dir+'/'+crypto.createHash('sha256').update(address).digest('hex');
    var cached,st;
    try{st=fs.statSync(path);cached=image(fs.readFileSync(path));}catch(e){}
    if(cached){
      m.respond({returnValue:true,src:cached,cached:true});
      if(Date.now()-st.mtime<week)return;
    }
    if(!pending[path]){
      pending[path]=[];
      queue.push({address:address,path:path});
    }
    if(!cached)pending[path].push(m);
    pump();
  });
};
