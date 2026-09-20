import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { toneClasses, type StatCard } from '../../components/constants/dasboard'

type Props = { card: StatCard }

export function StatTile({ card }: Props): React.JSX.Element {
  const tone = toneClasses[card.tone]
  const deltaColor =
    card.delta?.direction === 'up'
      ? 'text-emerald-600'
      : card.delta?.direction === 'down'
        ? 'text-rose-600'
        : 'text-gray-400'
  const deltaIcon =
    card.delta?.direction === 'up'
      ? 'arrow-up'
      : card.delta?.direction === 'down'
        ? 'arrow-down'
        : 'remove'

  return (
    <View className="w-[48%] bg-white rounded-2xl border border-gray-100 p-4 mb-3">
      <View className="flex-row items-center justify-between mb-3">
        <View className={`w-10 h-10 rounded-xl ${tone.bg} items-center justify-center`}>
          <Ionicons name={card.icon} size={20} color={tone.icon} />
        </View>
        {card.delta ? (
          <View className="flex-row items-center">
            <Ionicons
              name={deltaIcon as keyof typeof Ionicons.glyphMap}
              size={11}
              color={
                card.delta.direction === 'up'
                  ? '#10B981'
                  : card.delta.direction === 'down'
                    ? '#F43F5E'
                    : '#9CA3AF'
              }
            />
            <Text className={`text-[11px] font-bold ml-0.5 ${deltaColor}`}>{card.delta.value}</Text>
          </View>
        ) : null}
      </View>
      <Text className="text-[12px] font-medium text-gray-500 mb-1">{card.label}</Text>
      <Text className="text-[20px] font-bold text-gray-900">{card.value}</Text>
    </View>
  )
}
