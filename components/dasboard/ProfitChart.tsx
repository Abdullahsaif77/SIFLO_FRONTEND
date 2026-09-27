// components/dasboard/ProfitChart.tsx
import React from 'react'
import { View, Text } from 'react-native'
import { AnimatedBar } from './AnimatedBar'

type Point = { label: string; netProfit: number }

type Props = { data: Point[] }

function formatCurrency(n: number): string {
  const v = Number(n || 0)
  const sign = v < 0 ? '-' : ''
  const abs = Math.abs(v)
  if (abs >= 1_000_000) return `${sign}Rs ${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${sign}Rs ${(abs / 1_000).toFixed(1)}K`
  return `${sign}Rs ${abs.toFixed(0)}`
}

function shortLabel(label: string): string {
  const parts = label.split('-')
  if (parts.length === 3) return String(Number(parts[2]))
  return label
}

export function ProfitChart({ data }: Props): React.JSX.Element {
  const values = data.map((d) => d.netProfit)
  const max = Math.max(...values, 1)
  const total = values.reduce((s, v) => s + v, 0)

  return (
    <View className="bg-white rounded-2xl border border-gray-100 p-4">
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-[14px] font-bold text-gray-900">Profit Trend</Text>
          <Text className="text-[11px] text-gray-400 mt-0.5">
            {data.length === 0 ? 'No data' : `Last ${data.length} days`}
          </Text>
        </View>
        <View className="bg-blue-50 px-3 py-1 rounded-full">
          <Text className="text-[11px] font-bold text-blue-600">{formatCurrency(total)}</Text>
        </View>
      </View>

      {data.length === 0 ? (
        <View className="h-[64px] items-center justify-center">
          <Text className="text-[12px] text-gray-400">No profit data</Text>
        </View>
      ) : (
        <View className="flex-row items-end gap-1.5 h-[64px]">
          {data.map((point, i) => {
            const height = Math.max((point.netProfit / max) * 64, 3)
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
      )}
    </View>
  )
}
