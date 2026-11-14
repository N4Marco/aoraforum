import { useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import ScreenHeader from '@/shared/ui/ScreenHeader'
import AdminAccountCard from '@/features/administration/components/AdminAccountCard'
import useAdminAccounts from '@/features/administration/hooks/useAdminAccounts'
import ModerationChoices from '@/features/moderation/components/ModerationChoices'
import ActionButton from '@/shared/ui/ActionButton'
import {
  accountRoles,
  accountStatuses,
  assignableRoles,
  eligibleAccountStatuses
} from '@/features/administration/constants/administration'
import type { AssignableRole } from '@/features/administration/model/types'
import type { UserStatus } from '@/features/auth/enums/UserStatus'

export default function AdminAccountsScreen() {
  const router = useRouter()
  const accounts = useAdminAccounts()
  const [filters, setFilters] = useState(false)
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <ScreenHeader title='Quản lý quyền hệ thống' />
      <View className='gap-3 border-b border-black-200 px-4 pb-4'>
        <View className='flex-row items-center rounded-xl border border-black-200 bg-black-100 pl-3'>
          <Ionicons name='search-outline' size={20} color='#74748A' />
          <TextInput
            value={accounts.query}
            onChangeText={accounts.setQuery}
            maxLength={320}
            placeholder='Tên, tên người dùng hoặc email'
            placeholderTextColor='#74748A'
            autoCapitalize='none'
            autoCorrect={false}
            className='h-12 min-w-0 flex-1 px-3 text-sm text-white'
          />
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Bộ lọc tài khoản'
            accessibilityState={{ expanded: filters }}
            onPress={() => setFilters(!filters)}
            className='h-12 w-12 items-center justify-center'
          >
            <Ionicons
              name='options-outline'
              size={22}
              color={accounts.role || accounts.status ? '#FF9C01' : '#CDCDE0'}
            />
          </Pressable>
        </View>
        {filters ? (
          <>
            <Text className='text-xs text-gray-100'>Vai trò</Text>
            <ModerationChoices
              options={{ '': 'Tất cả', ...assignableRoles }}
              value={accounts.role}
              onChange={(value) =>
                accounts.setRole(value as AssignableRole | '')
              }
            />
            <Text className='text-xs text-gray-100'>Trạng thái</Text>
            <ModerationChoices
              options={{ '': 'Tất cả', ...eligibleAccountStatuses }}
              value={accounts.status}
              onChange={(value) => accounts.setStatus(value as UserStatus | '')}
            />
          </>
        ) : accounts.role || accounts.status ? (
          <Text className='text-xs text-secondary'>
            {accounts.role ? accountRoles[accounts.role] : 'Tất cả vai trò'} ·{' '}
            {accounts.status
              ? accountStatuses[accounts.status]
              : 'Tất cả trạng thái'}
          </Text>
        ) : null}
      </View>
      <FlatList
        data={accounts.items}
        keyExtractor={(item) => item.id}
        refreshing={accounts.refreshing}
        onRefresh={() => void accounts.refresh()}
        onEndReached={accounts.more}
        onEndReachedThreshold={0.4}
        keyboardShouldPersistTaps='handled'
        keyboardDismissMode='on-drag'
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 40,
          width: '100%',
          maxWidth: 880,
          alignSelf: 'center'
        }}
        ItemSeparatorComponent={() => <View className='h-3' />}
        renderItem={({ item }) => (
          <AdminAccountCard
            account={item}
            onPress={() =>
              router.push({
                pathname: '/admin-account',
                params: { id: item.id }
              })
            }
          />
        )}
        ListEmptyComponent={
          !accounts.loading && !accounts.error ? (
            <Text className='py-12 text-center text-gray-100'>
              Không có tài khoản phù hợp.
            </Text>
          ) : null
        }
        ListFooterComponent={
          <View className='gap-3 py-4'>
            {accounts.loading ? <ActivityIndicator color='#FF9C01' /> : null}
            {accounts.error ? (
              <>
                <Text className='text-sm text-red-300'>{accounts.error}</Text>
                <ActionButton
                  title='Thử lại'
                  onPress={() => void accounts.retry()}
                />
              </>
            ) : null}
          </View>
        }
      />
    </SafeAreaView>
  )
}
