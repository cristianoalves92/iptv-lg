'use strict';
// Node 0.12 on webOS 4. Use only a fixed read-only Luna endpoint.
var fs = require('fs'), execFile = require('child_process').execFile;
var ids = require('./stations.json').map(function(c){return c.channelId;}), path = __dirname + '/guide.json';
var now = Date.now(), data = { updated:0, channels:{} }, count = 0;
try { data = JSON.parse(fs.readFileSync(path,'utf8')); } catch(e) {}
function stamp(t) { return new Date(t).toISOString().slice(0,19).replace(/[-T:]/g,','); }
function epoch(t) { return Date.parse(t.replace(/^(....),(..),(..),(..),(..),(..)$/, '$1-$2-$3T$4:$5:$6Z')); }
function save() {
  if (!count) return;
  data.updated = now;
  data.count = count;
  fs.writeFileSync(path+'.new',JSON.stringify(data),{mode:420});
  fs.chmodSync(path+'.new',420);
  fs.renameSync(path+'.new',path);
}
function refresh() {
  if (!ids.length) { save(); console.log('Updated', count); return; }
  var id = ids.shift();
  var params = {channelId:[id],type:2,startTime:stamp(now-3600000),endTime:stamp(now+48*3600000)};
  execFile('/usr/bin/luna-send',['-w','4000','-n','1','luna://com.webos.service.iepg/getEventList',JSON.stringify(params)],
    {timeout:6000,maxBuffer:2097152},function(error,out) {
      try {
        var result = JSON.parse(out);
        if (result.returnValue) {
          var entries = result.programList.filter(function(p){return p.programName && p.signalChannelId===id.split('_').slice(-3).join('_');}).map(function(p){
            var desc = (p.extendedDescription || [])[0];
            return [epoch(p.startTime),epoch(p.endTime),p.programName,((desc && desc.extendedText)||p.description||'').slice(0,400)];
          }).filter(function(p){return p[1]>now && p[1]>p[0];}).sort(function(a,b){return a[0]-b[0];});
          if (entries.length) { data.channels[id] = entries; count++; }
        }
      } catch(e) { console.warn('No guide for',id); }
      setTimeout(refresh,200);
    });
}
refresh();
