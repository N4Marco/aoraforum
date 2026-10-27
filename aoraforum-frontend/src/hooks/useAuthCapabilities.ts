import { useEffect, useState } from 'react'

import { authApi } from '@/api/authApi'
import type { AuthCapabilitiesResponse } from '@/types/auth'

const DEFAULT_CAPABILITIES: AuthCapabilitiesResponse = {
  googleOAuth: false,
  appleOAuth: false,
  passkey: false
}

export const useAuthCapabilities = () => {
  const [capabilities, setCapabilities] = useState(DEFAULT_CAPABILITIES)

  useEffect(() => {
    let active = true

    authApi
      .capabilities()
      .then((response) => {
        if (active) {
          setCapabilities(response)
        }
      })
      .catch(() => {
        // Email/password remains usable when optional capabilities cannot load.
      })

    return () => {
      active = false
    }
  }, [])

  return capabilities
}
