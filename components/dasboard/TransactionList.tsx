import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { formatCurrency, type Transaction } from '../../components/constants/dasboard'

const iconMap: Record<Transaction['type'], keyof typeof Ionicons.glyphMap> = {
  sale: 'arrow-up-outline',
  purchase: 'arrow-down-outline',
  expense: 'remove-outline',
}

const toneMap: Record<Transaction['type'], { bg: string; color: string }> = {
  sale: { bg: 'bg-emerald-50', color: '#10B981' },
  purchase: { bg: 'bg-blue-50', color: '#3B82F6' },
  expense: { bg: 'bg-rose-50', color: '#F43F5E' },
}

function TransactionRow({ item }: { item: Transaction }): React.JSX.Element {
  const isIncome = item.type === 'sale'
  const tone = toneMap[item.type]

  return (
    <View className="flex-row items-center justify-between py-3">
      <View className="flex-row items-center flex-1">
        <View className={`w-9 h-9 rounded-xl ${tone.bg} items-center justify-center mr-3`}>
          <Ionicons name={iconMap[item.type]} size={16} color={tone.color} />
        </View>
        <View className="flex-1">
          <Text className="text-[13px] font-semibold text-gray-900" numberOfLines={1}>
            {item.title}
          </Text>
          <Text className="text-[11px] text-gray-500">{item.subtitle}</Text>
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
  return (
    <View className="bg-white rounded-2xl border border-gray-100 px-4">
      {items.map((item, i) => (
        <View key={item.id} className={i !== items.length - 1 ? 'border-b border-gray-100' : ''}>
          <TransactionRow item={item} />
        </View>
      ))}
    </View>
  )
}
