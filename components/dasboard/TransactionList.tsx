// components/dasboard/TransactionList.tsx
import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export type Transaction = {
  _id: string
  kind: 'sale' | 'purchase'
  title: string
  subtitle: string
  amount: number
  date: string
}

const TONES: Record<
  Transaction['kind'],
  { bg: string; color: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  sale: { bg: 'bg-emerald-50', color: '#10B981', icon: 'arrow-up-outline' },
  purchase: { bg: 'bg-blue-50', color: '#3B82F6', icon: 'arrow-down-outline' },
}

function formatCurrency(n: number): string {
  const v = Number(n || 0)
  const sign = v < 0 ? '-' : ''
  const abs = Math.abs(v)
  if (abs >= 1_000_000) return `${sign}Rs ${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${sign}Rs ${(abs / 1_000).toFixed(1)}K`
  return `${sign}Rs ${abs.toFixed(0)}`
}

function TransactionRow({ item }: { item: Transaction }): React.JSX.Element {
  const tone = TONES[item.kind]
  const isIncome = item.kind === 'sale'

  return (
    <View className="flex-row items-center justify-between py-3">
      <View className="flex-row items-center flex-1">
        <View className={`w-9 h-9 rounded-xl ${tone.bg} items-center justify-center mr-3`}>
          <Ionicons name={tone.icon} size={16} color={tone.color} />
        </View>
        <View className="flex-1">
          <Text className="text-[13px] font-semibold text-gray-900" numberOfLines={1}>
            {item.title}
          </Text>
          <Text className="text-[11px] text-gray-500" numberOfLines={1}>
            {item.subtitle}
          </Text>
        </View>
      </View>
      <Text className={`text-[13px] font-bold ${isIncome ? 'text-emerald-600' : 'text-gray-900'}`}>
        {isIncome ? '+' : '-'}
        {formatCurrency(item.amount)}
      </Text>
    </View>
  )
}

type Props = { items: Transaction[] }

export function TransactionList({ items }: Props): React.JSX.Element {
  if (items.length === 0) {
    return (
      <View className="bg-white rounded-2xl border border-gray-100 px-4 py-6 items-center">
        <Ionicons name="time-outline" size={28} color="#9CA3AF" />
        <Text className="text-[12px] text-gray-500 mt-2">No recent activity</Text>
      </View>
    )
  }

  return (
    <View className="bg-white rounded-2xl border border-gray-100 px-4">
      {items.map((item, i) => (
        <View key={item._id} className={i !== items.length - 1 ? 'border-b border-gray-100' : ''}>
          <TransactionRow item={item} />
        </View>
      ))}
    </View>
  )
}
