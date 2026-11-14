import { useEffect, useState } from 'react'
import Toast from 'react-native-toast-message'
import { searchHistoryStorage } from '@/features/content/storage/searchHistoryStorage'
import { useAuthStore } from '@/features/auth/model/authStore'

export default function useSearchHistory() {
  const actor = useAuthStore((state) => state.user?.id)
  const owner = actor ?? 'guest'
  const [stored, setStored] = useState<{ owner: string; items: string[] }>({
    owner,
    items: []
  })
  const items = stored.owner === owner ? stored.items : []
  useEffect(() => {
    let active = true
    void searchHistoryStorage.read(actor).then((values) => {
      if (active) {
        setStored({ owner, items: values })
      }
    })
    return () => {
      active = false
    }
  }, [actor, owner])

  const save = (values: string[]) => {
    setStored({ owner, items: values })
    try {
      searchHistoryStorage.save(actor, values)
    } catch {
      Toast.show({ type: 'error', text1: 'Chưa lưu được lịch sử tìm kiếm.' })
    }
  }
  return {
    items,
    remember: (value: string) => {
      const term = value.trim()
      if (term) {
        save(
          [
            term,
            ...items.filter(
              (item) =>
                item.toLocaleLowerCase('vi') !== term.toLocaleLowerCase('vi')
            )
          ].slice(0, 10)
        )
      }
    },
    remove: (value: string) => save(items.filter((item) => item !== value))
  }
}
