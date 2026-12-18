// Synthetic IDs for offline tests. No export from a television is needed.
module.exports=Object.entries({1:'RTP1 HD',2:'RTP 2 HD',3:'SIC HD',4:'TVI',5:'SIC N',19:'SPORTV+ HD',131:'TVI Reality',174:'RTP Madeira'})
  .map(([channelNumber,channelName])=>({channelNumber,channelName,channelId:'test-'+channelNumber}))
