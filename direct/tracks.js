function createTracks(call) {
  'use strict';
  var panel=document.getElementById('tracks'), generation=0, selected=0, options=[], busy=false;
  var broadcast, channel, notice;
  function close(){
    generation++;
    panel.hidden=true;
    busy=false;
  }
  function add(tag,text){
    var el=document.createElement(tag);
    el.textContent=text;
    panel.appendChild(el);
    return el;
  }
  function focus(i){
    if (!options.length) return;
    selected=(i+options.length)%options.length;
    options.forEach(function(o,j){o.node.className=j===selected?'active':'';});
    var button=options[selected].node;
    if(button.offsetTop<panel.scrollTop || button.offsetTop+button.offsetHeight>panel.scrollTop+panel.clientHeight)
      button.scrollIntoView(false);
  }
  function option(label,active,type,id){
    var n=options.length, node=add('button',label);
    if(active) {
      var mark=document.createElement('span');
      mark.textContent='✓';
      node.appendChild(mark);
    }
    options.push({node:node,type:type,id:id,active:active});
    node.onmousemove=function(){if(!busy)focus(n);};
    node.onclick=function(){if(!busy){focus(n);choose();}};
  }
  function choose(){
    var item=options[selected], token=generation;
    if(!item || busy || item.active) return;
    busy=true;
    notice.textContent='A aplicar…';
    function done(d){
      if(token!==generation)return;
      if(!d.returnValue){busy=false;notice.textContent='A TV recusou a seleção. Tenta novamente.';return;}
      setTimeout(function(){if(token===generation)read(item);},450);
    }
    if(item.type==='audio') call('utp.channel/setAudioLanguage',{broadcastId:broadcast,audioLanguageId:item.id},done);
    else if(item.id===null) call('settingsservice/setSystemSettings',{category:'caption',settings:{captionEnable:'off'}},done);
    else call('utp.subtitle/setSubtitle',{broadcastId:broadcast,subtitleId:item.id},done);
  }
  function read(expected){
    var token=++generation, audio, subs;
    busy=true;
    function draw(){
      if(token!==generation || !audio || !subs)return;
      busy=false;
      options=[];
      panel.textContent='';
      add('header',channel.channelNumber+'　'+channel.channelName);
      add('h2','Áudio e legendas');
      add('label','IDIOMA DO ÁUDIO');
      var voices=audio.audioLanguageList||[], captions=subs.subtitle||[];
      voices.forEach(function(a,i){
        var name=a.translatedAudioLanguageName||a.audioLanguageName;
        if(!name || /^(audio|und|uad)$/i.test(name))name='Faixa '+(i+1);
        option(name+(a.visualImpaired?' · Audiodescrição':''),a.audioLanguageId===audio.currentAudioLanguageId,'audio',a.audioLanguageId);
      });
      if(!voices.length)add('p','Áudio indisponível');
      add('label','LEGENDAS');
      if(!subs.returnValue)add('p','Não foi possível consultar as legendas.');
      else if(!captions.length)add('p','Esta emissão não anuncia legendas selecionáveis.');
      else {
        option('Desativadas',subs.currentSubtitleId==null,'sub',null);
        captions.forEach(function(s){
          var name=s.translatedSubtitleLanguage||s.subtitleLanguage||'Legendas';
          option(name+(s.isTeletext?' · Teletexto':' · DVB')+(s.isHearingImpaired?' · Acessibilidade':''),s.subtitleId===subs.currentSubtitleId,'sub',s.subtitleId);
        });
        add('p','A seleção altera a definição de legendas da TV.');
      }
      notice=add('footer','↑ ↓ Escolher　 OK Aplicar　 Voltar Fechar');
      if(expected && !options.some(function(o){return o.active && o.type===expected.type && o.id===expected.id;}))
        notice.textContent='A TV ainda não confirmou a seleção.';
      focus(Math.min(selected,options.length-1));
    }
    call('utp.channel/getAudioLanguageList',{broadcastId:broadcast},function(d){audio=d;draw();});
    call('utp.subtitle/getSubtitleList',{broadcastId:broadcast},function(d){subs=d;draw();});
  }
  return {
    close:close,
    visible:function(){return !panel.hidden;},
    open:function(id,c){
      broadcast=id;channel=c;selected=0;
      panel.textContent='A consultar a emissão…';
      panel.hidden=false;
      read();
    },
    key:function(k){
      if(k===461 || k===404)close();
      else if(!busy && (k===38 || k===40))focus(selected+k-39);
      else if(k===13)choose();
    }
  };
}
