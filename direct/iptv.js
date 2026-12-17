(function(){
  'use strict';
  var fetching=false, dvb=savedChannels.slice();
  var video=document.getElementById('stream'), timeout, attempt=0;
  window.internetTV={
    stop:function(){
      attempt++;
      clearTimeout(timeout);
      video.onerror=video.onplaying=video.onended=video.ontimeupdate=null;
      if(video.hidden)return;
      video.pause();
      video.hidden=true;
      video.textContent='';
      video.load();
    },
    play:function(c,ready,failed){
      this.stop();
      var token=attempt, source=document.createElement('source'), started=false;
      function fail(){
        if(token!==attempt)return;
        window.internetTV.stop();
        failed();
      }
      source.type=/\.m3u8(?:[?#]|$)/i.test(c.stream)?'application/vnd.apple.mpegurl':
        /\.mp4(?:[?#]|$)/i.test(c.stream)?'video/mp4':'video/mp2t';
      source.src=c.stream;
      source.onerror=video.onerror=video.onended=fail;
      var last=-1;
      video.ontimeupdate=function(){
        if(!started || token!==attempt || video.currentTime===last)return;
        last=video.currentTime;
        clearTimeout(timeout);
        timeout=setTimeout(fail,15000);
      };
      video.onplaying=function(){
        if(started || token!==attempt)return;
        started=true;
        clearTimeout(timeout);
        timeout=setTimeout(fail,15000);
        ready();
      };
      timeout=setTimeout(fail,18000);
      video.hidden=false;
      video.appendChild(source);
      video.load();
      var p=video.play();
      if(p && p.catch)p.catch(fail);
    }
  };
  function publish(data){
    var before=savedChannels.slice();
    var streams=[];
    var known=Object.create(null),used=Object.create(null),number=1000;
    dvb.forEach(function(c){known[c.channelId]=c;used[c.channelNumber]=true;});
    data.channels.forEach(function(c){
      var old=known[c.channelId];
      if(old){c.channelNumber=old.channelNumber;Object.assign(old,c);}
      else{
        if(!/^[1-9]\d{0,4}$/.test(c.channelNumber)||used[c.channelNumber]){
          while(used[number])number++;
          c.channelNumber=String(number++);
        }
        used[c.channelNumber]=true;
        streams.push(c);
        known[c.channelId]=c;
      }
      if(data.events[c.channelId])guide[c.channelId]=data.events[c.channelId];
    });
    savedChannels.length=0;
    Lineup.apply(ChannelSources.group(dvb,streams),data.layout||{}).forEach(function(c){
      savedChannels.push(c);
      if(c.iptv || !guide[c.channelId] || !guide[c.channelId].some(function(p){return p[1]>Date.now();})){
        c.sources.some(function(source){
          if(!guide[source.channelId] || !guide[source.channelId].some(function(p){return p[1]>Date.now();}))return false;
          guide[c.channelId]=guide[source.channelId];
          return true;
        });
      }
    });
    document.dispatchEvent(new CustomEvent('iptvupdated',{detail:before}));
    document.dispatchEvent(new Event('guideupdated'));
  }
  var feedback=document.getElementById('sync');
  function report(message){
    feedback.textContent=message;
    feedback.hidden=false;
    setTimeout(function(){if(feedback.textContent===message)feedback.hidden=true;},6500);
  }
  function refresh(manual,forceSync){
    if(fetching||document.hidden)return;
    fetching=true;
    var force=!!manual || !!forceSync;
    if(manual)report('A atualizar IPTV…');
    var data={channels:[],events:{}},started=Date.now(),bridge;
    function retry(){
      boot();
      fetching=false;
      if(manual)report('Falha ao atualizar. Verifica as fontes IPTV.');
      setTimeout(function(){refresh(false,true);},180000);
    }
    function page(){
      var b=bridge=new PalmServiceBridge();
      var timer=setTimeout(function(){bridge=null;retry();},30000);
      b.onservicecallback=function(raw){
        if(b!==bridge)return;
        clearTimeout(timer);
        var r;
        try{r=JSON.parse(raw);}catch(e){return retry();}
        if(!r.returnValue || Date.now()-started>120000)return retry();
        if(r.loading){boot();return setTimeout(page,1000);}
        if(!r.channels.length || (manual && !r.local))return retry();
        if(r.layout)data.layout=r.layout;
        data.channels=data.channels.concat(r.channels);
        Object.assign(data.events,r.events);
        if(data.channels.length<r.total)return setTimeout(page,25);
        fetching=false;
        data.updated=Date.now();
        data.channels.forEach(function(c){
          if(!data.events[c.channelId] && guide[c.channelId])data.events[c.channelId]=guide[c.channelId];
        });
        publish(data);
        if(manual)report((r.partial?'Uma fonte não respondeu. ':'')+data.channels.length+' canais IPTV · '+Object.keys(data.events).length+' com guia');
        boot();
        if(!manual && !forceSync && Date.now()-r.stamp>3*3600000)
          setTimeout(function(){refresh(false,true);},2000);
      };
      b.call('luna://com.cristiano.sintoniza.direct.iptv/page',JSON.stringify({offset:data.channels.length,force:force}));
      force=false;
    }
    page();
  }
  document.addEventListener('sourcesupdated',function(){
    function reload(){
      if(fetching)setTimeout(reload,1000);
      else refresh(false);
    }
    reload();
  });
  var startApp;
  function boot(){
    if(!startApp)return;
    var start=startApp;
    startApp=null;
    start();
  }
  window.startIPTV=function(start){
    startApp=start;

    setTimeout(boot,3500);
    refresh(false);
    setInterval(function(){refresh(false,true);},3*3600000);
    document.addEventListener('visibilitychange',function(){
      if(!document.hidden)refresh(false);
    });
  };
}());
