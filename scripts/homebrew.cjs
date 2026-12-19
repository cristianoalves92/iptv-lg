'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const { execFileSync } = require('node:child_process')
const assert = require('node:assert/strict')
const app = require('../direct/appinfo.json')
const repo = 'cristianoalves92/iptv-lg'
const sourceUrl = 'https://github.com/' + repo
const file = app.id + '_' + app.version + '_all.ipk'
const tag = 'v' + app.version
const manifestName = app.id + '.manifest.json'
const iconUri = 'https://raw.githubusercontent.com/' + repo + '/master/direct/' + app.largeIcon
const sha = data => createHash('sha256').update(data).digest('hex')

function manifest(ipk) {
  return {
    id: app.id, version: app.version, type: app.type, title: 'Sintoniza',
    appDescription: 'Browse DVB and authorized IPTV channels in one live TV guide.',
    iconUri, sourceUrl, rootRequired: 'optional',
    ipkUrl: sourceUrl + '/releases/download/' + tag + '/' + file,
    ipkHash: { sha256: sha(ipk) }, ipkSize: ipk.length
  }
}

function stage(dir, ref) {
  assert.match(app.version, /^\d+\.\d+\.\d+$/)
  if (ref) assert.equal(ref, tag, 'Release tag must match direct/appinfo.json')
  const src = path.join(dir, file)
  const ipk = fs.readFileSync(src)
  const archive = execFileSync('ar', ['-p', src, 'data.tar.gz'])
  const read = name => execFileSync('tar', ['-xzOf', '-', name], { input: archive })
  const base = 'usr/palm/applications/' + app.id + '/'
  const service = 'usr/palm/services/' + app.id + '.iptv/'
  assert.deepEqual(JSON.parse(read(base + 'appinfo.json')), app)
  assert.deepEqual(JSON.parse(read(service + 'sources.json')), [])
  const entries = execFileSync('tar', ['-tzf', '-'], { input: archive, encoding: 'utf8' })
  assert.doesNotMatch(entries, /\/(?:[^/]*\.local\.json|stations\.json|live\.json|channels\.js|guide\.js|\.env|init\.d)(?:\n|\/)/)
  const out = path.join(dir, 'homebrew')
  fs.mkdirSync(out, { recursive: true })
  for (const old of fs.readdirSync(out)) {
    if (old.startsWith(app.id + '_') && old.endsWith('.ipk') && old !== file)
      fs.unlinkSync(path.join(out, old))
  }
  fs.writeFileSync(path.join(out, file), ipk)
  fs.writeFileSync(path.join(out, manifestName), JSON.stringify(manifest(ipk), null, 2) + '\n')
  fs.writeFileSync(path.join(out, 'SHA256SUMS'), [file, manifestName].map(name =>
    sha(fs.readFileSync(path.join(out, name))) + '  ' + name + '\n').join(''))
  console.log('Homebrew release assets ready in ' + out)
}
if (require.main === module) stage('dist', process.argv[2])
module.exports = { manifest, stage }
