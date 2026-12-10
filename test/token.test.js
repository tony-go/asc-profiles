const { createVerify, generateKeyPairSync } = require('crypto')
const { mkdtempSync, writeFileSync } = require('fs')
const os = require('os')
const path = require('path')
const test = require('brittle')
const token = require('../lib/token')

test('the token is a bearer the API would accept', async (t) => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const file = path.join(mkdtempSync(path.join(os.tmpdir(), 'asc-profiles-')), 'AuthKey_TEST.p8')
  writeFileSync(file, privateKey.export({ type: 'pkcs8', format: 'pem' }))

  const jwt = token(file, { keyId: 'KID', issuerId: 'ISSUER' })
  const [header, claims, signature] = jwt.split('.')

  t.alike(JSON.parse(Buffer.from(header, 'base64url').toString()), {
    alg: 'ES256',
    kid: 'KID',
    typ: 'JWT'
  })

  const issued = JSON.parse(Buffer.from(claims, 'base64url').toString())

  t.alike({ iss: issued.iss }, { iss: 'ISSUER' })
  t.is(issued.exp - issued.iat, 20 * 60)

  const verified = createVerify('sha256')
    .update(`${header}.${claims}`)
    .verify(publicKey, toDer(Buffer.from(signature, 'base64url')))

  t.ok(verified, 'the signature verifies')
})

// The signature of the token is r and s, as the JWT form wants them, so its
// verification takes it back to the DER form the API of crypto verifies.
function toDer(raw) {
  const number = (part) => {
    let start = 0

    while (start < part.length - 1 && part[start] === 0) {
      start++
    }

    if (part[start] > 0x7f) {
      return Buffer.concat([Buffer.from([0x02, part.length - start + 1, 0]), part.subarray(start)])
    }

    return Buffer.concat([Buffer.from([0x02, part.length - start]), part.subarray(start)])
  }

  const content = Buffer.concat([number(raw.subarray(0, 32)), number(raw.subarray(32))])

  return Buffer.concat([Buffer.from([0x30, content.length]), content])
}

test('the tool refuses a file that is not a key', async (t) => {
  const file = path.join(mkdtempSync(path.join(os.tmpdir(), 'asc-profiles-')), 'Not.p8')
  writeFileSync(file, '-----BEGIN CERTIFICATE-----\nnope\n-----END CERTIFICATE-----\n')

  t.exception(() => token(file, { keyId: 'KID', issuerId: 'ISSUER' }), /private key/)
})
