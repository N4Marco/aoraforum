import { NativeModules } from 'react-native'
import { Passkey } from 'react-native-passkey'
import type {
  PasskeyCreateRequest,
  PasskeyGetRequest
} from 'react-native-passkey'

import type { PasskeyOptionsResponse } from '@/features/auth/dto/PasskeyOptionsResponse'
import type { PasskeyRegistrationStartRequest } from '@/features/auth/dto/PasskeyRegistrationStartRequest'

import { authApi } from '@/features/auth/api/authApi'
import { AuthFlowError } from '@/shared/api/AuthFlowError'
import { authTokenVault } from '@/features/auth/storage/authTokenVault'

const parsePublicKey = <T>(response: PasskeyOptionsResponse): T => {
  try {
    const parsed = JSON.parse(response.publicKey)
    // WebAuthn trả options bọc trong publicKey; native API nhận phần bên trong.
    const options = parsed?.publicKey ?? parsed
    if (!options || typeof options.challenge !== 'string') {
      throw new Error('Dữ liệu challenge không hợp lệ.')
    }
    return options as T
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
  const nativeMessage =
    typeof error === 'object' && error !== null && 'message' in error
      ? String(error.message)
      : ''

  if (__DEV__) {
    console.warn('[Passkey]', errorCode, nativeMessage)
  }

  if (
    nativeMessage.includes('50152') ||
    /RP ID cannot be validated/i.test(nativeMessage)
  ) {
    throw new AuthFlowError(
      'Không thể xác minh tên miền passkey của ứng dụng. Vui lòng dùng cách đăng nhập khác.'
    )
  }
  if (errorCode === 'BadConfiguration' || errorCode === 'NotConfigured') {
    throw new AuthFlowError(
      'Passkey chưa được cấu hình đúng trên ứng dụng hoặc thiết bị này.'
    )
  }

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

export const getPasskeyUnavailableReason = (): string | null => {
  if (!NativeModules.Passkey) {
    return 'Bản cài ứng dụng hiện tại chưa hỗ trợ passkey.'
  }
  try {
    if (!Passkey.isSupported()) {
      return 'Thiết bị này chưa hỗ trợ passkey.'
    }
    return null
  } catch {
    return 'Không thể kiểm tra passkey trên thiết bị này. Vui lòng thử lại.'
  }
}

const assertPasskeySupported = () => {
  const reason = getPasskeyUnavailableReason()
  if (reason) {
    throw new AuthFlowError(reason)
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
  assertPasskeySupported()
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
  assertPasskeySupported()
  const options = await authApi.startPasskeyAuthentication()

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
  assertPasskeySupported()
  const options = await authApi.startManagedPasskeyRegistration()
  const credential = await createPasskey(options)
  await authApi.completeManagedPasskeyRegistration({
    transactionToken: options.transactionToken,
    credential: JSON.stringify(credential)
  })
}
