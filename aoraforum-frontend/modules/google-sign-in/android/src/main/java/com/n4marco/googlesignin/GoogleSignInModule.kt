package com.n4marco.googlesignin

import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Mở màn chọn tài khoản Google của Android và trả ID token gắn với nonce backend. */
class GoogleSignInModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AoraGoogleSignIn")

    AsyncFunction("signIn") Coroutine { serverClientId: String, nonce: String ->
      val activity = appContext.currentActivity
        ?: throw CodedException("ERR_GOOGLE_UNAVAILABLE", "Không thể mở đăng nhập Google. Vui lòng thử lại.", null)
      val option = GetSignInWithGoogleOption.Builder(serverClientId)
        .setNonce(nonce)
        .build()
      val request = GetCredentialRequest.Builder()
        .addCredentialOption(option)
        .build()

      try {
        val credential = CredentialManager.create(activity)
          .getCredential(activity, request).credential
        if (credential !is CustomCredential ||
          credential.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
          throw CodedException("ERR_GOOGLE_SIGN_IN", "Không thể xác minh đăng nhập Google. Vui lòng thử lại.", null)
        }
        GoogleIdTokenCredential.createFrom(credential.data).idToken
      } catch (exception: GetCredentialCancellationException) {
        throw CodedException("ERR_GOOGLE_CANCELLED", "Bạn đã hủy đăng nhập Google.", exception)
      } catch (exception: NoCredentialException) {
        throw CodedException("ERR_GOOGLE_NO_ACCOUNT", "Vui lòng thêm tài khoản Google trên thiết bị rồi thử lại.", exception)
      } catch (exception: Exception) {
        throw CodedException("ERR_GOOGLE_SIGN_IN", "Không thể đăng nhập Google. Vui lòng thử lại hoặc chọn cách khác.", exception)
      }
    }
  }
}
