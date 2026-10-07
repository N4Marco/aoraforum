import { create } from 'zustand'

interface AuthState {
  user: any | null
  isLoading: boolean
  isLoggedIn: boolean
  login: (userData: any) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isLoggedIn: false,
  login: (userData) =>
    set({ user: userData, isLoggedIn: true, isLoading: false }),
  logout: () => set({ user: null, isLoggedIn: false, isLoading: false })
}))
