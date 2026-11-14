import {
  ActivityIndicator,
  Linking,
  ScrollView,
  Switch,
  Text,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import ScreenHeader from '@/shared/ui/ScreenHeader'
import ActionButton from '@/shared/ui/ActionButton'
import useNotificationSettings from '@/features/notification/hooks/useNotificationSettings'

export default function NotificationSettingsScreen() {
  const {
    permission,
    pushError,
    community,
    loading,
    busy,
    registering,
    error,
    load,
    save,
    enable
  } = useNotificationSettings()
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <ScreenHeader title='Cài đặt thông báo' />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 20 }}>
        <View className='gap-3 rounded-xl border border-black-200 bg-black-100 p-4'>
          <Text className='font-psemibold text-base text-white'>
            Thông báo trên thiết bị
          </Text>
          <Text className='text-sm text-gray-100'>
            {permission
              ? 'Đã cho phép thông báo.'
              : 'Chưa cho phép thông báo trên thiết bị này.'}
          </Text>
          {pushError ? (
            <Text className='text-xs leading-5 text-red-300'>{pushError}</Text>
          ) : null}
          {!permission || pushError ? (
            <ActionButton
              title={
                registering
                  ? 'Đang đăng ký thông báo...'
                  : permission
                    ? 'Thử đăng ký lại thiết bị'
                    : 'Bật thông báo'
              }
              icon='notifications-outline'
              primary
              disabled={registering}
              onPress={() => void enable()}
            />
          ) : null}
          <ActionButton
            title='Mở cài đặt thiết bị'
            icon='settings-outline'
            onPress={() => void Linking.openSettings()}
          />
        </View>
        {error ? (
          <View className='gap-3'>
            <Text className='text-red-300'>{error}</Text>
            <ActionButton title='Thử lại' onPress={() => void load()} />
          </View>
        ) : null}
        {loading ? (
          <ActivityIndicator color='#FF9C01' />
        ) : (
          <View className='gap-3 rounded-xl border border-black-200 p-4'>
            <View className='flex-row items-center justify-between gap-3'>
              <Text className='flex-1 font-psemibold text-sm text-white'>
                Thông báo chung từ Admin
              </Text>
              <Switch
                accessibilityLabel='Nhận thông báo đẩy chung từ Admin'
                value={community}
                disabled={busy || !!error}
                onValueChange={(value) => void save(value)}
                trackColor={{ true: '#FF9C01' }}
              />
            </View>
            <Text className='text-xs leading-5 text-gray-100'>
              Tắt thông báo đẩy chung. Thông báo vẫn xuất hiện trong ứng dụng.
            </Text>
          </View>
        )}
        <Text className='text-sm leading-6 text-gray-100'>
          Kết quả duyệt bài, xử lý vi phạm, khiếu nại, thay đổi bảo mật, quyền
          tài khoản và lịch bảo trì vẫn được gửi khi thiết bị cho phép thông
          báo.
        </Text>
      </ScrollView>
    </SafeAreaView>
  )
}
