(function () {
  'use strict';
  var lastGuideRequest = 0;
  var list = savedChannels, size = 9, index = 0, start = 0;
  var rows = [], pending = false, timer, session, playing = -1;
  var menu = document.querySelector('main'), banner = document.querySelector('aside');
  var status = document.querySelector('footer');
  var setup=createSetup(), started=false, welcome=document.getElementById('welcome');
  document.getElementById('pair').onclick=function(e){e.stopPropagation();openSetup();};
  var themes=createThemes(function(){if(!document.hidden)draw();});
  function openThemes(){
    if(pending || menu.hidden || !list.length)return;
    cancelNumber();
    clearTimeout(timer);
    banner.hidden=true;
    themes.open();
  }
  document.getElementById('openThemes').onclick=function(e){e.stopPropagation();openThemes();};
  var picker=sourcePicker(function(channel,source){
    var id=list.findIndex(function(item){return item.channelId===channel.channelId;});
    if(id>=0){
      if(pending)release();
      index=id;
      tune(source);
    }
  });
  function openPicker(){
    var highlighted=grid.visible()?grid.selected():undefined;
    var id=highlighted!==undefined?highlighted:(!menu.hidden || pending || playing<0?index:playing);
    if(!list[id])return;
    tracks.close();
    grid.hide();
    clearTimeout(timer);
    cancelNumber();
    menu.hidden=banner.hidden=true;
    picker.open(list[id],activeSource && activeSource.channelId);
  }
  document.getElementById('chooseSource').onclick=function(e){e.stopPropagation();openPicker();};
  function openSetup(){
    if(pending || document.hidden)return;
    cancelNumber();
    clearTimeout(timer);
    tracks.close();
    menu.hidden=banner.hidden=true;
    setup.open();
  }
  document.getElementById('openSetup').onclick=function(e){e.stopPropagation();openSetup();};
  var grid = createGrid(list,function(id){
    if(!pending){
      if(id===playing && activeSource){grid.hide();return;}
      index=id; tune();
    }
  },guidePreview);
  var previewToken=0, previewSession=null;
  var previewLabel=document.getElementById('previewLabel');
  function guidePreview(open){
    var token=++previewToken, video=document.getElementById('stream');
    var panel=document.getElementById('grid');
    panel.classList.remove('previewing');
    video.classList.remove('miniature');
    function show(){
      if(token!==previewToken || !grid.visible() || !list[playing])return;
      previewLabel.textContent=list[playing].channelNumber+'　'+list[playing].channelName;
      panel.classList.add('previewing');
    }
    if(!open || !activeSource || playing<0){
      if(previewSession && session===previewSession){
        media('setDisplayWindow',{fullScreen:true,displayOutput:{
          positionX:0,positionY:0,width:1920,height:1080
        }},function(result){
          if(!result.returnValue && token===previewToken && session && !pending && !document.hidden){
            closeBroadcast();
            index=playing;
            tune();
          }
        });
      }
      previewSession=null;
      return;
    }
    if(activeSource.iptv){
      video.classList.add('miniature');
      show();
    }else if(session){
      previewSession=session;
      media('setDisplayWindow',{fullScreen:false,displayOutput:{
        positionX:1472,positionY:32,width:352,height:198
      }},function(result){
        if(token!==previewToken || previewSession!==session)return;
        if(result.returnValue)show();
        else guidePreview(false);
      });
    }
  }
  function openGrid(mode) {
    tracks.close();
    var id=menu.hidden?playing:index;
    clearTimeout(timer);
    menu.hidden=banner.hidden=true;
    grid.open(id,mode);
  }
  var requests = [], appId = 'io.github.cristianoalves92.sintoniza';
  var trace = window.playbackTrace = [];
  function media(method, params, done) {
    params.appId = appId;
    params.pipelineId = session;
    call('acb/'+method,params,done);
  }
  function call(method, params, done) {
    var b = new PalmServiceBridge();
    requests.push(b);
    var timeout = setTimeout(function () { finish({returnValue:false}); },5000);
    function finish(data) {
      var i = requests.indexOf(b);
      if (i < 0) return;
      clearTimeout(timeout);
      requests.splice(i,1);
      trace.push([method,data.returnValue,data.errorText]);
      if (trace.length > 16) trace.shift();
      if (done) done(data);
    }
    b.onservicecallback = function (raw) { finish(JSON.parse(raw)); };
    b.call('luna://com.webos.service.'+(method.indexOf('/')>=0 ? method : 'utp.broadcast/'+method),JSON.stringify(params));
  }
  var tracks=createTracks(call);
  document.addEventListener('iptvupdated',function(e){
    function remap(i){
      if(i<0)return -1;
      var old=e.detail[i];
      return list.findIndex(function(c){return old && ChannelSources.contains(c,old.channelId);});
    }
    var wasPlaying=playing>=0;
    index=Math.max(0,remap(index));
    playing=remap(playing);
    maxDigits=list.reduce(function(n,c){
      return c.sources.reduce(function(m,s){return Math.max(m,s.channelNumber.length);},Math.max(n,c.channelNumber.length));
    },0);
    grid.refreshChannels(e.detail);
    if(started && !e.detail.length && list.length){
      welcome.hidden=true;
      index=0;
      tune();
    }
    if(wasPlaying && playing<0 && !pending){index=0;tune();}
  });
  function openTracks(){
    if (pending || !session || playing<0 || grid.visible()) return;
    clearTimeout(timer);
    cancelNumber();
    menu.hidden=banner.hidden=true;
    tracks.open(session,list[playing]);
  }
  status.onclick=openTracks;
  var digits = '', digitTimer, badge = document.getElementById('number');
  var maxDigits = list.reduce(function(n,c){ return Math.max(n,String(c.channelNumber).length); },0);
  function cancelNumber() {
    clearTimeout(digitTimer);
    digits = '';
    badge.hidden = true;
  }
  function confirmNumber() {
    var number = String(Number(digits));
    cancelNumber();
    if (document.hidden || pending) return;
    var logical=list.findIndex(function(c){return c.channelNumber===number;});
    if(logical>=0){index=logical;tune();return;}
    for(var i=0;i<list.length;i++){
      var alias=(list[i].sources||[]).find(function(c){return c.iptv && c.channelNumber===number;});
      if(alias){index=i;tune(alias);return;}
    }
    badge.textContent = tr('Channel ') + number + tr(' unavailable');
    badge.hidden = false;
    digitTimer = setTimeout(cancelNumber,1800);
  }
  function enterDigit(digit) {
    clearTimeout(digitTimer);
    digits += String(digit);
    banner.hidden = true;
    badge.textContent = digits + '　 OK';
    badge.hidden = false;
    if (digits.length >= maxDigits) confirmNumber();
    else digitTimer = setTimeout(confirmNumber,1600);
  }
  function release() {
    grid.hide();
    invalidate();
    pending=false;
    picker.close();
    setup.close();
    internetTV.stop();
    tracks.close();
    cancelNumber();
    closeBroadcast();
  }
  function closeBroadcast(){
    if (!session) return;
    media('setState',{appState:'background',playState:'paused'});
    media('setState',{appState:'background',playState:'unloaded'});
    media('unregister',{});
    call('close',{broadcastId:session});
    session = null;
  }
  window.onpagehide = release;
  function reset() {
    clearTimeout(timer);
    timer = setTimeout(function(){ if (playing >= 0) menu.hidden = true; banner.hidden = true; },12000);
  }
  function showCinema(c) {
    renderProgramme(banner,c,false);
    var badgeNode = banner.querySelector('em'), broadcast = session;
    if(activeSource && activeSource.iptv){
      var video=document.getElementById('stream');
      badgeNode.textContent='IPTV '+activeSource.channelNumber+' · '+video.videoHeight+'p';
    }
    function checkSignal(remaining){
      if(!broadcast || session!==broadcast || !banner.contains(badgeNode) || banner.hidden) return;
      call('getVideoInfo',{broadcastId:broadcast},function(result){
        var v=result.videoInfo && result.videoInfo.video;
        if (!banner.contains(badgeNode)) return;
        if(v && v.height>0 && v.width>0) {
          badgeNode.textContent='DVB · '+(v.height>=2160?'4K ':v.height>=1080?'Full HD ':v.height>=720?'HD ':'SD ')+
            v.height+(v.scanType==='VIDEO_INTERLACED'?'i':'p');
        } else if (remaining>0) {
          setTimeout(function(){checkSignal(remaining-1);},800);
        }
      });
    }
    setTimeout(function(){checkSignal(4);},1000);
    banner.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(function(){banner.hidden=true;},5500);
  }
  // Each attempt owns its callbacks. Late notifications must not retune a new channel.
  var generation=0, healthTimer, activeSource=null;
  function invalidate(){
    generation++;
    clearTimeout(healthTimer);
  }
  function tune(preferred) {
    if(pending || document.hidden || !list[index])return;
    var logical=list[index], choices=(logical.sources||[logical]).slice();
    if(preferred)choices=[preferred].concat(choices.filter(function(s){return s.channelId!==preferred.channelId;}));
    grid.hide();
    picker.close();
    tracks.close();
    cancelNumber();
    clearTimeout(timer);
    menu.hidden=banner.hidden=true;
    function attempt(){
      invalidate();
      var token=generation, c=choices.shift();
      function valid(){return token===generation && !document.hidden;}
      function target(){return list.findIndex(function(x){return ChannelSources.contains(x,logical.channelId);});}
      function fail(){
        if(!valid())return;
        if(choices.length){
          attempt();
          return;
        }
        release();
        pending=false;playing=-1;activeSource=null;
        index=Math.max(0,target());
        menu.hidden=false;
        draw();
        status.textContent=tr('No signal. Press OK to retry or Yellow to select a source.');
      }
      function watch(){
        if(!valid() || c.iptv || !choices.length)return;
        var bad=0;
        function check(){
          if(!valid() || !session)return;
          call('getChannelState',{broadcastId:session},function(d){
            if(!valid())return;
            var state=d.channelState && d.channelState.videoSignalState;
            call('getVideoInfo',{broadcastId:session},function(info){
              if(!valid())return;
              var v=info.videoInfo && info.videoInfo.video;
              var lost=state && state!=='good' && state!=='unknown';
              var noPicture=v && (!v.width || !v.height);
              bad=lost || noPicture || (!d.returnValue && !info.returnValue) ? bad+1 : 0;
              if(bad>=3)return fail();
              healthTimer=setTimeout(check,2500);
            });
          });
        }
        healthTimer=setTimeout(check,3500);
      }
      function showChannel(){
        if(!valid())return;
        var selected=target();
        if(selected<0)return fail();
        pending=false;
        activeSource=c;
        playing=selected;
        index=playing;
        grid.record(playing);
        cancelNumber();
        menu.hidden=true;
        if(grid.visible())guidePreview(true);
        else if(!picker.visible())showCinema(list[playing]);
        try{localStorage.setItem('lastChannel',list[playing].channelId);}catch(e){}
        watch();
      }
      pending=true;
      cancelNumber();
      if(c.iptv){
        closeBroadcast();
        banner.hidden=menu.hidden=true;
        badge.hidden=false;
        badge.textContent='IPTV　'+c.channelNumber+tr('　 Connecting…');
        internetTV.play(c,showChannel,fail);
        return;
      }
      internetTV.stop();
      function next(fn) {
        return function(result){
          if(!valid())return;
          if(!result.returnValue){closeBroadcast();fail();return;}
          fn();
        };
      }
      function change(){
        call('changeChannel',{broadcastId:session,channelId:c.channelId},next(function(){
          media('setState',{appState:'foreground',playState:'playing'},next(showChannel));
        }));
      }
      if(session)return change();
      call('open',{options:{appId:appId}},function(d){
        if(!valid()){
          if(d.broadcastId && d.broadcastId!==session)call('close',{broadcastId:d.broadcastId});
          return;
        }
        if(!d.broadcastId)return fail();
        session=d.broadcastId;
        media('register',{playerType:'tv'},next(function(){
          media('setState',{appState:'foreground',playState:'loaded'},next(function(){
            media('setDisplayWindow',{fullScreen:true,displayOutput:{
              positionX:0,positionY:0,width:1920,height:1080
            }},next(change));
          }));
        }));
      });
    }
    attempt();
  }
  document.addEventListener('visibilitychange',function(){
    if (document.hidden) {themes.cancel();release();}
    else { if (playing >= 0) index = playing; tune(); }
  });
  function draw(refreshOnly) {
    if(!list.length)return;
    start = Math.floor(index / size) * size;
    document.getElementById('count').textContent = (index + 1) + ' / ' + list.length;
    rows.forEach(function (row,i) {
      var channel = list[start+i];
      row.style.visibility = channel ? 'visible' : 'hidden';
      row.className = start+i === index ? 'active' : '';
      row.firstChild.textContent = channel ? channel.channelNumber : '';
      if (channel) {
        setLogo(row.querySelector('img'),channel);
        row.querySelector('strong').textContent = channel.channelName;
        var now = Date.now(), items = guide[channel.channelId] || [];
        var current = items.find(function(p){ return p[0] <= now && now < p[1]; });
        row.querySelector('small').textContent = current ? current[2] : tr('No information');
        row.lastChild.textContent = start+i === playing ? '●' : '';
      }
    });
    renderProgramme(banner,list[index],true);
    status.textContent = tr('OK Watch　 ← → Page');
    if (!refreshOnly) reset();
  }
  function updateVisibleGuide() {
    if (pending || document.hidden || digits || themes.visible()) return;
    if (grid.visible()) grid.refresh();
    else if (!menu.hidden) draw(true);
    else if (!banner.hidden && playing >= 0) renderProgramme(banner,list[playing],banner.className === 'detail');
  }
  document.addEventListener('guideupdated',updateVisibleGuide);
  setInterval(updateVisibleGuide,30000);
  function addRow(i) {
    var row = document.createElement('button');
    row.innerHTML = '<b></b><img alt=""><span><strong></strong><small></small></span><i></i>';
    row.onmousemove = function () {
      if (!pending && index !== start+i) { index = start+i; draw(); }
    };
    row.onclick = function () {
      if (!pending) { index = start+i; draw(); tune(); }
    };
    rows.push(row);
    document.querySelector('nav').appendChild(row);
  }
  for (var i=0;i<size;i++) addRow(i);
  function show() {
    cancelNumber();
    index = Math.max(0,playing);
    banner.hidden = true;
    menu.hidden = false;
    draw();
  }
  document.onclick = function(e){ if (list.length && !picker.visible() && !setup.visible() && !tracks.visible() && !grid.visible() && menu.hidden && !menu.contains(e.target) && !document.getElementById("grid").contains(e.target) && !pending) show(); };
  // The C8 routes programme keys as PageUp/PageDown.
  function enableChannelKeys() {
    if (window.PalmSystem && PalmSystem.setKeyMask) {
      PalmSystem.setKeyMask(['KeyMaskDefault','KeyMaskProgramme','KeyMaskNumeric','KeyMaskGuide']);
    }
  }
  enableChannelKeys();
  document.addEventListener('visibilitychange',function(){
    if (!document.hidden) enableChannelKeys();
  });
  document.addEventListener('webOSRelaunch',function(){
    var params;
    try { params = JSON.parse(PalmSystem.launchParams); } catch(e) { return; }
    if (themes.visible() || picker.visible() || setup.visible() || !params || !params.toggleGuide || pending || document.hidden) return;
    // Chromium 53 on the C8 emits two relaunch events per request.
    if (Date.now() - lastGuideRequest < 350) return;
    lastGuideRequest = Date.now();
    cancelNumber();
    if (grid.visible()) grid.hide();
    else openGrid(0);
  });
  document.onkeydown = function(e){
    var k = e.key === 'Guide' ? 458 : e.keyCode;
    e.preventDefault();
    if(themes.visible()){
      if(!e.repeat || (k>=37 && k<=40))themes.key(k);
      return;
    }
    if(!menu.hidden && k===403){if(!e.repeat)openThemes();return;}
    if (setup.visible()) {
      if(k===406)toggleLanguage();
      else if(k===404 && !e.repeat)toggleArtwork();
      else if(k===461 || k===13)setup.close();
      return;
    }
    if (!list.length){
      if(k===461)window.close();
      else if(started && (k===13 || k===48 || k===96))openSetup();
      return;
    }
    if (!menu.hidden && !digits && (k===48 || k===96)) { openSetup(); return; }
    if (picker.visible()) { if(k!==405 || !e.repeat)picker.key(k); return; }
    if (k===405) { if(!e.repeat)openPicker(); return; }
    if (k === 458 && e.repeat) return;
    if (tracks.visible()) { tracks.key(k); return; }
    if (k===404 && !grid.visible()) { openTracks(); return; }
    var digit = k >= 48 && k <= 57 ? k-48 : k >= 96 && k <= 105 ? k-96 : -1;
    if (digit >= 0) {
      if (!pending && !e.repeat) enterDigit(digit);
      return;
    }
    if (digits && k === 13) { confirmNumber(); return; }
    if (!pending && !badge.hidden && k === 461) { cancelNumber(); return; }
    cancelNumber();
    if (grid.visible()) { grid.key(k); return; }
    if (!pending && (k===406 || k===458)) {
      openGrid(0); return;
    }
    if (!pending && k===403 && grid.previous()!==undefined) {
      index=grid.previous(); tune(); return;
    }
    if (k===461 && pending && !session && !document.getElementById('stream').hidden){
      invalidate();
      internetTV.stop();
      pending=false;
      index=playing>=0?playing:0;
      if(list[index].iptv)index=0;
      tune();
      return;
    }
    if (k === 461) {
      if (!menu.hidden && playing >= 0) { menu.hidden = true; banner.hidden = true; }
      else if (!banner.hidden && playing >= 0) banner.hidden = true;
      else { release(); window.close(); }
      return;
    }
    if (pending) return;
    var up = k === 33 || k === 427;
    var down = k === 34 || k === 428;
    if (up || down) {
      index = (playing + (up ? 1 : -1) + list.length) % list.length;
      tune();
    } else if (menu.hidden) {
      if (k === 13) show();
      else if (k === 38 && playing >= 0) showCinema(list[playing]);
      else if (k >= 37 && k <= 40 && playing >= 0) { renderProgramme(banner,list[playing],true); reset(); }
    } else if (k === 13) tune();
    else {
      if (k === 38 || k === 40) index = (index+k-39+list.length)%list.length;
      if (k === 37 || k === 39) index = Math.max(0,Math.min(list.length-1,index+(k-38)*size));
      draw();
    }
  };
  discoverChannels(function(){
    startIPTV(function(){
      started=true;
      if(!list.length){welcome.hidden=false;return;}
      try {
        var last = localStorage.getItem('lastChannel');
        list.forEach(function(c,i){ if(ChannelSources.contains(c,last)) index=i; });
      } catch(e) {}
      draw();
      tune();
    });
  });
}());
