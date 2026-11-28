const { z } = require('zod')

const env = z
  .object({
    APP_ENV: z.enum(['local', 'dev']),
    API_URL: z.string().trim().min(1)
  })
  .parse({
    APP_ENV: process.env.EXPO_PUBLIC_BTL_APP_ENV ?? 'local',
    API_URL:
      process.env.EXPO_PUBLIC_BTL_API_URL ?? 'http://10.0.2.2:8082/api/v1'
  })

module.exports = { env }
