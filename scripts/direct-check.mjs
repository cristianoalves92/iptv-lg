import tvHost from './device.cjs'
const targets=await (await fetch(`http://${tvHost}:9998/json/list`)).json()
const target=targets.find(t=>t.url.includes('com.cristiano.sintoniza.direct'))
if(!target)throw Error('TV is not running')
const ws=new WebSocket(target.webSocketDebuggerUrl)
ws.onopen=()=>ws.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:process.argv[2],returnByValue:true}}))
ws.onmessage=e=>{if(JSON.parse(e.data).id){console.log(e.data.slice(0,600));ws.close()}}
