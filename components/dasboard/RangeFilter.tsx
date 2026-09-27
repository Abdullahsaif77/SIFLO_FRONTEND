// components/dasboard/RangeFilter.tsx
import React from 'react'
import { View, Text, TouchableOpacity } from 'react-native'

export type RangeKey = 'today' | 'month' | 'year' | 'all'

type Props = {
  value: RangeKey
  onChange: (key: RangeKey) => void
}

const RANGES: { key: RangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'month', label: 'Month' },
  { key: 'all', label: 'All' },
]

export function RangeFilter({ value, onChange }: Props): React.JSX.Element {
  return (
    <View className="flex-row bg-gray-100 rounded-xl p-1">
      {RANGES.map((range) => {
        const isActive = range.key === value
        return (
          <TouchableOpacity
            key={range.key}
            onPress={() => onChange(range.key)}
            activeOpacity={0.7}
            className={`px-3 py-1.5 rounded-lg ${isActive ? 'bg-white' : ''}`}
          >
            <Text
              className={`text-[12px] font-semibold ${
                isActive ? 'text-gray-900' : 'text-gray-500'
              }`}
            >
              {range.label}
            </Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )
}
