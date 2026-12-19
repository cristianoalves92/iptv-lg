'use strict';
// Node 0.12 on webOS 4. A single pairing session, only while the TV panel is open.
var http=require('http'), os=require('os'), crypto=require('crypto');
var url=require('url'), query=require('querystring'), fs=require('fs');
var pt=require('./pt-PT.json');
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
    var language=s.language || (/^pt/i.test(req.headers['accept-language']||'')?'pt-PT':'en');
    function t(key){return language==='pt-PT' && Object.prototype.hasOwnProperty.call(pt,key)?pt[key]:key;}
    function localize(text){
      return text.replace(/\{\{([^{}]+)\}\}/g,function(_,key){return t(key);});
    }
    var nonce=crypto.randomBytes(18).toString('base64');
    function send(code,title,body){
      if(res.finished)return;
      res.writeHead(code,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Connection':'close',
        'Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff',
        'Content-Security-Policy':"default-src 'none'; connect-src https://iptv-org.github.io; img-src https:; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'"});
      res.end(localize(template).replace('lang="en"','lang="'+language+'"').replace('TITLE',t(title)).replace('BODY',function(){return body;}));
    }
    function login(error){
      send(error?403:200,t('Connect to TV'),'<p>'+t('Enter the six-digit code shown on your TV.')+'</p>'+
        (error?'<p role="alert">'+t('Incorrect code. Try again.')+'</p>':'')+
        '<form method="post" action="/pair" autocomplete="off"><label>'+t('TV code')+'<input name="pin" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autofocus></label><label>'+t('Language')+'<select name="language"><option value="en">English</option><option value="pt-PT" '+(language==='pt-PT'?'selected':'')+'>Português (Portugal)</option></select></label><button>' +t('Continue')+'</button></form>');
    }
    function form(error){
      var sources=getSources();
      function group(k,label,fields){
        var prev=sources.filter(function(x){return k==='m3u'?x.m3u:x.server;})[0];
        return '<fieldset><legend>'+label+'</legend><p>'+(prev?t('Active')+' · '+safe(url.parse(prev.m3u||prev.server).host):t('Not configured'))+'</p>'+
        '<label>'+t('Action')+'<select name="'+k+'Action"><option value="keep">'+t('Keep current settings')+'</option><option value="replace">'+(prev?t('Replace'):t('Add'))+'</option>'+
        (prev?'<option value="remove">'+t('Remove')+'</option>':'')+'</select></label><div>'+fields+
        '<label>'+t('XMLTV URL · optional')+'<input type="url" name="'+k+'Xml" placeholder="'+t('Detect automatically')+'"></label></div></fieldset>';
      }
      var ui=localize(editor).replace('TOKEN',s.token).replace('NONCE',nonce).replace('CATALOG',function(){
        return JSON.stringify(s.catalog).replace(/</g,'\\u003c');
      });
      send(200,t('IPTV sources'),ui+'<div id="provider">'+(error?'<p role="alert">'+safe(t(error))+'</p>':'')+
        '<p>'+t('DVB channels are preserved. Saved credentials are never displayed here.')+'</p>'+
        '<form method="post" action="/save" autocomplete="off"><input type="hidden" name="token" value="'+s.token+'">'+
        group('m3u',t('M3U playlist'),'<label>'+t('Playlist URL')+'<input type="url" name="m3u" placeholder="http://server/playlist.m3u"></label>')+
        group('xtream','Xtream Codes','<label>'+t('Server')+'<input type="url" name="server" placeholder="https://server:port"></label><label>'+t('Username')+'<input name="username"></label><label>'+t('Password')+'<input name="password" type="password" autocomplete="new-password"></label><label>'+t('Format')+'<select name="format"><option value="m3u8">HLS</option><option value="ts">MPEG-TS</option></select></label>')+
        '<p>'+t('Choose Add or Replace to edit. Keep the TV menu open. Validation may take a minute.')+'</p><button>'+t('Save and refresh')+'</button></form></div>');
    }
    if(s!==active || req.headers.host!==s.host || Date.now()>s.until)return send(403,t('Session expired'),'');
    if(req.method==='GET' && req.url==='/')return login(false);
    if(req.method!=='POST'||req.headers.origin!=='http://'+s.host||
      !/^application\/x-www-form-urlencoded/.test(req.headers['content-type']||'') ||
      !(+req.headers['content-length']>0 && +req.headers['content-length']<1048576))return send(403,t('Invalid request'),'');
    var body='';
    req.on('data',function(chunk){body+=chunk;});
    req.on('end',function(){
      if(active!==s || Date.now()>s.until)return;
      var d=query.parse(body);
      if(req.url==='/pair'){
        language=s.language=d.language==='pt-PT'?'pt-PT':'en';
        if(!s.pin)return send(403,t('Already connected'),t('Reopen the TV menu to get a new code.'));
        if(s.pin!==d.pin){
          if(++s.errors>=5){s.pin=null;s.state='blocked';return send(403,t('Code locked'),t('Reopen the menu on your TV.'));}
          return login(true);
        }
        s.pin=null;s.token=crypto.randomBytes(24).toString('hex');s.state='paired';
        return form();
      }
      if(req.url==='/layout' && s.token && d.token===s.token && s.state==='paired'){
        try{layout.save(s.catalog,d.layout,endpoint);}
        catch(e){return send(400,t('Invalid lineup'),'<p>'+t('Check numbers, URLs and visible channels. Your previous lineup is unchanged.')+'</p>');}
        s.token=null;s.state='layout';
        return send(200,t('Lineup saved'),'<p>'+t('Your TV will apply the changes. You can close this window.')+'</p>');
      }
      if(req.url!=='/save'||!s.token||d.token!==s.token||s.state!=='paired')return send(403,t('Invalid session'),'');
      var proposed;
      try{proposed=changes(d,getSources());}catch(e){return form(t('Check URLs and credentials. Keep at least one source.'));}
      s.state='saving';
      save(proposed,function(){return s===active;},function(error,count){
        if(s!==active)return;
        if(error){s.state='paired';return form(error);}
        s.token=null;s.state='saved';
        send(200,t('Sources saved'),'<p>'+count+''+t(' IPTV channels. Your TV will refresh the lineup. You can close this window.')+'</p>');
      });
    });
  }
  service.register('setup',function(m){
    if(m.sender!=='io.github.cristianoalves92.sintoniza')return m.respond({returnValue:false});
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
