import React from 'react'
import { View, Image, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'

const Siflo = require('../../assets/siflo.png') as number

export function DashboardHeader(): React.JSX.Element {
  return (
    <View className="flex-row items-center justify-between px-5 pt-2 pb-2 bg-white">
      <View style={{ height: 60, justifyContent: 'center' }}>
        <Image source={Siflo} style={{ width: 200, height: 282 }} resizeMode="contain" />
      </View>
      <View className="flex-row items-center gap-3">
        <TouchableOpacity
          className="w-11 h-11 rounded-full bg-gray-100 items-center justify-center"
          onPress={() => router.push('/(tabs)/notifications' as never)}
          activeOpacity={0.7}
        >
          <Ionicons name="notifications-outline" size={22} color="#111827" />
          <View className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-rose-500" />
        </TouchableOpacity>
        <TouchableOpacity
          className="w-11 h-11 rounded-full bg-gray-100 items-center justify-center"
          onPress={() => router.push('/(tabs)/profile' as never)}
          activeOpacity={0.7}
        >
          <Ionicons name="person-outline" size={22} color="#111827" />
        </TouchableOpacity>
      </View>
    </View>
  )
}
