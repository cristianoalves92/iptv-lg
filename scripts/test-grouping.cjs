const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const ctx={localStorage:{getItem(k){return this[k]},setItem(k,v){this[k]=v}}}
for(const name of ['sources','lineup'])vm.runInNewContext(fs.readFileSync('direct/'+name+'.js','utf8'),ctx)
const {ChannelSources,Lineup}=ctx
const dvb=[{channelId:'a',channelName:'Atlas HD',channelNumber:'1'}]
const streams=['Atlas Full HD','Vista HD','Vista Full HD'].map((channelName,i)=>({channelName,channelId:'ip'+i,channelNumber:String(i+1),iptv:true}))
const build=layout=>Lineup.apply(ChannelSources.group(dvb,streams),layout)
let list=build({})
assert.equal(list.length,2)
assert.deepEqual(Array.from(list[0].sources,c=>c.channelId),['a','ip0'])
assert.equal(list[1].sources[0].channelId,'ip2')
let rows=JSON.parse(JSON.stringify(Lineup.catalog()))
rows[0].primary='ip0'
rows[0].number=9
rows[0].logo='https://example.test/atlas.png'
const {prepare}=require('../iptv-service/layout')
list=build(prepare(Lineup.catalog(),rows,{},x=>x))
assert.equal(list[1].sources[0].channelId,'ip0')
assert.equal(list[1].customLogo,rows[0].logo)
rows[0].number=rows[1].number
assert.throws(()=>prepare(Lineup.catalog(),rows,{},x=>x))
console.log('Channel grouping, quality, primary source, logo and numbering OK')
