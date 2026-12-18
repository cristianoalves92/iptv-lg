const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const ctx={navigator:{language:'pt-PT'},localStorage:{getItem(){},setItem(){}},
  document:{documentElement:{},querySelectorAll:()=>[],getElementById:()=>({}),dispatchEvent(){}},Event:class{}}
vm.runInNewContext(fs.readFileSync('direct/language.js','utf8'),ctx)
assert.equal(ctx.tr('Channels'),'Canais')
ctx.toggleLanguage()
assert.equal(ctx.tr('Channels'),'Channels')
const pt=require('../iptv-service/pt-PT.json')
const editor=fs.readFileSync('iptv-service/editor.html','utf8')
for(const locale of ['en','pt-PT']){
  const html=editor.replace(/\{\{([^{}]+)\}\}/g,(_,key)=>{
    assert.ok(pt[key],key)
    return locale==='en'?key:pt[key]
  })
  const code=html.split('<script nonce="NONCE">')[1].split('</script>')[0]
  new vm.Script(code.replace('CATALOG','[]'))
  assert.ok(html.includes(locale==='en'?'Find logo':'Procurar logótipo'))
}
console.log('English and European Portuguese OK')
