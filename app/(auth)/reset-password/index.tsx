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
import { router, useLocalSearchParams } from 'expo-router'

const { width } = Dimensions.get('window')
const Siflo = require('../../../assets/siflo.png')

export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ token?: string }>()

  const [resetToken, setResetToken] = useState(params.token ?? '')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [done, setDone] = useState(false)

  const handleReset = () => {
    if (!resetToken.trim()) return
    if (!password || password.length < 6) return
    if (password !== confirmPassword) return

    // TODO: wire up to backend POST with { resetToken, password }
    setDone(true)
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
            NEW PASSWORD
          </Text>
          <Text className="text-[26px] font-bold text-gray-900 mb-2">Set a new password</Text>
          <Text className="text-sm text-gray-500 leading-5 mb-8">
            Choose a strong password you haven&apos;t used before.
          </Text>

          {/* Reset token (auto-filled from the link, but editable) */}
          <View className="mb-[18px]">
            <Text className="text-[13px] font-semibold text-gray-700 mb-2">Reset token</Text>
            <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-xl px-[14px] h-[52px] gap-[10px]">
              <Ionicons name="key-outline" size={18} color="#9CA3AF" />
              <TextInput
                className="flex-1 text-[15px] text-gray-900 py-0"
                placeholder="Paste your reset token"
                placeholderTextColor="#9CA3AF"
                value={resetToken}
                onChangeText={setResetToken}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          {/* New password */}
          <View className="mb-[18px]">
            <Text className="text-[13px] font-semibold text-gray-700 mb-2">New password</Text>
            <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-xl px-[14px] h-[52px] gap-[10px]">
              <Ionicons name="lock-closed-outline" size={18} color="#9CA3AF" />
              <TextInput
                className="flex-1 text-[15px] text-gray-900 py-0"
                placeholder="At least 6 characters"
                placeholderTextColor="#9CA3AF"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity onPress={() => setShowPassword((s) => !s)}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color="#9CA3AF"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirm password */}
          <View className="mb-[18px]">
            <Text className="text-[13px] font-semibold text-gray-700 mb-2">Confirm password</Text>
            <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-xl px-[14px] h-[52px] gap-[10px]">
              <Ionicons name="lock-closed-outline" size={18} color="#9CA3AF" />
              <TextInput
                className="flex-1 text-[15px] text-gray-900 py-0"
                placeholder="Re-enter your password"
                placeholderTextColor="#9CA3AF"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirm}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity onPress={() => setShowConfirm((s) => !s)}>
                <Ionicons
                  name={showConfirm ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color="#9CA3AF"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Submit */}
          <TouchableOpacity
            className="flex-row items-center justify-center bg-emerald-500 h-14 rounded-[14px] gap-2"
            activeOpacity={0.85}
            onPress={handleReset}
          >
            <Text className="text-white text-base font-semibold tracking-[0.3px]">
              Reset password
            </Text>
            <Ionicons name="checkmark-outline" size={18} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Success message */}
          {done && (
            <View className="flex-row items-center bg-emerald-50 border border-emerald-200 rounded-xl px-[14px] py-3 mt-4 gap-[10px]">
              <Ionicons name="checkmark-circle-outline" size={18} color="#10B981" />
              <Text className="flex-1 text-[13px] text-emerald-700 leading-[18px]">
                Password reset successfully. You can now sign in.
              </Text>
            </View>
          )}

          {/* Back to sign in */}
          <TouchableOpacity
            className="items-center justify-center py-4 mt-2"
            activeOpacity={0.6}
            onPress={() => router.replace('/(auth)/sign-in')}
          >
            <Text className="text-sm text-gray-500">
              Back to <Text className="text-emerald-500 font-semibold">Sign in</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
