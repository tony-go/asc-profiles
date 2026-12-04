const token = require('./token')

const HOST = 'https://api.appstoreconnect.apple.com'

// The API accepts bearer tokens of at most 20 minutes, so one is kept for a
// minute below its life.
const LIFETIME = 19 * 60

module.exports = class AppStoreConnect {
  constructor({ keyPath, keyId, issuerId }) {
    this.keyPath = keyPath
    this.keyId = keyId
    this.issuerId = issuerId
  }

  async bundleId(identifier) {
    const document = await this.request('GET', '/v1/bundleIds', {
      filter: { identifier }
    })

    return required(document, `No App ID for ${identifier}`)
  }

  async profileByName(name) {
    const document = await this.request('GET', '/v1/profiles', {
      filter: { name }
    })

    return document.data[0] || null
  }

  async deviceByUdid(udid) {
    const document = await this.request('GET', '/v1/devices', {
      filter: { udid },
      limit: 1
    })

    return required(document, `No device for ${udid}`)
  }

  async deleteProfile(id) {
    await this.request('DELETE', `/v1/profiles/${id}`)
  }

  async createProfile({ name, bundleIdId, deviceIds, profileType = 'IOS_APP_DEVELOPMENT' }) {
    const document = await this.request('POST', '/v1/profiles', {
      data: {
        type: 'profiles',
        attributes: { name, profileType },
        relationships: {
          bundleId: { data: { type: 'bundleIds', id: bundleIdId } },
          // A profile made without its certificates embedded every valid
          // certificate of the account, so none are given.
          devices: {
            data: deviceIds.map((id) => ({ type: 'devices', id }))
          }
        }
      }
    })

    return document.data
  }

  async profileContent(id) {
    const response = await fetch(`${HOST}/v1/profiles/${id}/profileContent`, {
      headers: await this.headers()
    })

    if (response.ok === false) throw fail(response, 'The profile could not be read')

    return Buffer.from(await response.arrayBuffer())
  }

  async request(method, path, payload, options = {}) {
    const url = new URL(HOST + path)

    if (options.filter !== undefined) {
      for (const [key, value] of Object.entries(options.filter)) {
        url.searchParams.append(`filter[${key}]`, value)
      }
    }

    if (options.limit !== undefined) {
      url.searchParams.append('limit', String(options.limit))
    }

    const response = await fetch(url, {
      method,
      headers: await this.headers(),
      body: method === 'GET' || method === 'DELETE' ? undefined : JSON.stringify(payload)
    })

    if (response.ok === false) throw fail(response)

    return response.status === 204 ? { data: [] } : await response.json()
  }

  async headers() {
    if (this.authorization === undefined || Date.now() > this.expiresAt) {
      const now = Date.now()
      this.authorization = `Bearer ${token(this.keyPath, this, now)}`
      this.expiresAt = (now / 1000 + LIFETIME) * 1000

      return { Authorization: this.authorization }
    }

    return { Authorization: this.authorization }
  }
}

function required(document, error) {
  const resource = document.data[0]

  if (resource === undefined) throw new Error(error)

  return resource
}

function fail(response, hint = '') {
  return response
    .json()
    .catch(() => ({}))
    .then((document) => {
      const message = (document.errors || [])
        .map((error) => error.detail || error.title || error.status)
        .join(', ')

      throw new Error(`The App Store Connect API failed: ${response.status} ${hint}. ${message}`)
    })
}
