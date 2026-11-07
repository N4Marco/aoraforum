const { z } = require('zod')

const env = z
  .object({
    APP_ENV: z.enum(['local', 'dev']),
    API_URL: z.string().trim().min(1)
  })
  .parse({
    APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
    API_URL: process.env.EXPO_PUBLIC_API_URL
  })

module.exports = { env }
