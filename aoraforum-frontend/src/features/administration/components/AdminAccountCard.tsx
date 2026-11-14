import { Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Avatar from '@/shared/ui/Avatar'
import RelativeTime from '@/shared/ui/RelativeTime'
import {
  accountRoles,
  accountStatuses,
  accountStatusColors
} from '@/features/administration/constants/administration'
import type { AccountResponse } from '@/features/administration/dto/AccountResponse'

export default function AdminAccountCard({
  account,
  onPress
}: {
  account: AccountResponse
  onPress?: () => void
}) {
  const role = account.roles.includes('ADMIN')
    ? 'ADMIN'
    : account.roles.includes('MODERATOR')
      ? 'MODERATOR'
      : 'USER'
  const scopes = account.assignments.filter(
    (assignment) => assignment.role === role
  )
  const global = scopes.some((assignment) => assignment.scope === 'GLOBAL')

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className='gap-3 rounded-2xl border border-black-200 bg-black-100 p-4'
    >
      <View className='flex-row items-center gap-3'>
        <Avatar src={account.avatarUrl} name={account.displayName} size={42} />
        <View className='min-w-0 flex-1'>
          <Text numberOfLines={1} className='font-psemibold text-sm text-white'>
            {account.displayName}
          </Text>
          <Text numberOfLines={1} className='mt-1 text-xs text-gray-100'>
            @{account.username}
          </Text>
        </View>
        {onPress ? (
          <Ionicons name='chevron-forward' size={18} color='#FF9C01' />
        ) : null}
      </View>
      <Text selectable numberOfLines={1} className='text-sm text-gray-100'>
        {account.email}
      </Text>
      <View className='flex-row flex-wrap items-center gap-2'>
        <View className='rounded-md bg-blue-600 px-2 py-1'>
          <Text className='font-pmedium text-xs text-white'>
            {accountRoles[role]}
          </Text>
        </View>
        <View
          className='rounded-md px-2 py-1'
          style={{ backgroundColor: accountStatusColors[account.status] }}
        >
          <Text className='font-pmedium text-xs text-white'>
            {accountStatuses[account.status]}
          </Text>
        </View>
      </View>
      {role !== 'USER' ? (
        <Text numberOfLines={2} className='text-xs leading-5 text-gray-100'>
          {global
            ? 'Phạm vi: Toàn hệ thống'
            : 'Chuyên mục: ' +
              scopes.map((item) => item.categoryName).join(', ')}
        </Text>
      ) : null}
      <Text className='text-xs text-gray-100'>
        Tham gia: <RelativeTime date={account.registeredAt} />
      </Text>
    </Pressable>
  )
}
