import React from 'react'
import { View, Text } from 'react-native'
import { AnimatedBar } from './AnimatedBar'
import { formatCurrency, type ChartPoint } from '../../components/constants/dasboard'

type Props = { data: ChartPoint[] }

export function SalesChart({ data }: Props): React.JSX.Element {
  const max = Math.max(...data.map((d) => d.value), 1)
  const total = data.reduce((s, d) => s + d.value, 0)

  return (
    <View className="bg-white rounded-2xl border border-gray-100 p-4">
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-[14px] font-bold text-gray-900">Sales Overview</Text>
          <Text className="text-[11px] text-gray-400 mt-0.5">Peak on Saturday</Text>
        </View>
        <View className="bg-emerald-50 px-3 py-1 rounded-full">
          <Text className="text-[11px] font-bold text-emerald-600">{formatCurrency(total)}</Text>
        </View>
      </View>
      <View className="flex-row items-end justify-between h-[120px]">
        {data.map((point, i) => {
          const height = Math.max((point.value / max) * 120, 4)
          const isPeak = point.value === max
          return (
            <View key={point.label} className="flex-1 items-center">
              <AnimatedBar height={height} color={isPeak ? '#10B981' : '#A7F3D0'} delay={i * 60} />
              <Text
                className={`text-[10px] mt-2 ${
                  isPeak ? 'text-emerald-600 font-bold' : 'text-gray-400'
                }`}
              >
                {point.label}
              </Text>
            </View>
          )
        })}
      </View>
    </View>
  )
}
