// components/reports/shared/SectionTitle.tsx
import React from 'react'
import { View, Text } from 'react-native'

export function SectionTitle({ text, trailing }: { text: string; trailing?: string }) {
  return (
    <View className="flex-row items-center justify-between px-5 mt-6 mb-2">
      <Text className="text-[13px] font-bold text-gray-900 uppercase tracking-wider">{text}</Text>
      {trailing ? <Text className="text-[11px] text-gray-400">{trailing}</Text> : null}
    </View>
  )
}
