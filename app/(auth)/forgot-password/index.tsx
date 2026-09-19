import React, { useState } from 'react'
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
import { router } from 'expo-router'

const { width } = Dimensions.get('window')
const Siflo = require('../../../assets/siflo.png')

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  const handleSend = () => {
    // TODO: wire up to backend POST with { email }
    setSent(true)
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
            RESET PASSWORD
          </Text>
          <Text className="text-[26px] font-bold text-gray-900 mb-2">Forgot your password?</Text>
          <Text className="text-sm text-gray-500 leading-5 mb-8">
            No worries. Enter the email tied to your account and we&apos;ll send you a reset link.
          </Text>

          {/* Email */}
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

          {/* Submit */}
          <TouchableOpacity
            className="flex-row items-center justify-center bg-emerald-500 h-14 rounded-[14px] gap-2"
            activeOpacity={0.85}
            onPress={handleSend}
          >
            <Text className="text-white text-base font-semibold tracking-[0.3px]">
              Send reset link
            </Text>
            <Ionicons name="paper-plane-outline" size={18} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Success message */}
          {sent && (
            <View className="flex-row items-center bg-emerald-50 border border-emerald-200 rounded-xl px-[14px] py-3 mt-4 gap-[10px]">
              <Ionicons name="checkmark-circle-outline" size={18} color="#10B981" />
              <Text className="flex-1 text-[13px] text-emerald-700 leading-[18px]">
                If that email exists, a reset link is on its way. Check your inbox.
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
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
