import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Text,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import RefreshScrollView from '@/shared/ui/RefreshScrollView'
import ActionButton from '@/shared/ui/ActionButton'
import DeadlineText from '@/shared/ui/DeadlineText'
import RelativeTime from '@/shared/ui/RelativeTime'
import useAdminAccount from '@/features/administration/hooks/useAdminAccount'
import { accountRoles } from '@/features/administration/constants/administration'
import ScreenHeader from '@/shared/ui/ScreenHeader'
import AdminAccountCard from '@/features/administration/components/AdminAccountCard'
import AccountPermissionForm from '@/features/administration/components/AccountPermissionForm'

export default function AdminAccountScreen({ id }: { id: string }) {
  const resource = useAdminAccount(id)
  const account = resource.account
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <ScreenHeader title='Phân quyền tài khoản' />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className='flex-1'
      >
        <RefreshScrollView
          onRefresh={resource.load}
          refreshDisabled={resource.loading}
          keyboardShouldPersistTaps='handled'
          keyboardDismissMode='on-drag'
          contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
        >
          <View
            className='w-full gap-5'
            style={{ maxWidth: 880, alignSelf: 'center' }}
          >
            {resource.loading ? <ActivityIndicator color='#FF9C01' /> : null}
            {resource.error ? (
              <View className='gap-3'>
                <Text
                  accessibilityRole='alert'
                  className='text-sm text-red-300'
                >
                  {resource.error}
                </Text>
                <ActionButton
                  title='Thử lại'
                  onPress={() => void resource.load()}
                />
              </View>
            ) : null}
            {account ? (
              <>
                <AdminAccountCard account={account} />
                {account.assignments.length ? (
                  <View className='gap-3'>
                    <Text className='font-psemibold text-base text-white'>
                      Quyền hiện tại
                    </Text>
                    {account.assignments.map((assignment) => (
                      <View
                        key={assignment.id}
                        className='gap-2 rounded-xl border border-black-200 bg-black-100 p-3'
                      >
                        <Text className='font-pmedium text-sm text-white'>
                          {accountRoles[assignment.role]} ·{' '}
                          {assignment.scope === 'CATEGORY'
                            ? assignment.categoryName
                            : assignment.scope === 'OWN'
                              ? 'Cá nhân'
                              : 'Toàn hệ thống'}
                        </Text>
                        <Text className='text-xs text-gray-100'>
                          Cấp bởi @{assignment.assignedBy} ·{' '}
                          <RelativeTime date={assignment.validFrom} />
                        </Text>
                        {assignment.validUntil ? (
                          <DeadlineText
                            expiresAt={assignment.validUntil}
                            label='Thời hạn quyền'
                            expiredLabel='Quyền đã hết hạn. Tải lại để cập nhật.'
                          />
                        ) : (
                          <Text className='text-xs text-gray-100'>
                            Không có thời hạn
                          </Text>
                        )}
                      </View>
                    ))}
                  </View>
                ) : null}
                {account.canChangeRoles ? (
                  <AccountPermissionForm
                    key={account.permissionVersion}
                    account={account}
                    categories={resource.categories}
                    disabled={resource.loading}
                    onSaved={resource.setAccount}
                    onReload={resource.load}
                  />
                ) : (
                  <Text className='rounded-xl border border-black-200 p-4 text-sm leading-6 text-gray-100'>
                    {account.blockedReason}
                  </Text>
                )}
              </>
            ) : null}
          </View>
        </RefreshScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
