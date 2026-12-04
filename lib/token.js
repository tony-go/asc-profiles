const { createPrivateKey, createSign } = require('crypto')

// The API accepts tokens valid for at most 20 minutes.
const LIFETIME = 20 * 60

module.exports = function token(keyPath, { keyId, issuerId }, now = Date.now()) {
  const issued = Math.floor(now / 1000)
  const header = encode({ alg: 'ES256', kid: keyId, typ: 'JWT' })
  const claims = encode({ iss: issuerId, iat: issued, exp: issued + LIFETIME })
  const signature = raw(createSign('sha256').update(`${header}.${claims}`).sign(readKey(keyPath)))

  return [header, claims, signature].join('.')
}

function readKey(path) {
  return createPrivateKey(read(path))
}

function encode(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

// An ECDSA signature is a sequence of the two integers r and s, each as short
// as it can be, while a JWT wants both raw and left-padded to 32 bytes.
function raw(der) {
  if (der[0] !== 0x30) throw new Error('The API key did not sign')

  const length = der[1]
  let offset = 2
  const numbers = []

  while (offset < 2 + length) {
    if (der[offset++] !== 0x02) throw new Error('The API key did not sign')

    const size = der[offset++]
    let number = der.subarray(offset, offset + size)
    offset += size

    while (number.length > 32 && number[0] === 0) {
      number = number.subarray(1)
    }

    numbers.push(Buffer.concat([Buffer.alloc(32 - number.length), number]))
  }

  if (numbers.length !== 2) throw new Error('The API key did not sign')

  return Buffer.concat(numbers).toString('base64url')
}

function read(path) {
  const pem = require('fs').readFileSync(path, 'utf8')

  if (pem.includes('BEGIN PRIVATE KEY') === false) {
    throw new Error(`${path} does not hold a private key`)
  }

  return pem
}
