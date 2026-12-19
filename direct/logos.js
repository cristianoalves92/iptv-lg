// Keep a small decoded source cache for guide redraws. Disk storage belongs to the service.
var LogoStore=(function(){
  var recent=[],pending=Object.create(null);
  function request(url,done,method){
    var hit=recent.find(function(item){return item.url===url;});
    if(hit)return done(hit.src);
    if(pending[url])return pending[url].callbacks.push(done);
    var bridge=new PalmServiceBridge();
    var entry=pending[url]={bridge:bridge,callbacks:[done]};
    var timer=setTimeout(function(){finish(null);},30000);
    function finish(src){
      if(pending[url]!==entry)return;
      clearTimeout(timer);
      delete pending[url];
      if(src){
        recent.push({url:url,src:src});
        if(recent.length>32)recent.shift();
      }
      entry.callbacks.forEach(function(fn){fn(src);});
    }
    bridge.onservicecallback=function(raw){
      var result;
      try{result=JSON.parse(raw);}catch(e){return finish(null);}
      finish(result.returnValue && result.src);
    };
    bridge.call('luna://io.github.cristianoalves92.sintoniza.iptv/'+(method||'logo'),JSON.stringify({url:url}));
  }
  return {request:request};
}());
// Paint the last known image synchronously, even before IPTV joins the DVB list.
// Only channel identifiers, display names and image bytes go into local storage.
var startupLogos=(function(){
  var prefix='tv.logo.',index=[],size=0;
  try{
    index=JSON.parse(localStorage.getItem(prefix+'index')||'[]');
    index.forEach(function(item){size+=item.size;});
  }catch(e){index=[];}
  function read(key){
    try{return localStorage.getItem(prefix+key);}catch(e){return null;}
  }
  function save(key,src){
    if(!src || src.length>180000 || read(key)===src)return;
    try{
      index=index.filter(function(item){
        if(item.key!==key)return true;
        size-=item.size;
        return false;
      });
      while(index.length && (size+src.length>1500000 || index.length>=180)){
        var old=index.shift();
        size-=old.size;
        localStorage.removeItem(prefix+old.key);
      }
      localStorage.setItem(prefix+key,src);
      index.push({key:key,size:src.length});
      size+=src.length;
      localStorage.setItem(prefix+'index',JSON.stringify(index));
    }catch(e){}
  }
  return {read:read,save:save};
}());
function setLogo(node,channel,useName){
  var url=channelLogo(channel),key=JSON.stringify([channel.channelId,channel.channelName]);
  if(node.dataset.source===url && node.dataset.channel===key)return;
  node.dataset.source=url;
  node.dataset.channel=key;
  node.onerror=null;
  var saved=startupLogos.read(key);
  function fallback(){
    node.hidden=!!useName;
    if(!useName)node.src='icon.png';
    else if(node.removeAttribute)node.removeAttribute('src');
  }
  node.onload=function(){node.hidden=!node.naturalWidth;};
  node.onerror=function(){node.onerror=null;fallback();};
  if(saved)node.src=saved;
  else fallback();
  if(!/^https?:\/\//i.test(url))return;
  LogoStore.request(url,function(src){
    if(src)startupLogos.save(key,src);
    if(node.dataset.source!==url || node.dataset.channel!==key)return;
    if(saved && (!src || saved===src))return;
    node.onerror=function(){
      if(src){src=null;node.src=url;return;}
      node.onerror=null;
      if(saved)node.src=saved;
      else fallback();
      delete node.dataset.source;
    };
    node.src=src||url;
  });
}
