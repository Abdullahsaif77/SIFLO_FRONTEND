import React, { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, Image, Dimensions, Keyboard } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useLoginMutation } from '../../../store/api/authApi'
import * as SecureStore from 'expo-secure-store'

const { width } = Dimensions.get('window')
const Siflo = require('../../../assets/siflo.png')

export default function SignInScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [login, { isLoading, isError, error }] = useLoginMutation()

  const handleLogin = async () => {
    Keyboard.dismiss()
    try {
      const response = await login({ email, password }).unwrap()

      if (response.token) {
        await SecureStore.setItemAsync('token', response.token)
        const savedToken = await SecureStore.getItemAsync('token')

        console.log('========================')
        console.log('TOKEN FROM SECURE STORE:', savedToken)
        console.log('========================')
        router.replace('/(tabs)')
      }
    } catch (err) {
      console.log(err)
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
        enableResetScrollToCoords={false} // keep position when keyboard closes

        // Layout: same padding as before, no KeyboardAvoidingView needed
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
          WELCOME BACK
        </Text>
        <Text className="text-[26px] font-bold text-gray-900 mb-2">Sign in to Siflo</Text>
        <Text className="text-sm text-gray-500 leading-5 mb-8">
          Enter your credentials to access your store.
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
              returnKeyType="next"
              textContentType="emailAddress"
            />
          </View>
        </View>

        {/* Password */}
        <View className="mb-[18px]">
          <Text className="text-[13px] font-semibold text-gray-700 mb-2">Password</Text>
          <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-xl px-[14px] h-[52px] gap-[10px]">
            <Ionicons name="lock-closed-outline" size={18} color="#9CA3AF" />
            <TextInput
              className="flex-1 text-[15px] text-gray-900 py-0"
              placeholder="Enter your password"
              placeholderTextColor="#9CA3AF"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              textContentType="password"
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

        {/* Forgot password */}
        <TouchableOpacity
          className="self-end py-1 mb-5"
          activeOpacity={0.6}
          onPress={() => router.push('/(auth)/forgot-password')}
        >
          <Text className="text-[13px] font-semibold text-emerald-500">Forgot password?</Text>
        </TouchableOpacity>

        {/* Error */}
        {isError && (
          <View className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4">
            <Text className="text-[13px] text-red-600">
              {error.message || 'Invalid email or password.'}
            </Text>
          </View>
        )}

        {/* Submit */}
        <TouchableOpacity
          className="flex-row items-center justify-center bg-emerald-500 h-14 rounded-[14px] gap-2"
          style={{ opacity: isLoading ? 0.7 : 1 }}
          activeOpacity={0.85}
          onPress={handleLogin}
          disabled={isLoading}
        >
          <Text className="text-white text-base font-semibold tracking-[0.3px]">
            {isLoading ? 'Signing in...' : 'Sign in'}
          </Text>
          {!isLoading && <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
        </TouchableOpacity>

        {/* Register link */}
        <TouchableOpacity
          className="items-center justify-center py-4 mt-2"
          activeOpacity={0.6}
          onPress={() => router.replace('/(auth)/register')}
        >
          <Text className="text-sm text-gray-500">
            Don&apos;t have an account?{' '}
            <Text className="text-emerald-500 font-semibold">Sign up</Text>
          </Text>
        </TouchableOpacity>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  )
}
