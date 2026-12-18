const assert=require('node:assert/strict'), vm=require('node:vm')
const handlers={}, calls=[], timers=new Map(), intervals={}
let now=100000, booted=0
const document={hidden:false,getElementById:()=>({}),dispatchEvent(){},
  addEventListener:(name,fn)=>handlers[name]=fn}
const window={addEventListener:document.addEventListener}
const context={document,window,Date:{now:()=>now},savedChannels:[],guide:{},
  Event:class {},CustomEvent:class {},Lineup:{apply:x=>x},ChannelSources:{group:(_,x)=>x},
  setTimeout(fn,delay){timers.set(fn,delay);return fn},clearTimeout:fn=>timers.delete(fn),
  setInterval(fn,delay){intervals[delay]=fn},
  PalmServiceBridge:class {call(url,payload){calls.push([JSON.parse(payload),this.onservicecallback])}}}
vm.runInNewContext(require('fs').readFileSync('direct/iptv.js','utf8'),context)
function receive(force,partial=false){
  const [request,callback]=calls.shift()
  assert.equal(request.force,force)
  callback(JSON.stringify({returnValue:true,stamp:now,total:1,partial,channels:[{channelId:'a',iptv:true,sources:[]}],events:{}}))
}
window.startIPTV(()=>booted++)
receive(false)
assert.equal(booted,1)
receive(true,true)
assert.equal(context.savedChannels.length,1)
const retry=[...timers].find(([,delay])=>delay===10000)
assert.ok(retry)
retry[0]()
receive(true)
document.hidden=true
handlers.visibilitychange()
intervals[10800000]()
assert.equal(calls.length,0)
document.hidden=false
handlers.visibilitychange()
receive(true)
now+=60000
intervals[10000]()
receive(true)
assert.equal(calls.length,0)
assert.equal(booted,1)
console.log('IPTV ao abrir, repetir após falha, retomar e sair de suspensão OK')
