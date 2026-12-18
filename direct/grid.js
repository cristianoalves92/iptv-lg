function setLogo(node,channel){
  var src=channelLogo(channel);
  if(node.dataset.source===src)return;
  node.dataset.source=src;
  node.onerror=function(){node.onerror=null;node.src='icon.png';};
  node.src=src;
}
function channelLogo(channel) {
  if(channel.customLogo)return channel.customLogo;
  var id=ChannelSources.identity(channel.sources && channel.sources[0] || channel);
  var logos={rtp1:'1.png',rtp2:'2.png',rtpnoticias:'6.png',rtpmemoria:'17.png',
    rtpmadeira:'174.png',rtpacores:'175.png',rtpafrica:'177.png',rtpmundo:'rtpmundo.png',
    rtpzigzag:'rtpzigzag.png','sporttv+':'sporttv-mais.svg',sporttv:'sporttv.svg',sporttvnba:'sporttvnba.png'};
  if(Object.prototype.hasOwnProperty.call(logos,id))return 'logos/'+logos[id];
  if(/^sportt?v[1-7]$/.test(id))return 'logos/sporttv-'+id.slice(-1)+'.svg';
  if(channel.iptv)return channel.logo||'icon.png';
  var original=channel.originalNumber||channel.channelNumber;
  return 'logos/'+original+(original==='180'?'.jpg':'.png');
}
function createGrid(channels,select) {
  'use strict';
  var el=document.getElementById('grid'), mode=0, pos=0, point=0, ids=[];
  var half=1800000, names=['Guia TV','Favoritos','Recentes','IPTV','DVB'];
  function load(key) {
    try {
      return JSON.parse(localStorage.getItem(key)||'[]').map(function(id){
        return typeof id==='number'?id:channels.findIndex(function(c){return ChannelSources.contains(c,id);});
      }).filter(function(i,n,a){return !!channels[i] && a.indexOf(i)===n;});
    } catch(e) { return []; }
  }
  var fav=load('favorites'), recent=load('recent');
  function save() {
    try {
      localStorage.setItem('favorites',JSON.stringify(fav.map(function(i){return channels[i].channelId;})));
      localStorage.setItem('recent',JSON.stringify(recent.map(function(i){return channels[i].channelId;})));
    } catch(e) {}
  }
  function record(i) {
    recent=[i].concat(recent.filter(function(v){return v!==i;})).slice(0,12);
    save();
  }
  function add(parent,tag,text) {
    var node=document.createElement(tag);
    node.textContent=text;
    parent.appendChild(node);
    return node;
  }
  function time(t) { return new Date(t).toTimeString().slice(0,5); }
  function draw() {
    var now=Date.now(), from=Math.floor(point/half)*half;
    if (point>now+half) from-=half;
    var to=from+half*4, date=new Date(point);
    el.textContent='';
    var top=add(el,'header','SINTONIZA　 /　 '+names[mode].toUpperCase());
    add(top,'time',date.getDate()+'/'+(date.getMonth()+1)+'　　 '+time(point));
    var chosen=channels[ids[pos]], items=chosen ? guide[chosen.channelId]||[] : [];
    var current=items.find(function(p){return p[0]<=point && point<p[1];});
    add(el,'h2',current ? time(current[0])+' – '+time(current[1])+'　'+current[2] :
      chosen ? 'Sem programação para esta hora' : mode===1?'Usa a tecla verde no guia para adicionar favoritos':'Sem canais disponíveis');
    add(el,'p',current && current[3] || '');
    var axis=add(el,'div','');
    axis.className='axis';
    add(axis,'strong',ids.length ? (pos+1)+' / '+ids.length : '0 canais');
    for(var t=from;t<to;t+=half) add(axis,'label',time(t));
    var first=Math.max(0,Math.min(pos-3,ids.length-7));
    ids.slice(first,first+7).forEach(function(id,n){
      var channel=channels[id], row=add(el,'div',''), active=first+n===pos;
      row.className='schedule'+(active?' selected':'');
      var name=add(row,'strong','');
      add(name,'b',channel.channelNumber);
      setLogo(add(name,'img',''),channel);
      add(name,'span',(fav.indexOf(id)>=0?'★ ':'')+channel.channelName);
      var track=add(row,'div','');
      track.className='track';
      (guide[channel.channelId]||[]).forEach(function(p){
        if(p[0]>=to || p[1]<=from) return;
        var left=Math.max(from,p[0]),right=Math.min(to,p[1]);
        var tile=add(track,'div',p[2]);
        tile.className='tile'+(active && current===p?' focus':'');
        tile.style.left=(left-from)*100/(to-from)+'%';
        tile.style.width=(right-left)*100/(to-from)+'%';
      });
      var line=add(track,'i','');
      line.style.left=(point-from)*100/(to-from)+'%';
      row.onclick=function(){ select(id); };
    });
    add(el,'footer','OK  Ver canal em direto　　 ← →  30 min　　 Verde · Favorito　　 Amarelo · Fonte　　 Azul · Lista　　 '+(mode===1?'CH ±  Reordenar':'Voltar  Sair'));
  }
  function open(id,filter) {
    names=names.slice(0,5);
    channels.forEach(function(c){if(c.category && names.indexOf(c.category)<0)names.push(c.category);});
    mode=filter<names.length?filter:0;
    ids=mode===1?fav:mode===2?recent:channels.map(function(c,i){return i;});
    if(mode>=5)ids=ids.filter(function(i){return channels[i].category===names[mode];});
    else if(mode>=3)ids=ids.filter(function(i){var c=channels[i];return mode===4?!c.iptv:(c.sources||[c]).some(function(s){return s.iptv;});});
    pos=Math.max(0,ids.indexOf(id));
    point=Date.now();
    el.hidden=false;
    draw();
  }
  function key(k) {
    if(k===461 || k===458){el.hidden=true;return;}
    if(k===406){open(ids[pos],(mode+1)%names.length);return;}
    if(!ids.length)return;
    if(k===13){select(ids[pos]);return;}
    if(k===404){
      var index=fav.indexOf(ids[pos]);
      if(index<0)fav.push(ids[pos]);else fav.splice(index,1);
      pos=Math.max(0,Math.min(pos,ids.length-1));
      save();
    }
    if(k===38 || k===40)pos=(pos+ids.length+k-39)%ids.length;
    if(k===37 || k===39)point=Math.max(Date.now(),Math.min(Date.now()+47*3600000,point+(k-38)*half));
    if(k===33 || k===34 || k===427 || k===428){
      var delta=(k===33 || k===427)?-1:1;
      var dest=Math.max(0,Math.min(ids.length-1,pos+delta*(mode===1?1:7)));
      if(mode===1){fav.splice(dest,0,fav.splice(pos,1)[0]);save();}
      pos=dest;
    }
    draw();
  }
  return {open:open,key:key,selected:function(){return ids[pos];},record:record,previous:function(){return recent[1];},
    refreshChannels:function(before){
      fav=load('favorites');recent=load('recent');
      if(!el.hidden){
        var old=before[ids[pos]];
        open(channels.findIndex(function(c){return old && c.channelId===old.channelId;}),mode);
      }
    },
    visible:function(){return !el.hidden;},hide:function(){el.hidden=true;},
    refresh:function(){if(!el.hidden){point=Math.max(point,Date.now());draw();}}};
}
