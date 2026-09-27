// components/dasboard/SalesChart.tsx
import React from 'react'
import { View, Text } from 'react-native'
import { AnimatedBar } from './AnimatedBar'

type Point = { label: string; revenue: number }

type Props = { data: Point[] }

function formatCurrency(n: number): string {
  const v = Number(n || 0)
  if (v >= 1_000_000) return `Rs ${(v / 1_000_000).toFixed(1)}M`
  if (v >= 1_000) return `Rs ${(v / 1_000).toFixed(1)}K`
  return `Rs ${v.toFixed(0)}`
}

function shortLabel(label: string): string {
  // label is 'YYYY-MM-DD' — show the day number
  const parts = label.split('-')
  if (parts.length === 3) return String(Number(parts[2]))
  return label
}

export function SalesChart({ data }: Props): React.JSX.Element {
  const values = data.map((d) => d.revenue)
  const max = Math.max(...values, 1)
  const total = values.reduce((s, v) => s + v, 0)
  const peakIdx = values.indexOf(max)

  return (
    <View className="bg-white rounded-2xl border border-gray-100 p-4">
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-[14px] font-bold text-gray-900">Sales Overview</Text>
          <Text className="text-[11px] text-gray-400 mt-0.5">
            {data.length === 0 ? 'No data' : `Last ${data.length} days`}
          </Text>
        </View>
        <View className="bg-emerald-50 px-3 py-1 rounded-full">
          <Text className="text-[11px] font-bold text-emerald-600">{formatCurrency(total)}</Text>
        </View>
      </View>

      {data.length === 0 ? (
        <View className="h-[120px] items-center justify-center">
          <Text className="text-[12px] text-gray-400">No sales data</Text>
        </View>
      ) : (
        <View className="flex-row items-end justify-between h-[120px]">
          {data.map((point, i) => {
            const height = Math.max((point.revenue / max) * 120, 4)
            const isPeak = i === peakIdx
            return (
              <View key={`${point.label}-${i}`} className="flex-1 items-center">
                <AnimatedBar
                  height={height}
                  color={isPeak ? '#10B981' : '#A7F3D0'}
                  delay={i * 60}
                />
                <Text
                  className={`text-[10px] mt-2 ${
                    isPeak ? 'text-emerald-600 font-bold' : 'text-gray-400'
                  }`}
                >
                  {shortLabel(point.label)}
                </Text>
              </View>
            )
          })}
        </View>
      )}
    </View>
  )
}
