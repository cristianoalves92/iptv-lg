function channelLogo(channel) {
  var sources=channel.sources||[];
  if(channel.customLogo || channel.logo)return channel.customLogo || channel.logo;
  for(var i=0;i<sources.length;i++)if(sources[i].logo)return sources[i].logo;
  return 'icon.png';
}
function createGrid(channels,select,onVisibility) {
  'use strict';
  var el=document.getElementById('grid'), mode=0, pos=0, point=0, ids=[];
  var half=1800000, names=[];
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
  function entries(id){return channels[id] && guide[channels[id].channelId] || [];}
  function at(items,t){return items.find(function(p){return p[0]<=t && t<p[1];});}
  function day(t,now){
    var d=new Date(t),base=new Date(now);
    if(d.toDateString()===base.toDateString())return tr('Today');
    base.setDate(base.getDate()+1);
    if(d.toDateString()===base.toDateString())return tr('Tomorrow');
    return d.getDate()+'/'+(d.getMonth()+1);
  }
  function step(direction){
    var now=Date.now(),items=entries(ids[pos]),current=at(items,point),next;
    if(direction>0){
      next=items.find(function(p){return p[0]>point && p[1]>p[0];});
    }else{
      for(var i=items.length-1;i>=0;i--){
        var p=items[i];
        if(p[0]<(current?current[0]:point) && p[1]>now && p[1]>p[0]){next=p;break;}
      }
    }
    if(next)point=Math.max(now,next[0]);
    else if(direction<0)point=now;
  }
  var from=0, rows=[], header=add(el,'header',''), label=add(header,'span','');
  var clock=add(header,'time',''),title=add(el,'h2',''),meta=add(el,'div','');
  meta.className='guideMeta';
  var poster=typeof createPoster==='function'?createPoster(el,meta):null;
  var summary=add(el,'p',''),axis=add(el,'div','');
  axis.className='axis';
  var count=add(axis,'strong',''),ticks=[];
  for(var j=0;j<4;j++)ticks.push(add(axis,'label',''));
  function makeRow(){
    var row=add(el,'div',''),name=add(row,'strong','');
    var item={el:row,num:add(name,'b',''),img:add(name,'img',''),name:add(name,'span',''),track:add(row,'div','')};
    item.track.className='track';
    row.onclick=function(e){
      e.stopPropagation();
      var start=e.target.getAttribute('data-start');
      if(start!==null){
        pos=item.index;
        point=Math.max(Date.now(),Number(start));
        draw();
      }else if(e.target===name || name.contains(e.target))select(ids[item.index]);
    };
    return item;
  }
  for(j=0;j<7;j++)rows.push(makeRow());
  var footer=add(el,'footer','');
  function draw(){
    var now=Date.now();
    point=Math.max(now,point);
    var chosen=channels[ids[pos]],items=entries(ids[pos]),current=at(items,point);
    var live=current && current[0]<=now && now<current[1];
    if(!from || point===now || point<from || point>=from+3*half){
      from=Math.max(Math.floor(now/half)*half,Math.floor(point/half)*half-half);
    }
    var to=from+4*half;
    label.textContent=tr(names[mode]).toUpperCase()+(chosen?'   /   '+chosen.channelName:'');
    clock.textContent=tr('Now')+'  '+time(now);
    title.textContent=current?current[2]:chosen?tr('No listings for this time'):
      mode===1?tr('Press Green in the guide to add favorites'):tr('No channels available');
    meta.textContent='';
    if(chosen){
      add(meta,'b',live?tr('Live'):day(point,now));
      add(meta,'span',current?time(current[0])+' – '+time(current[1]):time(point));
      if(current)add(meta,'span',live?Math.ceil((current[1]-now)/60000)+tr(' min left'):Math.round((current[1]-current[0])/60000)+' min');
    }
    if(poster)poster(current,chosen);
    summary.textContent=current && current[3] || '';
    if(!summary.textContent && chosen){
      var next=items.find(function(p){return p[0]>point;});
      if(next)summary.textContent=tr('UP NEXT')+'   '+time(next[0])+'   '+next[2];
    }
    count.textContent=ids.length?day(point,now)+'   ·   '+(pos+1)+' / '+ids.length:tr('0 channels');
    ticks.forEach(function(tick,n){tick.textContent=time(from+n*half);});
    var first=Math.max(0,Math.min(pos-3,ids.length-7));
    rows.forEach(function(row,n){
      row.index=first+n;
      var id=ids[row.index], channel=channels[id], active=row.index===pos;
      row.el.hidden=!channel;
      if(!channel)return;
      row.el.className='schedule'+(active?' selected':'');
      row.num.textContent=channel.channelNumber;
      setLogo(row.img,channel);
      row.name.textContent=(fav.indexOf(id)>=0?'★ ':'')+channel.channelName;
      var track=row.track;
      track.textContent='';
      entries(id).forEach(function(p){
        if(p[0]>=to || p[1]<=from || p[1]<=p[0])return;
        var left=Math.max(from,p[0]),right=Math.min(to,p[1]),width=(right-left)*1352/(to-from);
        var tile=add(track,'div','');
        tile.className='tile'+(active && current===p?' focus':'')+(p[1]<=now?' past':'');
        tile.style.left=(left-from)*100/(to-from)+'%';
        tile.style.width=(right-left)*100/(to-from)+'%';
        if(p[1]>now)tile.setAttribute('data-start',p[0]);
        if(width>=88)add(tile,'small',time(p[0]));
        if(width>=52)add(tile,'span',p[2]);
      });
      if(!track.firstChild)add(track,'small',tr('No listings for this time'));
      if(now>=from && now<to){
        var line=add(track,'i','');
        line.style.left=(now-from)*100/(to-from)+'%';
      }
    });
    footer.textContent='';
    [[tr('OK Watch'),''],['← →  '+tr('Program'),''],[tr('Now'),'red'],[tr('Favorite'),'green'],
      [tr('Source'),'yellow'],[tr('List'),'blue'],[mode===1?tr('CH ±  Reorder'):tr('Back  Exit'),'']].forEach(function(x){
        add(footer,'span',x[0]).className=x[1];
      });
  }
  function open(id,filter,keepTime) {
    names=[tr('TV guide'),tr('Favorites'),tr('Recent'),'IPTV','DVB'];
    channels.forEach(function(c){if(c.category && names.indexOf(c.category)<0)names.push(c.category);});
    mode=filter<names.length?filter:0;
    ids=mode===1?fav:mode===2?recent:channels.map(function(c,i){return i;});
    if(mode>=5)ids=ids.filter(function(i){return channels[i].category===names[mode];});
    else if(mode>=3)ids=ids.filter(function(i){var c=channels[i];return mode===4?!c.iptv:(c.sources||[c]).some(function(s){return s.iptv;});});
    pos=Math.max(0,ids.indexOf(id));
    if(!keepTime){point=Date.now();from=0;}
    var opening=el.hidden;
    el.hidden=false;
    draw();
    if(opening && onVisibility)onVisibility(true);
  }
  function hide(){
    if(el.hidden)return;
    if(poster)poster(null);
    el.hidden=true;
    if(onVisibility)onVisibility(false);
  }
  function key(k) {
    if(k===461 || k===458){hide();return;}
    if(k===406){open(ids[pos],(mode+1)%names.length,true);return;}
    if(k===403){point=Date.now();draw();return;}
    if(!ids.length)return;
    if(k===13){select(ids[pos]);return;}
    if(k===404){
      var index=fav.indexOf(ids[pos]);
      if(index<0)fav.push(ids[pos]);else fav.splice(index,1);
      pos=Math.max(0,Math.min(pos,ids.length-1));
      save();
    }
    if(k===38 || k===40)pos=(pos+ids.length+k-39)%ids.length;
    if(k===37 || k===39)step(k-38);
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
        open(channels.findIndex(function(c){return old && c.channelId===old.channelId;}),mode,true);
      }
    },
    visible:function(){return !el.hidden;},hide:hide,
    refresh:function(){if(!el.hidden){point=Math.max(point,Date.now());draw();}}};
}
