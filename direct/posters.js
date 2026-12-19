var onlineArt=false;
try{onlineArt=localStorage.getItem('onlineArt')!=='off';}catch(e){}
function artworkLabel(){
  document.getElementById('artSetting').textContent=tr('Green · Send titles to Cinemeta for posters')+' · '+tr(onlineArt?'On':'Off');
}
function toggleArtwork(){
  onlineArt=!onlineArt;
  try{localStorage.setItem('onlineArt',onlineArt?'on':'off');}catch(e){}
  artworkLabel();
}
document.getElementById('artSetting').onclick=function(e){e.stopPropagation();toggleArtwork();};
document.addEventListener('languagechanged',artworkLabel);
artworkLabel();

function createPoster(el,meta){
  var key='',timer,img,serial=0,score='',requests=[];
  function renderScore(){
    if(!score)return;
    var node=document.createElement('span');
    node.textContent='★ '+score;
    meta.appendChild(node);
  }
  return function(p,channel){
    var extra=p||[];
    if(p && (!p[4] || !p[6]))(channel.sources||[]).some(function(source){
      var item=(guide[source.channelId]||[]).find(function(row){
        return (row[4]||row[6]) && row[0]<p[1] && row[1]>p[0] && row[2].toLowerCase()===p[2].toLowerCase();
      });
      if(item){extra=item;return true;}
    });
    var next=p?JSON.stringify([channel.channelId,p,extra,onlineArt]):'';
    if(key===next)return renderScore();
    key=next;
    var id=++serial;
    clearTimeout(timer);
    el.classList.remove('hasPoster');
    if(img){el.removeChild(img);img=null;}
    score=p && (p[6]||extra[6]);
    if(!p)return;
    renderScore();
    function show(url){
      LogoStore.request(url,function(src){
        if(serial!==id || !src)return;
        img=document.createElement('img');
        img.id='guidePoster';
        img.alt='';
        img.onload=function(){if(serial===id)el.classList.add('hasPoster');};
        el.appendChild(img);
        img.src=src;
      },'poster');
    }
    var url=p[4]||extra[4],name=p[2]||'',year=p[5]||extra[5];
    var title=name.replace(/\s*[-–:]?\s*\b(?:[ts]\d+\s*(?:ep?\.?\s*\d+)?|ep\.?\s*\d+)\s*$/i,'').trim();
    var series=title!==name.trim() || /series|séries/i.test(channel.channelName);
    var movie=!series && /cine|movies|hollywood|filmes/i.test(channel.channelName);
    if(!url && (!onlineArt || title.length<2 || title.length>100 || /notícias|telejornal|jornal|futebol|news|direto|desporto/i.test(title)))return;
    timer=setTimeout(function(){
      if(url)return show(url);
      var bridge=new PalmServiceBridge();
      requests.push(bridge);
      var timeout=setTimeout(function(){finish('');},18500);
      function finish(raw){
        var index=requests.indexOf(bridge);
        if(index<0)return;
        clearTimeout(timeout);
        requests.splice(index,1);
        if(serial!==id || !raw)return;
        var data;
        try{data=JSON.parse(raw);}catch(e){return;}
        if(!data.returnValue)return;
        if(!score && data.score){score=data.score;renderScore();}
        if(data.url)show(data.url);
      }
      bridge.onservicecallback=finish;
      bridge.call('luna://io.github.cristianoalves92.sintoniza.iptv/artwork',JSON.stringify({title:title,year:year,series:series,movie:movie}));
    },url?150:600);
  };
}
