import React, { useEffect, useState } from 'react'
import { View, Text, Animated, Easing } from 'react-native'
import { CATEGORY_SHARE } from '../../components/constants/dasboard'

export function CategoryChart(): React.JSX.Element {
  const total = CATEGORY_SHARE.reduce((s, c) => s + c.value, 0)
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

      <View className="h-3 rounded-full overflow-hidden flex-row bg-gray-100 mb-4">
        {CATEGORY_SHARE.map((cat) => {
          const width = (cat.value / total) * 100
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
        {CATEGORY_SHARE.map((cat) => (
          <View key={cat.label} className="flex-row items-center justify-between">
            <View className="flex-row items-center">
              <View
                className="w-2.5 h-2.5 rounded-full mr-2"
                style={{ backgroundColor: cat.color }}
              />
              <Text className="text-[12px] text-gray-700">{cat.label}</Text>
            </View>
            <Text className="text-[12px] font-bold text-gray-900">{cat.value}%</Text>
          </View>
        ))}
      </View>
    </View>
  )
}
