// components/reports/shared/StatCard.tsx
import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export function StatCard({
  label,
  value,
  icon,
  color,
  sublabel,
}: {
  label: string
  value: string
  icon: keyof typeof Ionicons.glyphMap
  color: string
  sublabel?: string
}) {
  return (
    <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-4">
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
          {label}
        </Text>
        <View
          className="w-7 h-7 rounded-lg items-center justify-center"
          style={{ backgroundColor: `${color}15` }}
        >
          <Ionicons name={icon} size={14} color={color} />
        </View>
      </View>
      <Text className="text-[18px] font-bold text-gray-900" numberOfLines={1}>
        {value}
      </Text>
      {sublabel ? (
        <Text className="text-[10px] text-gray-500 mt-1" numberOfLines={1}>
          {sublabel}
        </Text>
      ) : null}
    </View>
  )
}
