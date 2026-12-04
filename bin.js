#!/usr/bin/env node
const { command, arg, summary, bail } = require('paparam')
const { AppStoreConnect, renew } = require('.')

const cmd = command(
  'asc-profiles',
  summary('Renew Apple provisioning profiles'),
  command(
    'renew',
    summary('Renew a profile from the profile file itself'),
    arg('[profile]', 'The profile to renew (default: ios.mobileprovision)'),
    async ({ args }) => {
      const connect = new AppStoreConnect(env())
      const created = await renew({ connect, profile: args.profile || 'ios.mobileprovision' })

      console.log(
        `Renewed ${created.attributes.name}, expires ${created.attributes.expirationDate}`
      )
    }
  ),
  bail(onbail),
  () => console.log(cmd.help())
)

cmd.parse()

function env() {
  const env = process.env
  const options = {
    keyPath: env.ASC_KEY_PATH,
    keyId: env.ASC_KEY_ID,
    issuerId: env.ASC_ISSUER_ID
  }

  for (const [option, value] of Object.entries(options)) {
    if (value === undefined) {
      throw new Error(`No ${option}. Set ${Object.keys(options).join(', ')}.`)
    }
  }

  return options
}

function onbail({ reason, flag, arg, err }) {
  process.exitCode = 1

  if (err) return console.error(`asc-profiles: ${err.message}`)

  const subject = flag ? flag.name : arg ? arg.value : null

  console.error(subject ? `asc-profiles: ${reason}: ${subject}` : `asc-profiles: ${reason}`)
}
