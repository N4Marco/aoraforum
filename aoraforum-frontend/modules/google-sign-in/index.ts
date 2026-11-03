// Cầu nối Android Credential Manager; backend cung cấp client ID và nonce cho mỗi lượt đăng nhập.
import { requireNativeModule } from 'expo'

interface GoogleSignInModule {
  signIn(serverClientId: string, nonce: string): Promise<string>
}

export default requireNativeModule<GoogleSignInModule>('AoraGoogleSignIn')
