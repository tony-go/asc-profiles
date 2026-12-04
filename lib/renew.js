const { writeFileSync } = require('fs')
const profile = require('./profile')

// The renewal recreates the profile the file holds, from what it says, and
// writes the new one in its place.
module.exports = async function renew({ connect, file }) {
  const current = profile(file)
  const [bundleId, existing] = await Promise.all([
    connect.bundleId(current.identifier),
    connect.profileByName(current.name)
  ])

  const deviceIds = []

  for (const udid of current.devices) {
    deviceIds.push((await connect.deviceByUdid(udid)).id)
  }

  if (existing !== null) await connect.deleteProfile(existing.id)

  const created = await connect.createProfile({
    name: current.name,
    bundleIdId: bundleId.id,
    deviceIds
  })

  writeFileSync(file, await connect.profileContent(created.id))

  return created
}
