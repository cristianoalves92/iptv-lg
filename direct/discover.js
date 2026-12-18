// No tuned stations or programme data are distributed in the package.
var savedChannels=[], guide={};
function discoverChannels(done){
  var completed=false, bridge;
  var timer=setTimeout(function(){finish([]);},4500);
  function finish(rows){
    if(completed)return;
    completed=true;
    clearTimeout(timer);
    var seen=Object.create(null);
    if(Array.isArray(rows))rows.forEach(function(row){
      if(!row || !row.channelId || seen[row.channelId] || !row.channelName)return;
      seen[row.channelId]=true;
      savedChannels.push({channelId:String(row.channelId),channelName:String(row.channelName),
        channelNumber:String(row.channelNumber || savedChannels.length+1)});
    });
    done();
  }
  function query(){
    if(completed)return;
    try{
      bridge=new PalmServiceBridge();
      bridge.onservicecallback=function(raw){
        var response;
        try{response=JSON.parse(raw);}catch(e){return finish([]);}
        finish(response.returnValue && response.channelList);
      };
      bridge.call('luna://com.webos.service.apiadapter/tv/getChannelList','{}');
    }catch(e){finish([]);}
  }
  // The optional Homebrew helper supplies a local snapshot on restricted TVs.
  var request=new XMLHttpRequest();
  request.open('GET','stations.json?t='+Date.now());
  request.timeout=1000;
  request.onerror=request.ontimeout=query;
  request.onload=function(){
    var rows;
    try{rows=JSON.parse(request.responseText);}catch(e){}
    if(Array.isArray(rows)&&rows.length)finish(rows);else query();
  };
  request.send();
}
