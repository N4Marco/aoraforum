import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'
import { isAxiosError } from 'axios'
import Toast from 'react-native-toast-message'
import { administrationApi } from '@/features/administration/api/administrationApi'
import { postError } from '@/features/content/api/postApi'
import { assignableRoles } from '@/features/administration/constants/administration'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'
import ActionButton from '@/shared/ui/ActionButton'
import ModerationChoices from '@/features/moderation/components/ModerationChoices'
import useConfirmation from '@/shared/hooks/useConfirmation'
import type { AccountRoleRequest } from '@/features/administration/dto/AccountRoleRequest'
import type { AccountResponse } from '@/features/administration/dto/AccountResponse'
import type {
  AssignableRole,
  RoleScope
} from '@/features/administration/model/types'
import type { CategoryResponse } from '@/features/taxonomy/dto/CategoryResponse'
import RoleScopePicker from '@/features/administration/components/RoleScopePicker'

export default function AccountPermissionForm({
  account,
  categories,
  disabled,
  onSaved,
  onReload
}: {
  account: AccountResponse
  categories: CategoryResponse[]
  disabled: boolean
  onSaved: (value: AccountResponse) => void
  onReload: () => Promise<void>
}) {
  const currentRole: AssignableRole = account.roles.includes('MODERATOR')
    ? 'MODERATOR'
    : 'USER'
  const currentAssignments = account.assignments.filter(
    (item) => item.role === currentRole
  )
  const currentScope: RoleScope =
    currentRole !== 'MODERATOR' ||
    currentAssignments.some((item) => item.scope === 'GLOBAL')
      ? 'GLOBAL'
      : 'CATEGORY'
  const currentCategories =
    currentScope === 'CATEGORY'
      ? currentAssignments.flatMap((item) =>
          item.categoryId ? [item.categoryId] : []
        )
      : []
  const currentExpiry = currentAssignments[0]?.validUntil ?? null
  const [role, setRole] = useState<AssignableRole>(currentRole)
  const [scope, setScope] = useState<RoleScope>(currentScope)
  const [categoryIds, setCategoryIds] = useState(currentCategories)
  const [expiresOn, setExpiresOn] = useState(currentExpiry?.slice(0, 10) ?? '')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const busy = disabled || confirmationProps.busy
  const dirty =
    role !== currentRole ||
    scope !== currentScope ||
    JSON.stringify([...categoryIds].sort()) !==
      JSON.stringify([...currentCategories].sort()) ||
    expiresOn !== (currentExpiry?.slice(0, 10) ?? '')

  const changeRole = (next: AssignableRole) => {
    setRole(next)
    setError('')
    if (next !== 'MODERATOR') {
      setScope('GLOBAL')
      setCategoryIds([])
    }
    if (next === 'USER') {
      setExpiresOn('')
    }
  }

  const save = () => {
    setError('')
    if (!reason.trim()) {
      setError('Nhập lý do thay đổi quyền.')
      return
    }
    if (scope === 'CATEGORY' && !categoryIds.length) {
      setError('Chọn ít nhất một chuyên mục.')
      return
    }
    let validUntil: string | null = null
    if (expiresOn) {
      const date = new Date(expiresOn + 'T23:59:59')
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(expiresOn) ||
        Number.isNaN(date.valueOf()) ||
        date <= new Date() ||
        new Date(expiresOn + 'T12:00:00Z').toISOString().slice(0, 10) !==
          expiresOn
      ) {
        setError('Ngày hết hạn cần có dạng YYYY-MM-DD và ở tương lai.')
        return
      }
      validUntil =
        expiresOn === currentExpiry?.slice(0, 10)
          ? currentExpiry
          : date.toISOString()
    }
    const request: AccountRoleRequest = {
      role,
      scope,
      categoryIds,
      validUntil,
      permissionVersion: account.permissionVersion,
      reason: reason.trim()
    }
    const scopeText =
      scope === 'GLOBAL'
        ? 'toàn hệ thống'
        : categories
            .filter((item) => categoryIds.includes(item.id))
            .map((item) => item.name)
            .join(', ')
    requestConfirmation({
      title:
        role === 'USER' ? 'Gỡ quyền quản trị?' : 'Thay đổi quyền tài khoản?',
      message: [
        `${account.displayName} sẽ có vai trò ${assignableRoles[role]}${role === 'USER' ? '' : ' tại ' + scopeText}.`,
        validUntil
          ? `Quyền có hiệu lực đến ${new Date(validUntil).toLocaleString('vi-VN')}.`
          : '',
        'Tài khoản sẽ được đăng xuất trên mọi thiết bị và cần đăng nhập lại.'
      ]
        .filter(Boolean)
        .join(' '),
      confirmLabel: role === 'USER' ? 'Gỡ quyền' : 'Lưu quyền',
      destructive: role === 'USER',
      onConfirm: async () => {
        try {
          onSaved(await administrationApi.changeRoles(account.id, request))
          Toast.show({ type: 'success', text1: 'Đã cập nhật quyền tài khoản' })
        } catch (failure) {
          if (isAxiosError(failure) && failure.response?.status === 409) {
            Toast.show({
              type: 'error',
              text1: 'Quyền đã thay đổi',
              text2: 'Đang tải lại thông tin tài khoản.'
            })
            await onReload()
            return
          }
          throw new Error(postError(failure))
        }
      }
    })
  }

  return (
    <View className='gap-4'>
      <Text className='font-psemibold text-base text-white'>Vai trò mới</Text>
      <ModerationChoices
        options={assignableRoles}
        value={role}
        onChange={(value) => changeRole(value as AssignableRole)}
        disabled={busy}
      />
      {role === 'MODERATOR' ? (
        <>
          <Text className='font-pmedium text-sm text-white'>
            Phạm vi kiểm duyệt
          </Text>
          <ModerationChoices
            options={{ GLOBAL: 'Toàn hệ thống', CATEGORY: 'Theo chuyên mục' }}
            value={scope}
            onChange={(value) => {
              setScope(value as RoleScope)
              setCategoryIds([])
            }}
            disabled={busy}
          />
          {scope === 'CATEGORY' ? (
            <RoleScopePicker
              categories={categories}
              value={categoryIds}
              onChange={setCategoryIds}
              disabled={busy}
            />
          ) : null}
          <Text className='text-xs leading-5 text-gray-100'>
            Quyền chuyên mục bao gồm các chuyên mục con. QTV không được quản lý
            role, xử lý tài khoản quản trị hoặc tự xử lý nội dung của mình.
          </Text>
        </>
      ) : null}
      {role !== 'USER' ? (
        <>
          <Text className='font-pmedium text-sm text-white'>
            Ngày hết hạn quyền
          </Text>
          <TextInput
            value={expiresOn}
            onChangeText={setExpiresOn}
            editable={!busy}
            placeholder='YYYY-MM-DD'
            placeholderTextColor='#74748A'
            maxLength={10}
            autoCapitalize='none'
            className='rounded-xl border border-black-200 bg-black-100 p-4 text-white'
          />
          <Text className='text-xs text-gray-100'>
            Để trống nếu không giới hạn thời hạn.
          </Text>
        </>
      ) : null}
      <Text className='font-pmedium text-sm text-white'>Lý do thay đổi</Text>
      <TextInput
        value={reason}
        onChangeText={setReason}
        editable={!busy}
        multiline
        maxLength={1000}
        textAlignVertical='top'
        placeholder='Lý do cấp, điều chỉnh hoặc gỡ quyền'
        placeholderTextColor='#74748A'
        className='min-h-24 rounded-xl border border-black-200 bg-black-100 p-4 text-white'
      />
      {error ? (
        <Text accessibilityRole='alert' className='text-sm text-red-300'>
          {error}
        </Text>
      ) : null}
      <ActionButton
        title={
          role === 'USER' && currentRole !== 'USER'
            ? 'Gỡ quyền quản trị'
            : 'Lưu quyền'
        }
        primary
        disabled={busy || !dirty || !reason.trim()}
        onPress={save}
      />
      <ConfirmationModal {...confirmationProps} />
    </View>
  )
}
