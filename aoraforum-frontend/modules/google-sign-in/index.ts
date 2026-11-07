import { requireNativeModule } from 'expo'

interface GoogleSignInModule {
  signIn(serverClientId: string, nonce: string): Promise<string>
}

export default requireNativeModule<GoogleSignInModule>('AoraGoogleSignIn')
