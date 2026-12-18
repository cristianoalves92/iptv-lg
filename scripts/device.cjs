const devices = require(process.env.HOME + '/.webos/ose/novacom-devices.json')
const tv = devices.find(device => device.name === 'tv')
if (!tv || !tv.host) throw Error('Configure a webOS CLI profile named tv')
module.exports = tv.host
if (require.main === module) process.stdout.write(tv.host)
