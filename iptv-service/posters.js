'use strict';
var https=require('https');
function json(path,done){
  var req,finished=false,timer=setTimeout(function(){finish(null);},5500);
  function finish(data){
    if(finished)return;
    finished=true;
    clearTimeout(timer);
    if(!data && req)req.abort();
    done(data);
  }
  try{
    req=https.get('https://v3-cinemeta.strem.io'+path,function(res){
      var chunks=[],size=0;
      res.on('error',function(){finish(null);});
      if(res.statusCode!==200)return finish(null);
      res.on('data',function(chunk){
        if((size+=chunk.length)>1024*1024)return finish(null);
        chunks.push(chunk);
      });
      res.on('end',function(){
        var data;
        try{data=JSON.parse(Buffer.concat(chunks).toString());}catch(e){}
        finish(data);
      });
    });
    req.on('error',function(){finish(null);});
  }catch(e){finish(null);}
}
function match(results,title,year){
  var matches=results.filter(function(m){
    return m && /^tt\d+$/.test(m.id) && typeof m.name==='string' &&
      m.name.trim().toLowerCase()===title.toLowerCase() &&
      (!year || String(m.releaseInfo).slice(0,4)===year);
  });
  return matches.length===1?matches[0]:null;
}
module.exports=function(service,get){
  get=get||json;
  var recent=[],active=0;
  service.register('artwork',function(m){
    var p=m.payload||{},title=p.title,year=p.year||'',types=p.series?['series']:p.movie?['movie']:['movie','series'];
    if(m.sender!=='io.github.cristianoalves92.sintoniza'||typeof title!=='string'||title.length<2||title.length>100||!/^(?:\d{4})?$/.test(year))
      return m.respond({returnValue:false});
    var key=JSON.stringify([title,year,types]),now=Date.now();
    for(var i=0;i<recent.length;i++)if(recent[i].key===key && recent[i].until>now)return m.respond(recent[i].data);
    if(active>=3)return m.respond({returnValue:false});
    active++;
    function finish(data){
      active--;
      recent.push({key:key,until:now+(data.url?86400000:300000),data:data});
      if(recent.length>150)recent.shift();
      m.respond(data);
    }
    var query;
    try{query=encodeURIComponent(title);}catch(e){return finish({returnValue:false});}
    var hits=[];
    function search(){
      var type=types.shift();
      get('/catalog/'+type+'/top/search='+query+'.json',function(data){
        if(!data || !Array.isArray(data.metas))return finish({returnValue:false});
        data.metas.forEach(function(item){if(match([item],title,year))hits.push({id:item.id,type:type});});
        if(types.length)return search();
        if(hits.length!==1)return finish({returnValue:false});
        var hit=hits[0];
        get('/meta/'+hit.type+'/'+hit.id+'.json',function(detail){
          var score=detail && detail.meta && Number(detail.meta.imdbRating);
          finish({returnValue:true,url:'https://images.metahub.space/poster/small/'+hit.id+'/img',
            score:score>0 && score<=10?score+'/10':''});
        });
      });
    }
    search();
  });
};
