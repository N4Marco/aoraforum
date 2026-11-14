import { Pressable, Text, TextInput, View } from 'react-native'
import { Link } from 'expo-router'

export default function SignInForm({
  email,
  password,
  errors,
  disabled,
  isPasswordVisible,
  onEmailChange,
  onPasswordChange,
  onTogglePassword,
  onSubmit
}: {
  email: string
  password: string
  errors: {
    email?: string
    password?: string
  }
  disabled: boolean
  isPasswordVisible: boolean
  onEmailChange: (value: string) => void
  onPasswordChange: (value: string) => void
  onTogglePassword: () => void
  onSubmit: () => void
}) {
  return (
    <View className='gap-5'>
      <View>
        <Text className='mb-2 font-pmedium text-sm text-white'>Email</Text>
        <TextInput
          value={email}
          onChangeText={onEmailChange}
          editable={!disabled}
          autoCapitalize='none'
          autoComplete='email'
          autoCorrect={false}
          keyboardType='email-address'
          maxLength={320}
          placeholder='ban@example.com'
          placeholderTextColor='#74748A'
          returnKeyType='next'
          textContentType='emailAddress'
          className={`h-14 rounded-2xl border bg-black-100 px-4 font-pregular text-base text-white ${errors.email ? 'border-red-500' : 'border-black-200'}`}
        />
        {errors.email ? (
          <Text className='mt-2 font-pregular text-xs text-red-400'>
            {errors.email}
          </Text>
        ) : null}
      </View>

      <View>
        <Text className='mb-2 font-pmedium text-sm text-white'>Mật khẩu</Text>
        <View
          className={`h-14 flex-row items-center rounded-2xl border bg-black-100 ${errors.password ? 'border-red-500' : 'border-black-200'}`}
        >
          <TextInput
            value={password}
            onChangeText={onPasswordChange}
            editable={!disabled}
            autoCapitalize='none'
            autoComplete='current-password'
            autoCorrect={false}
            maxLength={72}
            placeholder='Nhập mật khẩu'
            placeholderTextColor='#74748A'
            returnKeyType='done'
            secureTextEntry={!isPasswordVisible}
            textContentType='password'
            onSubmitEditing={onSubmit}
            className='h-full flex-1 px-4 font-pregular text-base text-white'
          />
          <Pressable
            accessibilityRole='button'
            accessibilityLabel={
              isPasswordVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'
            }
            disabled={disabled}
            hitSlop={8}
            onPress={onTogglePassword}
            className='h-full justify-center px-4'
          >
            <Text className='font-pmedium text-xs text-secondary'>
              {isPasswordVisible ? 'Ẩn' : 'Hiện'}
            </Text>
          </Pressable>
        </View>
        {errors.password ? (
          <Text className='mt-2 font-pregular text-xs text-red-400'>
            {errors.password}
          </Text>
        ) : null}

        <Link href='/forgot-password' asChild>
          <Pressable
            accessibilityRole='link'
            disabled={disabled}
            className='mt-3 self-end py-1'
          >
            <Text className='font-pmedium text-sm text-secondary'>
              Quên mật khẩu?
            </Text>
          </Pressable>
        </Link>
      </View>
    </View>
  )
}
