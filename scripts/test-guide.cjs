const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
function node(tag){
  return {tag,style:{},children:[],appendChild(child){this.children.push(child)},
    setAttribute(k,v){this[k]=v},set textContent(text){this.children=[];this.text=text}}
}
const panel=node('section'),minute=60000,now=Date.UTC(2026,1,1,18)
const show=(a,b,title)=>[now+a*minute,now+b*minute,title]
const guide={a:[show(-10,1,'Live'),show(1,4,'Short'),show(4,240,'Long'),show(1440,1480,'Tomorrow')],
  b:[show(-10,2,'First'),show(2,40,'Second')]}
const context={document:{createElement:node,getElementById:()=>panel},setLogo(){},guide,tr:s=>s}
vm.runInNewContext('Date.now=()=>'+now+';\n'+fs.readFileSync('direct/grid.js','utf8'),context)
const tuned=[],channels=['a','b','c'].map(channelId=>({channelId,channelName:channelId}))
const grid=context.createGrid(channels,id=>tuned.push(id))
const title=()=>panel.children.find(c=>c.tag==='h2').text
grid.open(0,0)
assert.equal(title(),'Live')
grid.key(39);assert.equal(title(),'Short')
grid.key(39);assert.equal(title(),'Long')
grid.key(40);assert.equal(title(),'Second')
grid.key(40);grid.key(39);assert.equal(title(),'No listings for this time')
grid.key(38);grid.key(38);grid.key(39);assert.equal(title(),'Tomorrow')
grid.key(37);assert.equal(title(),'Long')
grid.refresh();assert.equal(title(),'Long')
grid.key(403);assert.equal(title(),'Live')
assert.deepEqual(tuned,[])
grid.key(13);assert.deepEqual(tuned,[0])
console.log('Guide navigation, gaps, short programs, day changes and live reset OK')
