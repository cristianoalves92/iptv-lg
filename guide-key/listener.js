'use strict';
// Node 0.12. Observe foreground transitions only. No raw remote input.
var spawn = require('child_process').spawn;
var app = 'io.github.cristianoalves92.sintoniza', menu = 'com.webos.app.livemenu';
var pending = false, previous = false, timeout;
function request(method, params, stream) {
  var args = stream ? ['-i'] : ['-w','1500','-n','1'];
  return spawn('/usr/bin/luna-send',args.concat(['luna://com.webos.applicationManager/'+method,JSON.stringify(params)]));
}
function action(method,params) {
  var child=request(method,params,false);
  child.stdout.resume();
  child.stderr.resume();
}
function changed(data) {
  var windows=data.foregroundAppInfo;
  if (!Array.isArray(windows)) return;
  var active=windows.some(function(w){return w.appId===app;});
  var overlay=windows.some(function(w){return w.appId===menu;});
  var alone=active && windows.length===1;
  if (!active) pending=false;
  if (pending && alone) {
    pending=false;
    clearTimeout(timeout);
    action('launch',{id:app,params:{toggleGuide:true}});
  } else if (active && overlay && previous && windows.length===2 && !pending) {
    pending=true;
    timeout=setTimeout(function(){pending=false;},1800);
    action('closeByAppId',{id:menu});
  }
  previous=alone;
}
function watch(){
  pending=previous=false;
  var sub=request('getForegroundAppInfo',{subscribe:true,extraInfo:true},true);
  var buffer='';
  sub.stdout.setEncoding('utf8');
  sub.stdout.on('data',function(chunk){
    var lines=(buffer+chunk).split('\n');
    buffer=lines.pop();
    lines.forEach(function(line){
      try { changed(JSON.parse(line)); } catch(e) {}
    });
  });
  sub.stderr.resume();
  sub.on('close',function(){setTimeout(watch,5000);});
}
watch();
