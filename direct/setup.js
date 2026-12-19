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
        text.textContent=tr('Connection unavailable or expired. Check your network and reopen this menu.');
        return;
      }
      if(d.state==='saved'||d.state==='layout'){
        text.textContent=d.state==='layout'?tr('Lineup saved. Applying…'):tr('Sources saved. Updating channels…');
        document.dispatchEvent(new Event('sourcesupdated'));
        send('close');
        timer=setTimeout(close,2500);
        return;
      }
      if(d.state==='waiting'){
        text.textContent=tr('Open this address in a browser on the same network.');
        address.textContent=d.address;
        label.textContent=tr('Pairing code · ')+Math.max(1,Math.ceil((d.until-Date.now())/60000))+' min';
        code.textContent=d.pin;
      }else{
        text.textContent=d.state==='saving'?tr('Checking channels and listings…'):tr('Connected. Organize channels or set up sources in your browser.');
        label.textContent=tr('Keep this menu open until you finish.');
      }
      timer=setTimeout(function(){send('status');},2000);
    };
    if(command!=='close')timer=setTimeout(function(){
      text.textContent=tr('No response. Close this menu and try again.');
      code.textContent=address.textContent=label.textContent='';
    },12000);
    b.call('luna://io.github.cristianoalves92.sintoniza.iptv/setup',JSON.stringify({command:command,catalog:command==='open'?Lineup.catalog():undefined}));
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
    serial++;el.hidden=false;text.textContent=tr('Starting local setup…');send('open');
  }};
}
