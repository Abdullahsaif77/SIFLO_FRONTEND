import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  Dimensions,
  Keyboard,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useForgotPasswordMutation } from '../../../store/api/authApi'

const { width } = Dimensions.get('window')
const Siflo = require('../../../assets/siflo.png')

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  const [forgotPassword, { isLoading, isError, error }] = useForgotPasswordMutation()

  const handleSend = async () => {
    if (isLoading) return
    Keyboard.dismiss()

    try {
      const response = await forgotPassword({ email }).unwrap()
      setSent(true)
      if (response?.message === 'OTP sent to your email' || response?.success === true) {
        setTimeout(() => {
          router.push({
            pathname: '/(auth)/verify-otp',
            params: { email },
          })
        }, 600)
      }
    } catch (err) {
      console.log(err)
    }
  }

  const disabled = isLoading || !email.trim()

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      <KeyboardAwareScrollView
        enableOnAndroid
        enableAutomaticScroll
        extraScrollHeight={24}
        extraHeight={120}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        showsVerticalScrollIndicator={false}
        enableResetScrollToCoords={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 28,
          paddingTop: 8,
          paddingBottom: 40,
        }}
      >
        {/* Back button */}
        <TouchableOpacity
          className="w-10 h-10 rounded-full items-center justify-center bg-gray-100 mb-4"
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>

        {/* Big Logo */}
        <View className="items-center justify-center mt-2 mb-8">
          <Image source={Siflo} style={{ width: width * 0.85, height: 160 }} resizeMode="contain" />
        </View>

        {/* Header */}
        <Text className="text-[11px] font-bold tracking-[2px] text-emerald-500 mb-2">
          RESET PASSWORD
        </Text>
        <Text className="text-[26px] font-bold text-gray-900 mb-2">Forgot your password?</Text>
        <Text className="text-sm text-gray-500 leading-5 mb-8">
          No worries. Enter the email tied to your account and we&apos;ll send you a reset link.
        </Text>

        {/* Email */}
        <View className="mb-[18px]">
          <Text className="text-[13px] font-semibold text-gray-700 mb-2">Email</Text>
          <View
            className={`flex-row items-center bg-gray-50 border rounded-xl px-[14px] h-[52px] gap-[10px] ${
              isError ? 'border-red-300' : 'border-gray-200'
            }`}
          >
            <Ionicons name="mail-outline" size={18} color="#9CA3AF" />
            <TextInput
              className="flex-1 text-[15px] text-gray-900 py-0"
              placeholder="you@example.com"
              placeholderTextColor="#9CA3AF"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              returnKeyType="send"
              onSubmitEditing={handleSend}
              editable={!isLoading}
            />
          </View>
        </View>

        {/* Error message */}
        {isError && (
          <View className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4">
            <Text className="text-[13px] text-red-600">
              {error?.data?.message || 'Something went wrong. Please try again.'}
            </Text>
          </View>
        )}

        {/* Submit */}
        <TouchableOpacity
          className="flex-row items-center justify-center bg-emerald-500 h-14 rounded-[14px] gap-2"
          style={{ opacity: disabled ? 0.6 : 1 }}
          activeOpacity={0.85}
          onPress={handleSend}
          disabled={disabled}
        >
          {isLoading ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text className="text-white text-base font-semibold tracking-[0.3px]">
                Sending...
              </Text>
            </>
          ) : (
            <>
              <Text className="text-white text-base font-semibold tracking-[0.3px]">
                Send reset link
              </Text>
              <Ionicons name="paper-plane-outline" size={18} color="#FFFFFF" />
            </>
          )}
        </TouchableOpacity>

        {/* Success message */}
        {sent && !isLoading && (
          <View className="flex-row items-center bg-emerald-50 border border-emerald-200 rounded-xl px-[14px] py-3 mt-4 gap-[10px]">
            <Ionicons name="checkmark-circle-outline" size={18} color="#10B981" />
            <Text className="flex-1 text-[13px] text-emerald-700 leading-[18px]">
              If that email exists, a code is on its way. Check your inbox.
            </Text>
          </View>
        )}

        {/* Back to sign in */}
        <TouchableOpacity
          className="items-center justify-center py-4 mt-2"
          activeOpacity={0.6}
          onPress={() => router.replace('/(auth)/login')}
        >
          <Text className="text-sm text-gray-500">
            Remembered it? <Text className="text-emerald-500 font-semibold">Back to sign in</Text>
          </Text>
        </TouchableOpacity>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  )
}
