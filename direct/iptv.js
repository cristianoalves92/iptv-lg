(function(){
  'use strict';
  var fetching=false, dvb=[];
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
  var retryTimer, failures=0, generation=0, startApp;
  function boot(){
    if(!startApp)return;
    var start=startApp;
    startApp=null;
    start();
  }
  function cancel(){
    generation++;
    clearTimeout(retryTimer);
    fetching=false;
  }
  function refresh(forceSync,thenSync){
    if(fetching || document.hidden)return;
    clearTimeout(retryTimer);
    fetching=true;
    var token=++generation, force=forceSync;
    var data={channels:[],events:{}},started=Date.now(),bridge;
    function retry(){
      if(token!==generation)return;
      fetching=false;
      boot();
      if(thenSync)return refresh(true);
      var delay=[10000,30000,60000,180000][Math.min(failures++,3)];
      retryTimer=setTimeout(function(){refresh(true);},delay);
    }
    function page(){
      if(token!==generation || document.hidden)return;
      var b=bridge=new PalmServiceBridge();
      var timer=setTimeout(function(){bridge=null;retry();},30000);
      b.onservicecallback=function(raw){
        if(token!==generation || b!==bridge)return;
        clearTimeout(timer);
        bridge=null;
        var r;
        try{r=JSON.parse(raw);}catch(e){return retry();}
        if(!r || !r.returnValue || Date.now()-started>120000)return retry();
        if(startApp && r.startup && r.startup.length){
          publish({channels:r.startup,events:r.events||{},layout:r.layout});
          boot();
        }
        if(r.loading){boot();return setTimeout(page,1000);}
        if(!r.channels.length && r.configured!==false)return retry();
        if(r.layout)data.layout=r.layout;
        data.channels=data.channels.concat(r.channels);
        Object.assign(data.events,r.events);
        if(data.channels.length<r.total)return setTimeout(page,25);
        fetching=false;
        data.channels.forEach(function(c){
          if(!data.events[c.channelId] && guide[c.channelId])data.events[c.channelId]=guide[c.channelId];
        });
        publish(data);
        boot();
        if(thenSync && r.configured!==false)return refresh(true);
        if(r.partial)return retry();
        failures=0;
      };
      var payload={offset:data.channels.length,force:force,startup:!!startApp};
      force=false;
      b.call('luna://io.github.cristianoalves92.sintoniza.iptv/page',JSON.stringify(payload));
    }
    page();
  }
  document.addEventListener('sourcesupdated',function(){
    cancel();
    refresh(false);
  });
  window.startIPTV=function(start){
    dvb=savedChannels.slice();
    startApp=start;
    setTimeout(boot,3500);
    // Show the saved lineup first, then fetch fresh channels and XMLTV.
    refresh(false,true);
    var lastTick=Date.now();
    function resume(){
      lastTick=Date.now();
      cancel();
      failures=0;
      if(!document.hidden)refresh(true);
    }
    document.addEventListener('visibilitychange',resume);
    window.addEventListener('pageshow',function(e){if(e.persisted)resume();});
    window.addEventListener('online',function(){if(failures)refresh(true);});
    // A suspended web app can wake without a visibility change.
    setInterval(function(){
      var now=Date.now();
      if(!document.hidden && now-lastTick>30000)resume();
      lastTick=now;
    },10000);
    setInterval(function(){refresh(true);},3*3600000);
  };
}());
