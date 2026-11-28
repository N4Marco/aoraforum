const { generateKeyPairSync, randomBytes } = require('node:crypto')
const { existsSync, writeFileSync } = require('node:fs')
const { resolve } = require('node:path')

const path = resolve(__dirname, '../aoraforum-backend/.env.btl')
if (existsSync(path)) {
  console.log('Đã có aoraforum-backend/.env.btl.')
  process.exit(0)
}
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const config = [
  'SEED_ADMIN_EMAIL=admin@example.com',
  'SEED_ADMIN_USERNAME=btl-admin',
  'SEED_ADMIN_PASSWORD=' + randomBytes(16).toString('hex'),
  'OTP_PEPPER=' + randomBytes(32).toString('hex'),
  'JWT_PRIVATE_KEY_BASE64=' + privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64'),
  'JWT_PUBLIC_KEY_BASE64=' + publicKey.export({ format: 'der', type: 'spki' }).toString('base64'),
  'R2_ENDPOINT=',
  'R2_BUCKET_NAME=',
  'R2_ACCESS_KEY=',
  'R2_SECRET_KEY=',
  'R2_PUBLIC_URL='
]
writeFileSync(path, config.join('\n') + '\n', { flag: 'wx', mode: 0o600 })
console.log('Đã tạo aoraforum-backend/.env.btl. Xem SEED_ADMIN_EMAIL và SEED_ADMIN_PASSWORD trong file.')
