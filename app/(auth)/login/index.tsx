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

export default function SignInScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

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

          {/* Submit */}
          <TouchableOpacity
            className="flex-row items-center justify-center bg-emerald-500 h-14 rounded-[14px] gap-2"
            activeOpacity={0.85}
          >
            <Text className="text-white text-base font-semibold tracking-[0.3px]">Sign in</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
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
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
