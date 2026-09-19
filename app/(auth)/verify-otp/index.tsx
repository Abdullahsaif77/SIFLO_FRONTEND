import React, { useRef, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
  Dimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router, useLocalSearchParams } from 'expo-router'

const { width } = Dimensions.get('window')
const Siflo = require('../../../assets/siflo.png')

const OTP_LENGTH = 6

export default function VerifyOtpScreen() {
  const params = useLocalSearchParams<{ email?: string }>()

  const [email, setEmail] = useState(params.email ?? '')
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''))
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [resent, setResent] = useState(false)

  const inputs = useRef<(TextInput | null)[]>([])

  const handleChange = (text: string, index: number) => {
    // Only digits
    const digit = text.replace(/[^0-9]/g, '')
    if (!digit) {
      // Handle backspace on empty field → move focus back
      const next = [...otp]
      next[index] = ''
      setOtp(next)
      if (index > 0) inputs.current[index - 1]?.focus()
      return
    }

    const next = [...otp]
    // If user pastes multiple digits, spread them across boxes
    const chars = digit.split('')
    for (let i = 0; i < chars.length && index + i < OTP_LENGTH; i++) {
      next[index + i] = chars[i]
    }
    setOtp(next)

    // Move focus to the next empty box
    const lastFilled = Math.min(index + chars.length, OTP_LENGTH - 1)
    inputs.current[lastFilled]?.focus()
  }

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus()
    }
  }

  const handleVerify = () => {
    const code = otp.join('')
    if (code.length !== OTP_LENGTH) {
      setError('Please enter all 6 digits')
      return
    }
    if (!email.trim()) {
      setError('Missing email')
      return
    }
    setError('')

    // TODO: wire up to backend POST with { email, otp: code }
    console.log('VERIFY', { email: email.trim().toLowerCase(), otp: code })
  }

  const handleResend = () => {
    // TODO: wire up to backend resend endpoint with { email }
    setResent(true)
    setTimeout(() => setResent(false), 3000)
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 28, paddingTop: 8, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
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
            <Image
              source={Siflo}
              style={{ width: width * 0.85, height: 160 }}
              resizeMode="contain"
            />
          </View>

          {/* Header */}
          <Text className="text-[11px] font-bold tracking-[2px] text-emerald-500 mb-2">
            VERIFY EMAIL
          </Text>
          <Text className="text-[26px] font-bold text-gray-900 mb-2">Enter the code</Text>
          <Text className="text-sm text-gray-500 leading-5 mb-8">
            We sent a 6-digit code to{' '}
            <Text className="text-gray-900 font-semibold">{email || 'your email'}</Text>.
          </Text>

          {/* Email (editable, in case it's not prefilled) */}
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
              />
            </View>
          </View>

          {/* OTP boxes */}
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
                  maxLength={OTP_LENGTH} // allows paste
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  selectTextOnFocus
                />
              ))}
            </View>
            {error ? <Text className="text-[12px] text-red-500 mt-2">{error}</Text> : null}
          </View>

          {/* Submit */}
          <TouchableOpacity
            className="flex-row items-center justify-center bg-emerald-500 h-14 rounded-[14px] gap-2"
            activeOpacity={0.85}
            onPress={handleVerify}
          >
            <Text className="text-white text-base font-semibold tracking-[0.3px]">Verify</Text>
            <Ionicons name="checkmark-outline" size={18} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Resend */}
          <View className="items-center justify-center py-4 mt-2">
            <Text className="text-sm text-gray-500">
              Didn&apos;t get the code?{' '}
              <Text className="text-emerald-500 font-semibold" onPress={handleResend}>
                Resend
              </Text>
            </Text>
            {resent && (
              <Text className="text-[12px] text-emerald-600 mt-2">A new code is on its way.</Text>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
