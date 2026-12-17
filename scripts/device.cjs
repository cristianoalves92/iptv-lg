const devices = require(process.env.HOME + '/.webos/ose/novacom-devices.json')
const tv = devices.find(device => device.name === 'tv')
if (!tv || !tv.host) throw Error('Configura o perfil tv no webOS CLI')
module.exports = tv.host
if (require.main === module) process.stdout.write(tv.host)
