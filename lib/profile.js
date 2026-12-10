const { execFileSync } = require('child_process')

// A profile says what its renewal keeps: its name, the App ID it covers and
// the devices it names.
module.exports = function profile(file) {
  const decoded = execFileSync('security', ['cms', '-D', '-i', file])

  return {
    name: field(decoded, 'Name'),
    identifier: field(decoded, 'Entitlements.application-identifier'),
    devices: devices(decoded)
  }
}

function field(decoded, key) {
  return execFileSync('plutil', ['-extract', key, 'raw', '-o', '-', '-'], {
    input: decoded
  })
    .toString()
    .trim()
}

function devices(decoded) {
  const listed = execFileSync(
    'plutil',
    ['-extract', 'ProvisionedDevices', 'json', '-o', '-', '-'],
    {
      input: decoded
    }
  ).toString()

  return JSON.parse(listed).map((device) => device.deviceUDID)
}
