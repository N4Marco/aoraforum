import GlobalToast from '@/components/GlobalToast'
import '../../assets/styles/global.css'

import { Stack } from 'expo-router'

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name='index' options={{ headerShown: false }} />
      <Stack.Screen name='(auth)' options={{ headerShown: false }} />
      <Stack.Screen name='(tabs)' options={{ headerShown: false }} />
      <Stack.Screen name='search/[query]' options={{ headerShown: false }} />
      <GlobalToast />
    </Stack>
  )
}
