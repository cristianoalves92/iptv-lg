// Anonymous verification after publication. No GitHub token or TV access.
const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const app = require('../direct/appinfo.json')
const { manifest } = require('./homebrew.cjs')
async function download(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!response.ok) throw Error(response.status + ' fetching ' + url)
  return Buffer.from(await response.arrayBuffer())
}
async function check() {
  const expected = manifest(Buffer.alloc(0))
  const base = expected.sourceUrl + '/releases/latest/download/'
  const data = JSON.parse(await download(base + app.id + '.manifest.json'))
  assert.equal(data.ipkUrl, expected.ipkUrl)
  const ipk = await download(expected.ipkUrl)
  assert.deepEqual(data, manifest(ipk))
  assert.equal(ipk.subarray(0, 8).toString(), '!<arch>\n')
  const listing = require('node:fs').readFileSync('homebrew/packages/' + app.id + '.yml', 'utf8')
  for (const url of [expected.iconUri, ...Array.from(listing.matchAll(/- url: (\S+)/g), m => m[1])]) {
    const png = await download(url)
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  }
  console.log('Public release and images verified', data.version, createHash('sha256').update(ipk).digest('hex'))
}
check().catch(error => { console.error(error.message); process.exitCode = 1 })
