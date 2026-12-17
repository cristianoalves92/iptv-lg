function createSetup(){
  'use strict';
  var el=document.getElementById('setup'), text=document.getElementById('setupText');
  var address=document.getElementById('setupAddress'), code=document.getElementById('setupCode');
  var label=document.getElementById('pinLabel'), timer,serial=0,requests=[];
  function send(command){
    var id=serial, b=new PalmServiceBridge();
    requests.push(b);
    b.onservicecallback=function(raw){
      var idx=requests.indexOf(b);
      if(idx>=0)requests.splice(idx,1);
      if(command==='close' || id!==serial || el.hidden)return;
      clearTimeout(timer);
      var d=JSON.parse(raw);
      address.textContent='';
      code.textContent='';
      label.textContent='';
      if(!d.returnValue || d.state==='blocked'){
        text.textContent='Ligação indisponível ou expirada. Verifica a rede e reabre este menu.';
        return;
      }
      if(d.state==='saved'||d.state==='layout'){
        text.textContent=d.state==='layout'?'Grelha guardada. A aplicar…':'Fontes guardadas. A atualizar a grelha…';
        document.dispatchEvent(new Event('sourcesupdated'));
        send('close');
        timer=setTimeout(close,2500);
        return;
      }
      if(d.state==='waiting'){
        text.textContent='No PC ligado à mesma rede, abre este endereço no navegador.';
        address.textContent=d.address;
        label.textContent='Código de ligação · '+Math.max(1,Math.ceil((d.until-Date.now())/60000))+' min';
        code.textContent=d.pin;
      }else{
        text.textContent=d.state==='saving'?'A validar os canais e a programação…':'PC ligado. Organiza os canais ou configura as fontes.';
        label.textContent='Mantém este menu aberto até terminar.';
      }
      timer=setTimeout(function(){send('status');},2000);
    };
    if(command!=='close')timer=setTimeout(function(){
      text.textContent='Sem resposta. Fecha o menu e tenta novamente.';
      code.textContent=address.textContent=label.textContent='';
    },12000);
    b.call('luna://com.cristiano.sintoniza.direct.iptv/setup',JSON.stringify({command:command,catalog:command==='open'?Lineup.catalog():undefined}));
  }
  function close(){
    if(el.hidden)return;
    serial++;clearTimeout(timer);
    el.hidden=true;
    code.textContent=address.textContent=label.textContent='';
    send('close');
  }
  document.getElementById('closeSetup').onclick=function(e){e.stopPropagation();close();};
  return {visible:function(){return !el.hidden;},close:close,open:function(){
    serial++;el.hidden=false;text.textContent='A abrir a ligação local…';send('open');
  }};
}
