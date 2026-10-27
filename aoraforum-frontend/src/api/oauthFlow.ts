import * as WebBrowser from 'expo-web-browser'

import type { OAuthCompleteResponse, OAuthProvider } from '@/types/auth'

import { authApi, AuthFlowError } from './authApi'
import { authTokenVault } from './authTokenVault'

WebBrowser.maybeCompleteAuthSession()

const DEFAULT_REDIRECT_URI = 'aoraforum://oauth'

const getRedirectUri = () =>
  process.env.EXPO_PUBLIC_OAUTH_REDIRECT_URI?.trim() || DEFAULT_REDIRECT_URI

const receiveAuthorization = async (
  authorizationUrl: string,
  redirectUri: string
) => {
  const browserResult = await WebBrowser.openAuthSessionAsync(
    authorizationUrl,
    redirectUri
  )

  if (browserResult.type !== 'success' || !browserResult.url) {
    throw new AuthFlowError('Bạn đã đóng cửa sổ đăng nhập.')
  }

  const callback = new URL(browserResult.url)
  const error = callback.searchParams.get('error')
  const code = callback.searchParams.get('code')
  const state = callback.searchParams.get('state')

  if (error === 'access_denied') {
    throw new AuthFlowError('Bạn đã hủy đăng nhập.')
  }

  if (error || !code || !state) {
    throw new AuthFlowError(
      'Không thể xác minh đăng nhập. Vui lòng thử lại hoặc chọn cách khác.'
    )
  }

  return { code, state }
}

export const runOAuthSignIn = async (
  provider: OAuthProvider
): Promise<OAuthCompleteResponse> => {
  const redirectUri = getRedirectUri()
  const start = await authApi.startOAuth(provider, redirectUri)
  const { code, state } = await receiveAuthorization(
    start.authorizationUrl,
    redirectUri
  )

  const installationId = await authTokenVault.getInstallationId()
  return authApi.completeOAuth(provider, {
    code,
    state,
    redirectUri,
    installationId: installationId || undefined
  })
}

export const linkOAuthToCurrentAccount = async (provider: OAuthProvider) => {
  const redirectUri = getRedirectUri()
  const start = await authApi.startManagedOAuth(provider, redirectUri)
  const { code, state } = await receiveAuthorization(
    start.authorizationUrl,
    redirectUri
  )
  await authApi.completeManagedOAuth(provider, {
    code,
    state,
    redirectUri
  })
}

export const completeOAuthLink = async (
  provider: OAuthProvider,
  linkTicket: string,
  password: string
) => {
  const installationId = await authTokenVault.getInstallationId()
  return authApi.linkOAuth(provider, {
    linkTicket,
    password,
    installationId: installationId || undefined
  })
}
