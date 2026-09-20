import React, { useEffect, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  Dimensions,
  ActivityIndicator,
  Keyboard,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useResetPasswordMutation } from '../../../store/api/authApi'
import * as SecureStore from 'expo-secure-store'

const { width } = Dimensions.get('window')
const Siflo = require('../../../assets/siflo.png') as number

export default function ResetPasswordScreen(): React.JSX.Element {
  const [resetToken, setResetToken] = useState<string>('')
  const [password, setPassword] = useState<string>('')
  const [confirmPassword, setConfirmPassword] = useState<string>('')
  const [showPassword, setShowPassword] = useState<boolean>(false)
  const [showConfirm, setShowConfirm] = useState<boolean>(false)
  const [localError, setLocalError] = useState<string>('')
  const [done, setDone] = useState<boolean>(false)

  const [resetPassword, { isLoading, isError, error }] = useResetPasswordMutation()

  useEffect(() => {
    const getToken = async (): Promise<void> => {
      const token = await SecureStore.getItemAsync('resetToken')
      setResetToken(token ?? '')
    }
    void getToken()
  }, [])

  const handleReset = async (): Promise<void> => {
    Keyboard.dismiss()
    setLocalError('')

    if (!resetToken.trim()) {
      setLocalError('Reset token is missing.')
      return
    }
    if (!password || password.length < 6) {
      setLocalError('Password must be at least 6 characters.')
      return
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.')
      return
    }

    try {
      await resetPassword({
        resetToken: resetToken.trim(),
        password,
      }).unwrap()

      setDone(true)
      await SecureStore.deleteItemAsync('resetToken')
      setTimeout(() => router.replace('/(auth)/login'), 1200)
    } catch (err) {
      console.log('Reset failed:', err)
    }
  }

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
          disabled={isLoading}
          style={{ opacity: isLoading ? 0.5 : 1 }}
        >
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>

        <View className="items-center justify-center mt-2 mb-8">
          <Image source={Siflo} style={{ width: width * 0.85, height: 160 }} resizeMode="contain" />
        </View>

        <Text className="text-[11px] font-bold tracking-[2px] text-emerald-500 mb-2">
          NEW PASSWORD
        </Text>
        <Text className="text-[26px] font-bold text-gray-900 mb-2">Set a new password</Text>
        <Text className="text-sm text-gray-500 leading-5 mb-8">
          Choose a strong password you haven&apos;t used before.
        </Text>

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
              editable={!isLoading}
            />
          </View>
        </View>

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
              editable={!isLoading}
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
              editable={!isLoading}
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

        {localError ? <Text className="text-[12px] text-red-500 mb-3">{localError}</Text> : null}

        {isError && (
          <View className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4">
            <Text className="text-[13px] text-red-600">
              {error?.data?.message ?? 'Could not reset password. Try again.'}
            </Text>
          </View>
        )}

        <TouchableOpacity
          className="flex-row items-center justify-center bg-emerald-500 h-14 rounded-[14px] gap-2"
          style={{ opacity: isLoading ? 0.6 : 1 }}
          activeOpacity={0.85}
          onPress={() => void handleReset()}
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text className="text-white text-base font-semibold tracking-[0.3px]">
                Resetting...
              </Text>
            </>
          ) : (
            <>
              <Text className="text-white text-base font-semibold tracking-[0.3px]">
                Reset password
              </Text>
              <Ionicons name="checkmark-outline" size={18} color="#FFFFFF" />
            </>
          )}
        </TouchableOpacity>

        {done && (
          <View className="flex-row items-center bg-emerald-50 border border-emerald-200 rounded-xl px-[14px] py-3 mt-4 gap-[10px]">
            <Ionicons name="checkmark-circle-outline" size={18} color="#10B981" />
            <Text className="flex-1 text-[13px] text-emerald-700 leading-[18px]">
              Password reset successfully. You can now sign in.
            </Text>
          </View>
        )}

        <TouchableOpacity
          className="items-center justify-center py-4 mt-2"
          activeOpacity={0.6}
          onPress={() => router.replace('/(auth)/login')}
        >
          <Text className="text-sm text-gray-500">
            Back to <Text className="text-emerald-500 font-semibold">Sign in</Text>
          </Text>
        </TouchableOpacity>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  )
}
