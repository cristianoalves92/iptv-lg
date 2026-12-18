// Canonical names preserve regional, time-shifted and numbered stations.
var ChannelSources=(function(){
  'use strict';
  var aliases={
    sicn:'sicnoticias',sicm:'sicmulher',sicr:'sicradical',rtpn:'rtpnoticias',rtp3:'rtpnoticias',
    cnn:'cnnportugal','v+':'v+tvi',globo:'globoportugal','sportv+':'sporttv+',
    eurosport:'eurosport1',scp:'sportingtv',disney:'disneychannel',cartoninto:'cartoonito',
    dizi:'dizichannel',axnw:'axnwhite','e!':'e!entertainment',natgeo:'nationalgeographic',
    natgeowild:'nationalgeographicwild',canalhistoria:'historia',discoverychannel:'discovery',
    discoveryidinvestigation:'discoveryid',travel:'travelchannel',tvei:'tveinternacional',
    kuriakos:'kuriakostv',trace:'traceurbantv',starchannel:'star'
  };
  function displayName(name){
    var label=name.normalize('NFKC').replace(/[⚡⛑⚽\uFE0F]/g,' ')
      .replace(/^\s*(pt|portugal)\s*[:|·-]\s*/i,'').replace(/\s+/g,' ').trim();
    return label.replace(/\s+(full\s*hd|fhd|uhd|4k|hd|sd|hq|low|hevc|1080p|720p)$/i,'').trim() || name;
  }
  function clean(s){
    return s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
      .replace(/^\s*(pt|portugal)\s*[:|·-]\s*/,'').replace(/[⚡⛑⚽\uFE0F]/g,'').trim();
  }
  var suffix=/\s+(full\s*hd|fhd|uhd|4k|hd|sd|hq|low|hevc|1080p|720p)$/;
  function identity(c){
    var s=clean(c.channelName).replace(suffix,'').replace(/[\s._-]/g,'');
    if(!s || s==='n/a')return c.channelId;
    return Object.prototype.hasOwnProperty.call(aliases,s)?aliases[s]:s;
  }
  function rank(c){
    var quality=clean(c.channelName).match(suffix);
    return !quality?2:({'4k':6,uhd:6,fullhd:7,fhd:7,'1080p':7,hd:5,'720p':5,hq:4,hevc:3,sd:2,low:1})[quality[1].replace(/\s/g,'')];
  }
  function group(dvb,streams){
    var groups=Object.create(null),list=[];
    function add(c){
      var key=identity(c), item=groups[key];
      if(!item || !c.iptv){
        item=Object.assign({},c,{sources:[]});
        groups[key]=item;
        list.push(item);
      }
      item.sources.push(c);
    }
    dvb.forEach(add);
    streams.forEach(add);
    list.forEach(function(c){
      c.sources.sort(function(a,b){
        if(!a.iptv || !b.iptv)return Number(!!a.iptv)-Number(!!b.iptv);
        return rank(b)-rank(a) ||
          Number(/[⚡⛑⚽]/.test(a.channelName))-Number(/[⚡⛑⚽]/.test(b.channelName)) ||
          Number(a.channelNumber)-Number(b.channelNumber);
      });
      if(c.iptv){
        // Keep the logical number and ID stable for shortcuts, history and favourites.
        var preferred=c.sources[0];
        c.channelName=displayName(preferred.channelName);
        c.logo=preferred.logo||c.logo;
        c.stream=preferred.stream;
        c.epg=preferred.epg;
      }
    });
    return list;
  }
  function contains(c,id){return c.channelId===id || (c.sources||[]).some(function(s){return s.channelId===id;});}
  return {group:group,contains:contains,identity:identity};
}());

function sourcePicker(onSelect){
  'use strict';
  var panel=document.getElementById('sources'), buttons=[], pos=0;
  function close(){panel.hidden=true;buttons=[];}
  function focus(n){
    pos=(n+buttons.length)%buttons.length;
    buttons.forEach(function(b,i){b.className=i===pos?'active':'';});
    if(buttons[pos].offsetTop<panel.scrollTop || buttons[pos].offsetTop+buttons[pos].offsetHeight>panel.scrollTop+panel.clientHeight)
      buttons[pos].scrollIntoView(false);
  }
  function text(tag,value){
    var el=document.createElement(tag);el.textContent=value;panel.appendChild(el);return el;
  }
  function open(channel,current){
    buttons=[];panel.textContent='';panel.hidden=false;
    text('header',channel.channelNumber+'　'+channel.channelName);
    text('h2',tr('Channel source'));
    pos=0;
    (channel.sources||[channel]).forEach(function(source,i){
      var name=source.iptv?'IPTV　'+source.channelNumber+' · '+source.channelName.replace(/^PT:\s*/i,''):tr('DVB　 Antenna / cable');
      var b=text('button',name);
      if(source.channelId===current){pos=i;b.textContent+='　✓';}
      b.onmousemove=function(){focus(i);};
      b.onclick=function(){close();onSelect(channel,source);};
      buttons.push(b);
    });
    var primary=(channel.sources||[channel])[0];
    text('p',tr('Primary source · ')+(primary.iptv?'IPTV '+primary.channelNumber:'DVB'));
    text('footer',tr('↑ ↓ Select　 OK Watch　 Back Close'));
    focus(pos);
  }
  return {open:open,close:close,visible:function(){return !panel.hidden;},key:function(k){
    if(k===461 || k===405)close();
    else if(k===38 || k===40)focus(pos+k-39);
    else if(k===13)buttons[pos].click();
  }};
}
