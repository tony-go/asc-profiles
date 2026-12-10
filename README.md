# asc-profiles

Renew Apple provisioning profiles from the command line. A profile is renewed from itself: its name, its App ID and its devices are read from the file, and what the renewal makes is written over it. The renewal talks to the [App Store Connect API](https://developer.apple.com/documentation/appstoreconnectapi), which is the only way to reach profiles without a project for Xcode to sign with, and the key it talks with is one that an admin makes at Users and Access -> Integrations.

```
npm i asc-profiles
```

## Usage

Set the App Store Connect key in the environment:

```sh
export ASC_KEY_PATH=$HOME/keys/AuthKey_ABCDEF1234.p8
export ASC_KEY_ID=ABCDEF1234
export ASC_ISSUER_ID=00000000-0000-0000-0000-000000000000
```

Then renew the profile that a file holds, which the tool reads for its name, its App ID and its devices:

```sh
asc-profiles renew ios.mobileprovision
```

Every valid Apple Development certificate of the account is embedded in the profile, and a device that is no longer on the account fails the renewal rather than silently narrowing it. The profile is read with `security` and `plutil`, which macOS ships. Development profiles live for a year, so the tool is worth a run when one nears its end.

## License

Apache-2.0
