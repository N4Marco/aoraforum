import { File, Paths } from 'expo-file-system'

function file(actor?: string) {
  if (actor && !/^[a-f0-9-]{36}$/i.test(actor)) {
    throw new Error('Tài khoản không hợp lệ.')
  }
  return new File(Paths.document, `search-history-${actor ?? 'guest'}.json`)
}

export const searchHistoryStorage = {
  async read(actor?: string): Promise<string[]> {
    try {
      const target = file(actor)
      if (!target.exists) {
        return []
      }
      const value: unknown = JSON.parse(await target.text())
      return Array.isArray(value)
        ? value
            .filter(
              (item): item is string =>
                typeof item === 'string' &&
                item.length > 0 &&
                item.length <= 200
            )
            .slice(0, 10)
        : []
    } catch {
      return []
    }
  },
  save(actor: string | undefined, values: string[]) {
    const target = file(actor)
    target.create({ overwrite: true })
    target.write(JSON.stringify(values.slice(0, 10)))
  }
}
