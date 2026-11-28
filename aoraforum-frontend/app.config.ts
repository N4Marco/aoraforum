import type { ConfigContext, ExpoConfig } from 'expo/config'

import { env } from './env.config'

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Aora Forum BTL',
  slug: 'aoraforum-btl',
  scheme: 'aoraforum-btl',
  platforms: ['android'],
  android: {
    ...config.android,
    package: 'com.n4marco.aoraforum.btl',
    versionCode: 1
  },
  plugins: [
    ...(config.plugins ?? []),
    ['expo-dev-client', { launchMode: 'most-recent' }],
    [
      'expo-image-picker',
      { microphonePermission: false, cameraPermission: false }
    ],
    [
      'expo-build-properties',
      { android: { usesCleartextTraffic: env.APP_ENV === 'local' } }
    ]
  ]
})
