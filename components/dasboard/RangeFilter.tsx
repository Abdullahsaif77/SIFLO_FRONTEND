import React from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import { RANGES, type RangeKey } from '../constants/dasboard'

type Props = {
  value: RangeKey
  onChange: (key: RangeKey) => void
}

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
