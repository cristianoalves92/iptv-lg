"use strict";
var fs=require("fs"), raw="";
process.stdin.on("data",function(chunk){raw+=chunk;});
process.stdin.on("end",function(){
  var response=JSON.parse(raw);
  if(!response.returnValue || !Array.isArray(response.channelList))process.exit(1);
  var channels=response.channelList.filter(function(c){return c.channelId && c.channelName;}).map(function(c){
    return {channelId:String(c.channelId),channelName:String(c.channelName),channelNumber:String(c.channelNumber)};
  });
  fs.writeFileSync("stations.tmp",JSON.stringify(channels),{mode:420});
  fs.renameSync("stations.tmp","stations.json");
});
