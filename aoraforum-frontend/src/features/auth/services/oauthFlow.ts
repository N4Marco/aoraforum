import GoogleSignIn from '../../../../modules/google-sign-in/index'
import type { OAuthCompleteResponse } from '@/features/auth/dto/OAuthCompleteResponse'
import type { OAuthProvider } from '@/features/auth/model/types'
import { authApi } from '@/features/auth/api/authApi'
import { AuthFlowError } from '@/shared/api/AuthFlowError'
import { authTokenVault } from '@/features/auth/storage/authTokenVault'

const receiveIdToken = async (serverClientId: string, nonce: string) => {
  try {
    return await GoogleSignIn.signIn(serverClientId, nonce)
  } catch (error) {
    const code = (error as { code?: string }).code
    if (code === 'ERR_GOOGLE_CANCELLED') {
      throw new AuthFlowError('Bạn đã hủy đăng nhập Google.')
    }
    if (code === 'ERR_GOOGLE_NO_ACCOUNT') {
      throw new AuthFlowError(
        'Vui lòng thêm tài khoản Google trên thiết bị rồi thử lại.'
      )
    }
    throw new AuthFlowError(
      'Không thể đăng nhập Google. Vui lòng thử lại hoặc chọn cách khác.'
    )
  }
}

export const runOAuthSignIn = async (
  provider: OAuthProvider
): Promise<OAuthCompleteResponse> => {
  const start = await authApi.startOAuth(provider)
  const idToken = await receiveIdToken(start.serverClientId, start.nonce)
  const installationId = await authTokenVault.getInstallationId()
  return authApi.completeOAuth(provider, {
    idToken,
    state: start.state,
    installationId: installationId || undefined
  })
}

export const linkOAuthToCurrentAccount = async (provider: OAuthProvider) => {
  const start = await authApi.startManagedOAuth(provider)
  const idToken = await receiveIdToken(start.serverClientId, start.nonce)
  await authApi.completeManagedOAuth(provider, { idToken, state: start.state })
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
