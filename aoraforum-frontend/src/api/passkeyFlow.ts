import { Passkey } from 'react-native-passkey'
import type {
  PasskeyCreateRequest,
  PasskeyGetRequest
} from 'react-native-passkey'

import type {
  PasskeyOptionsResponse,
  PasskeyRegistrationStartRequest
} from '@/types/auth'

import { authApi, AuthFlowError } from './authApi'
import { authTokenVault } from './authTokenVault'

const parsePublicKey = <T>(response: PasskeyOptionsResponse): T => {
  try {
    return JSON.parse(response.publicKey) as T
  } catch {
    throw new AuthFlowError(
      'Passkey đang tạm thời không khả dụng. Vui lòng thử lại sau.'
    )
  }
}

const mapNativePasskeyError = (error: unknown): never => {
  const errorCode =
    typeof error === 'object' && error !== null && 'error' in error
      ? String(error.error)
      : ''

  if (errorCode === 'UserCancelled') {
    throw new AuthFlowError('Bạn đã hủy thao tác passkey.')
  }
  if (errorCode === 'CredentialAlreadyExists') {
    throw new AuthFlowError('Thiết bị đã có passkey cho tài khoản này.')
  }
  if (errorCode === 'NoCredentials') {
    throw new AuthFlowError(
      'Không tìm thấy passkey phù hợp. Vui lòng dùng cách đăng nhập khác.'
    )
  }
  if (errorCode === 'NotSupported' || errorCode === 'NoCreateOption') {
    throw new AuthFlowError('Thiết bị này chưa hỗ trợ passkey.')
  }
  if (errorCode === 'TimedOut' || errorCode === 'Interrupted') {
    throw new AuthFlowError('Thao tác passkey chưa hoàn tất. Vui lòng thử lại.')
  }

  throw new AuthFlowError(
    'Không thể sử dụng passkey. Vui lòng thử lại hoặc chọn cách khác.'
  )
}

const assertPasskeySupported = () => {
  try {
    if (!Passkey.isSupported()) {
      throw new AuthFlowError('Thiết bị này chưa hỗ trợ passkey.')
    }
  } catch (error) {
    if (error instanceof AuthFlowError) {
      throw error
    }
    throw new AuthFlowError(
      'Bản cài đặt ứng dụng hiện tại chưa hỗ trợ passkey.'
    )
  }
}

const createPasskey = async (options: PasskeyOptionsResponse) => {
  assertPasskeySupported()
  try {
    return await Passkey.create(parsePublicKey<PasskeyCreateRequest>(options))
  } catch (error) {
    return mapNativePasskeyError(error)
  }
}

export const registerWithPasskey = async (
  request: PasskeyRegistrationStartRequest
) => {
  const options = await authApi.startPasskeyRegistration(request)
  const credential = await createPasskey(options)
  const installationId = await authTokenVault.getInstallationId()
  return authApi.completePasskeyRegistration({
    transactionToken: options.transactionToken,
    credential: JSON.stringify(credential),
    installationId: installationId || undefined
  })
}

export const authenticateWithPasskey = async () => {
  const options = await authApi.startPasskeyAuthentication()
  assertPasskeySupported()

  let credential
  try {
    credential = await Passkey.get(parsePublicKey<PasskeyGetRequest>(options))
  } catch (error) {
    return mapNativePasskeyError(error)
  }

  const installationId = await authTokenVault.getInstallationId()
  return authApi.completePasskeyAuthentication({
    transactionToken: options.transactionToken,
    credential: JSON.stringify(credential),
    installationId: installationId || undefined
  })
}

export const addPasskeyToCurrentAccount = async () => {
  const options = await authApi.startManagedPasskeyRegistration()
  const credential = await createPasskey(options)
  await authApi.completeManagedPasskeyRegistration({
    transactionToken: options.transactionToken,
    credential: JSON.stringify(credential)
  })
}
