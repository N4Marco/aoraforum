import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { remainingTime } from '@/shared/lib/deadline'

export default function useCountdown(expiresAt?: string | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!expiresAt) {
      return
    }
    const update = () => {
      const current = Date.now()
      setNow(current)
      if (new Date(expiresAt).valueOf() <= current) {
        clearInterval(timer)
      }
    }
    const timer = setInterval(update, 1000)
    const initialUpdate = setTimeout(update, 0)
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        update()
      }
    })
    return () => {
      clearInterval(timer)
      clearTimeout(initialUpdate)
      listener.remove()
    }
  }, [expiresAt])
  return expiresAt
    ? remainingTime(expiresAt, now)
    : { seconds: 0, expired: false, text: '' }
}
