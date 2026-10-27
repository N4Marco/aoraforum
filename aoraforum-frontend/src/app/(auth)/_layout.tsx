import { Stack } from 'expo-router'

const AuthLayout = () => (
  <Stack
    screenOptions={{
      headerShown: false,
      contentStyle: { backgroundColor: '#161622' }
    }}
  >
    <Stack.Screen name='sign-in' />
    <Stack.Screen name='sign-up' />
    <Stack.Screen name='forgot-password' />
  </Stack>
)

export default AuthLayout
