import { useEffect, useState } from 'react'
import { AppState, Text } from 'react-native'
import { relativeTime } from '@/shared/lib/relativeTime'

export default function RelativeTime({ date }: { date?: string | null }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const update = () => setNow(Date.now())
    const timer = setInterval(update, 60000)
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
  }, [date])

  return (
    <Text
      accessibilityLabel={
        date ? new Date(date).toLocaleString('vi-VN') : undefined
      }
    >
      {date ? relativeTime(date, now) : '—'}
    </Text>
  )
}
