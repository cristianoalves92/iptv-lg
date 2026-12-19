const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const { createRequire } = require('node:module')
const file = require.resolve('../iptv-service/setup.js')
const context = { module: {}, require: createRequire(file), __dirname: require('node:path').dirname(file) }
vm.runInNewContext(fs.readFileSync(file, 'utf8'), context)
const { changes } = context
const first = changes({m3uAction:'replace', m3u:'https://example.test/tv.m3u',
  m3uXml:'https://example.test/guide.xml', xtreamAction:'keep'}, [])
assert.equal(first[0].xml, 'https://example.test/guide.xml')
const both = changes({m3uAction:'keep', xtreamAction:'replace', server:'https://example.test',
  username:'example', password:'example', format:'ts'}, first)
assert.equal(both[0], first[0])
assert.equal(both[1].format, 'ts')
const edited = changes({m3uAction:'replace', m3u:'https://example.test/new.m3u', xtreamAction:'remove'}, both)
assert.equal(edited.length, 1)
assert.equal(edited[0].id, first[0].id)
assert.equal(edited[0].m3u, 'https://example.test/new.m3u')
assert.throws(() => changes({m3uAction:'remove', xtreamAction:'remove'}, edited))
console.log('Source form add, keep, replace and remove OK')
