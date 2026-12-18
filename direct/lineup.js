var Lineup = (function(){
  'use strict';
  var slots = {
    'tvi internacional':13,'conta lá':18,'sport tv 1':20,'sport tv 2':21,
    'sport tv 3':22,'sport tv 4':23,'sport tv 5':24,'sport tv 6':25,
    'sport tv nba':26,'benfica tv':27,'da zone 1':28,'da zone 2':32,
    'da zone 3':33,'da zone 4':35,'da zone 5':36,'pfc nfl':37,
    'sport tv':38,'ppv 1':39,'nba':40,'motorvision':42,'motors tv':43,
    'mondotoro tv':44,'fast fun box':45,'baby tv':55,'nick jr':56,
    'lolly kids':59,'biggs panda':61,'tv cine top':70,'tv cine edition':71,
    'tv cine emotion':72,'tv cine action':73,'nos studios':74,
    'bbc entertainment':75,'afro music':106,'mcm pop':108,'mezzo':110,
    'love nature':127,'crime & investigation':133,'caca vision':141,
    'caca e pesca':142,'globo news':156,'n/a':205
  };
  var ranges=[
    [1,18,'General and news'],[19,49,'Sports'],[50,69,'Kids'],
    [70,103,'Movies and series'],[104,118,'Music'],[119,149,'Documentaries and lifestyle'],
    [150,173,'World news'],[174,199,'International'],[200,999,'Other']
  ];
  var catalog=[];
  function area(c){
    var name=c.channelName.toLowerCase(), n=c.iptv?slots[name]:Number(c.channelNumber);
    if(!n){
      if(/sport|futebol|dazn|liga|tennis|nba|racing/.test(name))n=20;
      else if(/kids|junior|baby|cartoon|panda/.test(name))n=50;
      else if(/cine|film|movie|series/.test(name))n=70;
      else if(/music|mtv|hits/.test(name))n=104;
      else if(/nature|wild|document|travel/.test(name))n=119;
      else if(/news|notícias/.test(name))n=150;
    }
    return ranges.find(function(r){return n>=r[0]&&n<=r[1];}) || ranges[8];
  }
  function apply(groups,config){
    var used=Object.create(null), remembered={}, previous={};
    try{previous=JSON.parse(localStorage.getItem('autoNumbers')||'{}');}catch(e){}
    function reserve(c,n){
      if(c.number || n%1 || !(n>0 && n<=99999) || used[n])return;
      used[n]=true;c.number=+n;
    }
    var rows=groups.map(function(c){
      var key=c.iptv?'ip:'+ChannelSources.identity(c.sources[0]):'tv:'+c.channelId;
      return {c:c,key:key,area:area(c),pref:config[key]||{}};
    });
    rows.forEach(function(r){reserve(r,r.pref.number);});
    rows.forEach(function(r){if(!r.c.iptv)reserve(r,r.c.channelNumber);});
    rows.forEach(function(r){if(r.c.iptv)reserve(r,previous[r.key]);});
    rows.forEach(function(r){if(r.c.iptv)reserve(r,slots[r.c.channelName.toLowerCase()]);});
    rows.forEach(function(r){if(r.c.iptv && +r.c.channelNumber<1000)reserve(r,Number(r.c.channelNumber));});
    catalog=[];
    rows.forEach(function(r){
      var c=r.c,p=r.pref,n;
      for(n=r.area[0];!r.number && n<=r.area[1];n++)reserve(r,n);
      for(n=213;!r.number;n++)reserve(r,n);
      if(c.iptv && !p.number)remembered[r.key]=r.number;
      c.originalNumber=c.channelNumber;
      c.channelNumber=String(r.number);
      c.category=p.category||r.area[2];
      c.customLogo=p.logo||'';
      c.lineupKey=r.key;
      var original=c.channelName;
      c.channelName=p.name||original;
      c.hidden=!!p.hidden;
      var preferred=c.sources.findIndex(function(s){return s.channelId===p.primary;});
      var options=c.sources.map(function(s){
        return {id:s.channelId,label:s.iptv?'IPTV '+s.channelNumber+' · '+s.channelName:'DVB · '+s.channelName};
      });
      if(preferred>0)c.sources.unshift(c.sources.splice(preferred,1)[0]);
      catalog.push({key:r.key,number:r.number,name:c.channelName,original:original,category:c.category,
        hidden:c.hidden,logo:c.customLogo,primary:preferred>=0?p.primary:'',options:options});
    });
    try{localStorage.setItem('autoNumbers',JSON.stringify(Object.assign(previous,remembered)));}catch(e){}
    catalog.sort(function(a,b){return a.number-b.number;});
    var visible=groups.filter(function(c){return !c.hidden;});
    return (visible.length?visible:groups).sort(function(a,b){return a.channelNumber-b.channelNumber;});
  }
  return {apply:apply,catalog:function(){return catalog;}};
}());
