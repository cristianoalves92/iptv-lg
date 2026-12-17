const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8')
eval(read('direct/channels.js'));eval(read('direct/guide.js'))
const data=savedChannels.map(c=>{
 const ext=c.channelNumber==='180'?'jpg':'png'
 return [c.channelNumber,c.channelName,guide[c.channelId]||[],'data:image/'+(ext==='jpg'?'jpeg':'png')+';base64,'+fs.readFileSync('direct/logos/'+c.channelNumber+'.'+ext,'base64')]
})
fs.writeFileSync('prototype/Sintoniza.html',read('prototype/layout.html').replaceAll('LAKE','data:image/jpeg;base64,'+fs.readFileSync('prototype/lake.jpg','base64')).replace('DATASET',()=>JSON.stringify(data).replace(/</g,'\\u003c')))
