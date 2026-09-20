import React from 'react'
import { View, Text } from 'react-native'
import { AnimatedBar } from './AnimatedBar'
import { formatCurrency, type ChartPoint } from '../../components/constants/dasboard'

type Props = { data: ChartPoint[] }

export function ProfitChart({ data }: Props): React.JSX.Element {
  const max = Math.max(...data.map((d) => d.value), 1)
  const total = data.reduce((s, d) => s + d.value, 0)

  return (
    <View className="bg-white rounded-2xl border border-gray-100 p-4">
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-[14px] font-bold text-gray-900">Profit Trend</Text>
          <Text className="text-[11px] text-gray-400 mt-0.5">Last 7 days</Text>
        </View>
        <View className="bg-blue-50 px-3 py-1 rounded-full">
          <Text className="text-[11px] font-bold text-blue-600">{formatCurrency(total)}</Text>
        </View>
      </View>
      <View className="flex-row items-end gap-1.5 h-[64px]">
        {data.map((point, i) => {
          const height = Math.max((point.value / max) * 64, 3)
          return (
            <AnimatedBar
              key={`${point.label}-${i}`}
              height={height}
              color="#3B82F6"
              delay={i * 50}
            />
          )
        })}
      </View>
    </View>
  )
}
