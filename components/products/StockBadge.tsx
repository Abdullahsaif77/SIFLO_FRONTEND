import React from 'react'
import { View, Text } from 'react-native'
import { stockLabel, type StockStatus } from '../../components/constants/products'

type Props = { status: StockStatus }

const toneMap: Record<StockStatus, { bg: string; text: string; dot: string }> = {
  in_stock: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    dot: '#10B981',
  },
  low_stock: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    dot: '#F59E0B',
  },
  out_of_stock: {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    dot: '#F43F5E',
  },
}

export function StockBadge({ status }: Props): React.JSX.Element {
  const tone = toneMap[status]
  return (
    <View className={`flex-row items-center px-2 py-1 rounded-full ${tone.bg}`}>
      <View className="w-1.5 h-1.5 rounded-full mr-1.5" style={{ backgroundColor: tone.dot }} />
      <Text className={`text-[10px] font-bold ${tone.text}`}>{stockLabel(status)}</Text>
    </View>
  )
}
