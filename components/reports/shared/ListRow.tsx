// components/reports/shared/ListRow.tsx
import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export function ListRow({
  icon,
  iconColor,
  iconBg,
  title,
  subtitle,
  right,
  rightSub,
}: {
  icon: keyof typeof Ionicons.glyphMap
  iconColor: string
  iconBg: string
  title: string
  subtitle?: string
  right: string
  rightSub?: string
}) {
  return (
    <View className="flex-row items-center py-2.5 border-b border-gray-100 last:border-b-0">
      <View className={`w-9 h-9 rounded-xl items-center justify-center mr-3 ${iconBg}`}>
        <Ionicons name={icon} size={16} color={iconColor} />
      </View>
      <View className="flex-1 mr-2">
        <Text className="text-[13px] font-semibold text-gray-900" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-[10px] text-gray-500 mt-0.5" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View className="items-end">
        <Text className="text-[13px] font-bold text-gray-900">{right}</Text>
        {rightSub ? <Text className="text-[10px] text-gray-400 mt-0.5">{rightSub}</Text> : null}
      </View>
    </View>
  )
}
