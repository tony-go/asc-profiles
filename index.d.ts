/** The key of the App Store Connect that the API is called with. */
interface ConnectOptions {
  /** The file that holds the private key, as an admin downloads it at Users and Access ->
   * Integrations of the App Store Connect. */
  keyPath: string
  /** The ID of the key, as listed next to the key it belongs to. */
  keyId: string
  /** The issuer ID of the account, as listed in the App Store Connect API settings. */
  issuerId: string
}

/** What a profile file says about itself: everything a renewal keeps. */
interface Profile {
  /** The name of the profile, which the renewal gives the new profile. */
  name: string
  /** The identifier of the App ID the profile covers, team ID included. */
  identifier: string
  /** The UDIDs of the devices the profile is made for. */
  devices: string[]
}

/** A profile of the account, as the API reports it. */
interface ProfileResource {
  readonly id: string
  readonly attributes: {
    readonly name: string
    readonly platform: string
    readonly profileType: string
    readonly profileState: string
    /** The date the profile stops being valid, which the renew prints. */
    readonly expirationDate: string
    readonly createdDate: string
  }
}

/** A client of the App Store Connect API, authorized by a key. */
declare class AppStoreConnect {
  constructor(options: ConnectOptions)

  /** The App ID resource of `identifier`, team ID included, or a rejection. */
  bundleId(identifier: string): Promise<ProfileResource>

  /** The profile named `name`, or `null` if the account has none, such as when
   * an expired profile was deleted by hand. */
  profileByName(name: string): Promise<ProfileResource | null>

  /** The device of `udid`, or a rejection, for a profile renewal never narrows
   * a profile to less devices. */
  deviceByUdid(udid: string): Promise<ProfileResource>

  /** Delete the profile of `id`, which a renewal does before it makes the new
   * one, for the API makes profiles rather than edits them. */
  deleteProfile(id: string): Promise<void>

  /** Make a profile for `bundleIdId` and the devices of `deviceIds`. Without
   * the certificates of the account, the profile embeds every valid
   * certificate the account has. */
  createProfile(profile: {
    name: string
    bundleIdId: string
    deviceIds: string[]
    profileType?: string
  }): Promise<ProfileResource>

  /** The profile of `id` itself, as bytes, which a renewal writes over the
   * profile file. */
  profileContent(id: string): Promise<Uint8Array>
}

/**
 * Read the profile at `file` for what a renewal keeps, with the `security` and
 * `plutil` commands, which macOS ships.
 */
declare function profile(file: string): Profile

/**
 * A bearer token for the App Store Connect API, signed by the private key at
 * `keyPath`. The API accepts tokens of at most 20 minutes, which the token
 * spans.
 */
declare function token(
  keyPath: string,
  options: { keyId: string; issuerId: string },
  now?: number
): string

/**
 * Renew the profile at `profile`: read it, delete the profile of the same name
 * that the account has, make the new one and write it over `profile`. The
 * renewal rejects rather than narrows a profile, such as when a device of the
 * profile is no longer on the account.
 */
declare function renew(options: {
  connect: AppStoreConnect
  profile: string
}): Promise<ProfileResource>

export { AppStoreConnect, ConnectOptions, Profile, ProfileResource, profile, renew, token }
