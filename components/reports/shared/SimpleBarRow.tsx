// components/reports/shared/SimpleBarRow.tsx
import React from 'react'
import { View, Text } from 'react-native'

export function SimpleBarRow({
  label,
  sublabel,
  value,
  formattedValue,
  max,
  color = '#7C3AED',
}: {
  label: string
  sublabel?: string
  value: number
  formattedValue: string
  max: number
  color?: string
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0

  return (
    <View className="py-2.5">
      <View className="flex-row items-center justify-between mb-1.5">
        <View className="flex-1 mr-2">
          <Text className="text-[13px] font-semibold text-gray-900" numberOfLines={1}>
            {label}
          </Text>
          {sublabel ? (
            <Text className="text-[10px] text-gray-500 mt-0.5" numberOfLines={1}>
              {sublabel}
            </Text>
          ) : null}
        </View>
        <Text className="text-[13px] font-bold text-gray-900">{formattedValue}</Text>
      </View>
      <View className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
        <View
          className="h-full rounded-full"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </View>
    </View>
  )
}
