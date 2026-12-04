# asc-profiles

Renew Apple provisioning profiles from the command line.

## Usage

An App Store Connect key, which an admin makes at Users and Access ->
Integrations, read from the environment:

```sh
export ASC_KEY_PATH=$HOME/keys/AuthKey_ABCDEF1234.p8
export ASC_KEY_ID=ABCDEF1234
export ASC_ISSUER_ID=00000000-0000-0000-0000-000000000000
```

Then renew the profile a file holds, which the tool reads for its name, its
App ID and its devices:

```sh
asc-profiles renew ios.mobileprovision
```

The profile is recreated from what it says: same name, same App ID, same
devices, and every valid Apple Development certificate of the account, then
written over the file. An expired or missing device fails the renewal, so the
tool never silently narrows the profile.

### Library

```js
const { AppStoreConnect, renew } = require('asc-profiles')

await renew({
  connect: new AppStoreConnect({ keyPath, keyId, issuerId }),
  profile: 'ios.mobileprovision'
})
```

## Requirement

An App Store Connect API key, which only an admin of the account can make, and
`security` and `plutil`, which macOS ships.
