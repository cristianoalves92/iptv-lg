'use strict';
// Node 0.12 on webOS 4. A single pairing session, only while the TV panel is open.
var http=require('http'), os=require('os'), crypto=require('crypto');
var url=require('url'), query=require('querystring'), fs=require('fs');
var layout=require('./layout');
var editor=fs.readFileSync(__dirname+'/editor.html','utf8');
var template=fs.readFileSync(__dirname+'/setup.html','utf8');
function address(){
  var ifaces=os.networkInterfaces(), ip;
  Object.keys(ifaces).sort().some(function(k){
    return ifaces[k].some(function(a){
      if(a.family==='IPv4' && !a.internal && /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(a.address)){
        ip=a.address;return true;
      }
    });
  });
  return ip;
}
function safe(s){
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function endpoint(value){
  if(typeof value!=='string' || value.length>4096 || !/^https?:\/\//i.test(value) || /[\s\\]/.test(value))throw Error();
  var u=url.parse(value);
  if(!u.hostname || u.auth || /^(localhost|127\.|0\.|::1|169\.254\.)/i.test(u.hostname))throw Error();
  return value;
}
function changes(d,old){
  var out=[];
  ['m3u','xtream'].forEach(function(kind){
    var action=d[kind+'Action'], prev=old.filter(function(s){return kind==='m3u'?s.m3u:s.server;})[0];
    if(action==='keep'){if(prev)out.push(prev);return;}
    if(action==='remove')return;
    if(action!=='replace')throw Error();
    var s={id:prev?prev.id:(kind==='m3u'?'xteve':'xtream')};
    if(kind==='m3u')s.m3u=endpoint(d.m3u);
    else{
      s.server=endpoint(d.server);
      if(/[?#]/.test(s.server)||typeof d.username!=='string'||!d.username||typeof d.password!=='string'||!d.password)throw Error();
      s.username=d.username;s.password=d.password;s.format=d.format==='ts'?'ts':'m3u8';
    }
    var xml=d[kind+'Xml'];
    if(xml)s.xml=endpoint(xml);
    out.push(s);
  });
  if(!out.length)throw Error();
  return out;
}
module.exports=function(service,getSources,save){
  var active;
  function stop(){
    var s=active;
    if(!s)return;
    active=null;
    clearTimeout(s.timer);
    s.server.close();
    s.sockets.slice().forEach(function(socket){socket.destroy();});
  }
  function page(s,req,res){
    var nonce=crypto.randomBytes(18).toString('base64');
    function send(code,title,body){
      if(res.finished)return;
      res.writeHead(code,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Connection':'close',
        'Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'"});
      res.end(template.replace('TITLE',title).replace('BODY',function(){return body;}));
    }
    function login(error){
      send(error?403:200,'Ligar à televisão','<p>Introduz o código de seis dígitos que aparece no Sintoniza.</p>'+
        (error?'<p role="alert">Código incorreto. Tenta novamente.</p>':'')+
        '<form method="post" action="/pair" autocomplete="off"><label>Código da TV<input name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autofocus></label><button>Continuar</button></form>');
    }
    function form(error){
      var sources=getSources();
      function group(k,label,fields){
        var prev=sources.filter(function(x){return k==='m3u'?x.m3u:x.server;})[0];
        return '<fieldset><legend>'+label+'</legend><p>'+(prev?'Ativo · '+safe(url.parse(prev.m3u||prev.server).host):'Sem configuração')+'</p>'+
        '<label>Ação<select name="'+k+'Action"><option value="keep">Manter como está</option><option value="replace">'+(prev?'Substituir':'Adicionar')+'</option>'+
        (prev?'<option value="remove">Remover</option>':'')+'</select></label><div>'+fields+
        '<label>URL XMLTV · opcional<input type="url" name="'+k+'Xml" placeholder="Detetar automaticamente"></label></div></fieldset>';
      }
      var ui=editor.replace('TOKEN',s.token).replace('NONCE',nonce).replace('CATALOG',function(){
        return JSON.stringify(s.catalog).replace(/</g,'\\u003c');
      });
      send(200,'Fontes IPTV',ui+'<div id="provider">'+(error?'<p role="alert">'+safe(error)+'</p>':'')+
        '<p>Os canais DVB mantêm-se. Os campos em branco não mostram os dados que já estão guardados.</p>'+
        '<form method="post" action="/save" autocomplete="off"><input type="hidden" name="token" value="'+s.token+'">'+
        group('m3u','Lista M3U','<label>URL da lista<input type="url" name="m3u" placeholder="http://servidor/lista.m3u"></label>')+
        group('xtream','Xtream Codes','<label>Servidor<input type="url" name="server" placeholder="https://servidor:porta"></label><label>Utilizador<input name="username"></label><label>Palavra-passe<input name="password" type="password" autocomplete="new-password"></label><label>Formato<select name="format"><option value="m3u8">HLS</option><option value="ts">MPEG-TS</option></select></label>')+
        '<p>Seleciona Adicionar ou Substituir para editar. Mantém o menu da TV aberto até terminar. A validação pode demorar um minuto.</p><button>Guardar e atualizar</button></form></div>');
    }
    if(s!==active || req.headers.host!==s.host || Date.now()>s.until)return send(403,'Sessão expirada','');
    if(req.method==='GET' && req.url==='/')return login(false);
    if(req.method!=='POST'||req.headers.origin!=='http://'+s.host||
      !/^application\/x-www-form-urlencoded/.test(req.headers['content-type']||'') ||
      !(+req.headers['content-length']>0 && +req.headers['content-length']<1048576))return send(403,'Pedido inválido','');
    var body='';
    req.on('data',function(chunk){body+=chunk;});
    req.on('end',function(){
      if(active!==s || Date.now()>s.until)return;
      var d=query.parse(body);
      if(req.url==='/pair'){
        if(!s.pin)return send(403,'Sessão já ligada','Reabre o menu na TV para obter outro código.');
        if(s.pin!==d.pin){
          if(++s.errors>=5){s.pin=null;s.state='blocked';return send(403,'Código bloqueado','Reabre o menu na televisão.');}
          return login(true);
        }
        s.pin=null;s.token=crypto.randomBytes(24).toString('hex');s.state='paired';
        return form();
      }
      if(req.url==='/layout' && s.token && d.token===s.token && s.state==='paired'){
        try{layout.save(s.catalog,d.layout,endpoint);}
        catch(e){return send(400,'Grelha inválida','<p>Verifica os números, os endereços e os canais visíveis. A grelha anterior foi mantida.</p>');}
        s.token=null;s.state='layout';
        return send(200,'Grelha guardada','<p>A televisão vai aplicar as alterações. Podes fechar esta janela.</p>');
      }
      if(req.url!=='/save'||!s.token||d.token!==s.token||s.state!=='paired')return send(403,'Sessão inválida','');
      var proposed;
      try{proposed=changes(d,getSources());}catch(e){return form('Verifica os endereços e as credenciais. Mantém pelo menos uma fonte.');}
      s.state='saving';
      save(proposed,function(){return s===active;},function(error,count){
        if(s!==active)return;
        if(error){s.state='paired';return form(error);}
        s.token=null;s.state='saved';
        send(200,'Fontes guardadas','<p>'+count+' canais IPTV. A televisão vai atualizar a grelha. Podes fechar esta janela.</p>');
      });
    });
  }
  service.register('setup',function(m){
    if(m.sender!=='com.cristiano.sintoniza.direct')return m.respond({returnValue:false});
    var cmd=m.payload.command;
    if(cmd==='close'){stop();return m.respond({returnValue:true});}
    function status(){
      var s=active;
      m.respond(s?{returnValue:true,address:'http://'+s.host,pin:s.pin,state:s.state,until:s.until}:{returnValue:false});
    }
    if(cmd!=='open')return status();
    stop();
    var ip=address();
    if(!ip)return status();
    var s=active={catalog:m.payload.catalog||[],state:'waiting',pin:String(100000+crypto.randomBytes(4).readUInt32BE(0)%900000),errors:0,until:Date.now()+600000,sockets:[]};
    var server=s.server=http.createServer(function(req,res){page(s,req,res);});
    server.on('connection',function(socket){
      s.sockets.push(socket);
      socket.on('close',function(){var i=s.sockets.indexOf(socket);if(i>=0)s.sockets.splice(i,1);});
    });
    server.on('error',function(){if(active===s){active=null;if(!s.host)status();}});
    server.listen(8787,ip,function(){
      if(active!==s)return;
      s.host=ip+':8787';s.timer=setTimeout(stop,600000);status();
    });
  });
};
