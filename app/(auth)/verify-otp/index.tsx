import React, { useRef, useState, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  Dimensions,
  Keyboard,
  ActivityIndicator,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { Ionicons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'
import * as SecureStore from 'expo-secure-store'
import { useVerifyOtpMutation, useForgotPasswordMutation } from '../../../store/api/authApi'

const { width } = Dimensions.get('window')
const Siflo = require('../../../assets/siflo.png') as number

const OTP_LENGTH = 6

type TextInputRef = TextInput | null

export default function VerifyOtpScreen(): React.JSX.Element {
  const params = useLocalSearchParams<{ email?: string }>()
  const initialEmail: string = typeof params.email === 'string' ? params.email : ''

  const [email, setEmail] = useState<string>(initialEmail)
  const [otp, setOtp] = useState<string[]>(() => Array<string>(OTP_LENGTH).fill(''))
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null)
  const [error, setError] = useState<string>('')
  const [resent, setResent] = useState<boolean>(false)
  const [cooldown, setCooldown] = useState<number>(0)

  const inputs = useRef<TextInputRef[]>([])

  const [verifyOtp, { isLoading: isVerifying, isError: isVerifyError, error: verifyError }] =
    useVerifyOtpMutation()

  const [resendOtp, { isLoading: isResending }] = useForgotPasswordMutation()

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  const handleVerify = async (overrideCode?: string): Promise<void> => {
    const code = overrideCode ?? otp.join('')
    Keyboard.dismiss()

    if (code.length !== OTP_LENGTH) {
      setError('Please enter all 6 digits')
      return
    }
    if (!email.trim()) {
      setError('Missing email')
      return
    }

    setError('')

    try {
      const response = await verifyOtp({
        email: email.trim().toLowerCase(),
        otp: code,
      }).unwrap()

      if (response?.resetToken) {
        await SecureStore.setItemAsync('resetToken', response.resetToken)
      }

      router.replace('/(auth)/reset-password')
    } catch (err) {
      setOtp(Array<string>(OTP_LENGTH).fill(''))
      inputs.current[0]?.focus()

      const message =
        typeof err === 'object' && err !== null && 'data' in err
          ? (err as { data?: { message?: string } }).data?.message
          : undefined

      console.log('Verify failed:', message ?? err)
    }
  }

  const handleChange = (text: string, index: number): void => {
    const digit = text.replace(/[^0-9]/g, '')

    if (!digit) {
      const next = [...otp]
      next[index] = ''
      setOtp(next)
      if (index > 0) inputs.current[index - 1]?.focus()
      return
    }

    const next = [...otp]
    const chars = digit.split('')
    for (let i = 0; i < chars.length && index + i < OTP_LENGTH; i++) {
      next[index + i] = chars[i]
    }
    setOtp(next)

    const lastFilled = Math.min(index + chars.length, OTP_LENGTH - 1)
    inputs.current[lastFilled]?.focus()

    const fullCode = next.join('')
    if (fullCode.length === OTP_LENGTH && !isVerifying) {
      void handleVerify(fullCode)
    }
  }

  const handleKeyPress = (
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number
  ): void => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  const handleResend = async (): Promise<void> => {
    if (isResending || cooldown > 0) return
    if (!email.trim()) {
      setError('Missing email')
      return
    }

    setError('')

    try {
      await resendOtp({ email: email.trim().toLowerCase() }).unwrap()
      setResent(true)
      setCooldown(30)
      setTimeout(() => setResent(false), 3000)
    } catch (err) {
      console.log('Resend failed:', err)
    }
  }

  const isBusy = isVerifying || isResending
  const canVerify = otp.every((d) => d !== '') && !isBusy
  const canResend = !isBusy && cooldown === 0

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
        <TouchableOpacity
          className="w-10 h-10 rounded-full items-center justify-center bg-gray-100 mb-4"
          onPress={() => router.back()}
          activeOpacity={0.7}
          disabled={isBusy}
          style={{ opacity: isBusy ? 0.5 : 1 }}
        >
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>

        <View className="items-center justify-center mt-2 mb-8">
          <Image source={Siflo} style={{ width: width * 0.85, height: 160 }} resizeMode="contain" />
        </View>

        <Text className="text-[11px] font-bold tracking-[2px] text-emerald-500 mb-2">
          VERIFY EMAIL
        </Text>
        <Text className="text-[26px] font-bold text-gray-900 mb-2">Enter the code</Text>
        <Text className="text-sm text-gray-500 leading-5 mb-8">
          We sent a 6-digit code to{' '}
          <Text className="text-gray-900 font-semibold">{email || 'your email'}</Text>.
        </Text>

        <View className="mb-[18px]">
          <Text className="text-[13px] font-semibold text-gray-700 mb-2">Email</Text>
          <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-xl px-[14px] h-[52px] gap-[10px]">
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
              editable={!isBusy}
            />
          </View>
        </View>

        <View className="mb-[18px]">
          <Text className="text-[13px] font-semibold text-gray-700 mb-2">Verification code</Text>
          <View className="flex-row justify-between">
            {otp.map((digit, index) => (
              <TextInput
                key={index}
                ref={(el) => {
                  inputs.current[index] = el
                }}
                className={`w-[48px] h-[56px] text-center text-[20px] font-semibold text-gray-900 rounded-xl border ${
                  focusedIndex === index
                    ? 'border-emerald-500 bg-emerald-50'
                    : 'border-gray-200 bg-gray-50'
                }`}
                value={digit}
                onChangeText={(t) => handleChange(t, index)}
                onKeyPress={(e) => handleKeyPress(e, index)}
                onFocus={() => setFocusedIndex(index)}
                onBlur={() => setFocusedIndex(null)}
                keyboardType="number-pad"
                maxLength={OTP_LENGTH}
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                selectTextOnFocus
                editable={!isVerifying}
              />
            ))}
          </View>

          {error ? <Text className="text-[12px] text-red-500 mt-2">{error}</Text> : null}

          {isVerifyError && (
            <View className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mt-3">
              <Text className="text-[13px] text-red-600">
                {verifyError?.data?.message ?? 'Invalid code. Please check and try again.'}
              </Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          className="flex-row items-center justify-center bg-emerald-500 h-14 rounded-[14px] gap-2"
          style={{ opacity: canVerify ? 1 : 0.6 }}
          activeOpacity={0.85}
          onPress={() => void handleVerify()}
          disabled={!canVerify}
        >
          {isVerifying ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text className="text-white text-base font-semibold tracking-[0.3px]">
                Verifying...
              </Text>
            </>
          ) : (
            <>
              <Text className="text-white text-base font-semibold tracking-[0.3px]">Verify</Text>
              <Ionicons name="checkmark-outline" size={18} color="#FFFFFF" />
            </>
          )}
        </TouchableOpacity>

        <View className="items-center justify-center py-4 mt-2">
          <Text className="text-sm text-gray-500">
            Didn&apos;t get the code?{' '}
            <Text
              className={`font-semibold ${canResend ? 'text-emerald-500' : 'text-gray-400'}`}
              onPress={canResend ? () => void handleResend() : undefined}
            >
              {isResending ? 'Sending...' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend'}
            </Text>
          </Text>
          {resent && (
            <Text className="text-[12px] text-emerald-600 mt-2">A new code is on its way.</Text>
          )}
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  )
}
