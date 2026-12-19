const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const install=require('../iptv-service/logos')
const root=fs.mkdtempSync(path.join(os.tmpdir(),'logo-test-'))
const logo=fs.readFileSync('direct/icon.png')
let requests=0,handler
const register=load=>install({register(_,fn){handler=fn}},root,load)
const read=(url,sender='io.github.cristianoalves92.sintoniza')=>new Promise(respond=>handler({sender,payload:{url},respond}))
;(async()=>{
  const url='https://example.test/one.png'
  register((_,cb)=>{requests++;setImmediate(()=>cb(logo))})
  const [first,second]=await Promise.all([read(url),read(url)])
  assert.equal(first.src,second.src)
  assert.ok(first.src.startsWith('data:image/png;base64,'))
  assert.equal(requests,1)
  register((_,cb)=>{requests++;cb(null)})
  assert.equal((await read(url)).src,first.src)
  assert.equal(requests,1)
  const file=path.join(root,fs.readdirSync(root)[0])
  fs.utimesSync(file,0,0)
  assert.equal((await read(url)).src,first.src)
  assert.equal(requests,2)
  assert.equal((await read(url,'other')).returnValue,false)
  assert.equal((await read(url+'?new')).returnValue,false)
  register((_,cb)=>cb(Buffer.from('<html>error</html>')))
  assert.equal((await read(url+'2')).returnValue,false)
  assert.equal(fs.readdirSync(root).length,1)
  console.log('Logo persistence, coalescing, offline fallback, invalid images and source changes OK')
})().finally(()=>fs.rmSync(root,{recursive:true}))

const vm=require('node:vm')
const store=new Map()
const localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
function session(){
  const env={localStorage,channelLogo:c=>c.logo||'icon.png'}
  vm.runInNewContext(fs.readFileSync('direct/logos.js','utf8'),env)
  return env
}
const first=session(), channel={channelId:'dvb1',channelName:'One',logo:'https://example.test/secret'}
const src='data:image/png;base64,'+logo.toString('base64')
first.LogoStore.request=(url,callback)=>callback(src)
first.setLogo({dataset:{}},channel)
const reopened=session(),node={dataset:{}}
reopened.setLogo(node,{channelId:'dvb1',channelName:'One'})
assert.equal(node.src,src)
reopened.LogoStore.request=(url,callback)=>callback(null)
reopened.setLogo(node,channel)
assert.equal(node.src,src)
assert.ok(!JSON.stringify([...store]).includes('secret'))
console.log('First paint before IPTV and offline logo recovery OK')
const missing={dataset:{}}
reopened.setLogo(missing,{channelId:'dvb2',channelName:'Two'})
assert.equal(missing.hidden,false)
assert.equal(missing.src,'icon.png')
const topLogo={dataset:{}}
reopened.setLogo(topLogo,{channelId:'dvb2',channelName:'Two'},true)
assert.equal(topLogo.hidden,true)
assert.equal(topLogo.src,undefined)
