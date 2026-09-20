import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { toneClasses, type StatCard } from '../../components/constants/dasboard'

type Props = { card: StatCard }

export function CompactTile({ card }: Props): React.JSX.Element {
  const tone = toneClasses[card.tone]
  return (
    <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-3 mr-2">
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-[11px] font-medium text-gray-500 flex-1">{card.label}</Text>
        <View className={`w-7 h-7 rounded-lg ${tone.bg} items-center justify-center`}>
          <Ionicons name={card.icon} size={14} color={tone.icon} />
        </View>
      </View>
      <Text className="text-[16px] font-bold text-gray-900">{card.value}</Text>
    </View>
  )
}
