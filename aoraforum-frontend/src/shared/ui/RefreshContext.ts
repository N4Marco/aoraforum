import { createContext } from 'react'

export const RefreshContext = createContext<(() => Promise<void>) | null>(null)
