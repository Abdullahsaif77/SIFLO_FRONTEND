// components/WelcomeCard.tsx
import React from 'react'
import { View, Text, ActivityIndicator } from 'react-native'

import { useGetTodaySalesQuery } from '../../store/api/dashboardApi'

type Props = {
  ownerName: string
  greeting: string
}

export function WelcomeCard({ ownerName, greeting }: Props): React.JSX.Element {
  return (
    <View className="mt-4 mb-5 bg-emerald-500 rounded-2xl p-5 overflow-hidden">
      {/* Decorative circles */}
      <View className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-emerald-400 opacity-40" />
      <View className="absolute -right-2 top-12 w-16 h-16 rounded-full bg-emerald-300 opacity-30" />

      <Text className="text-[11px] font-bold tracking-widest text-emerald-100 mb-1">
        {greeting}
      </Text>

      <Text className="text-[24px] font-bold text-white">Welcome back, {ownerName}</Text>

      <Text className="text-[13px] text-emerald-50 mt-1 leading-5">
        Here&apos;s how your store is performing today.
      </Text>
    </View>
  )
}
