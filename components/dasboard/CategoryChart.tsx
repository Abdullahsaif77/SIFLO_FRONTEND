// components/dasboard/CategoryChart.tsx
import React, { useEffect, useState } from 'react'
import { View, Text, Animated, Easing } from 'react-native'

export type CategorySlice = {
  label: string
  value: number
  color: string
}

type Props = { data: CategorySlice[] }

const FALLBACK_COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#8B5CF6', '#F43F5E', '#0EA5E9']

export function CategoryChart({ data }: Props): React.JSX.Element {
  const slices =
    data.length > 0
      ? data.map((d, i) => ({
          ...d,
          color: d.color || FALLBACK_COLORS[i % FALLBACK_COLORS.length],
        }))
      : []
  const total = slices.reduce((s, c) => s + c.value, 0)
  const [barAnim] = useState(() => new Animated.Value(0))

  useEffect(() => {
    Animated.timing(barAnim, {
      toValue: 1,
      duration: 700,
      delay: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start()
  }, [barAnim])

  return (
    <View className="bg-white rounded-2xl border border-gray-100 p-4">
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-[14px] font-bold text-gray-900">Sales by Category</Text>
          <Text className="text-[11px] text-gray-400 mt-0.5">Distribution</Text>
        </View>
      </View>

      {slices.length === 0 ? (
        <View className="py-6 items-center">
          <Text className="text-[12px] text-gray-400">No category data</Text>
        </View>
      ) : (
        <>
          <View className="h-3 rounded-full overflow-hidden flex-row bg-gray-100 mb-4">
            {slices.map((cat) => {
              const width = total > 0 ? (cat.value / total) * 100 : 0
              return (
                <Animated.View
                  key={cat.label}
                  style={{
                    width: barAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', `${width}%`],
                    }),
                    backgroundColor: cat.color,
                  }}
                />
              )
            })}
          </View>

          <View className="gap-2">
            {slices.map((cat) => {
              const pct = total > 0 ? ((cat.value / total) * 100).toFixed(1) : '0.0'
              return (
                <View key={cat.label} className="flex-row items-center justify-between">
                  <View className="flex-row items-center">
                    <View
                      className="w-2.5 h-2.5 rounded-full mr-2"
                      style={{ backgroundColor: cat.color }}
                    />
                    <Text className="text-[12px] text-gray-700">{cat.label}</Text>
                  </View>
                  <Text className="text-[12px] font-bold text-gray-900">{pct}%</Text>
                </View>
              )
            })}
          </View>
        </>
      )}
    </View>
  )
}
