import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { LowStockItem } from '../../components/constants/dasboard'

function LowStockRow({ item }: { item: LowStockItem }): React.JSX.Element {
  const isCritical = item.stock <= item.minStock / 2
  return (
    <View className="flex-row items-center justify-between py-3">
      <View className="flex-row items-center flex-1">
        <View
          className={`w-9 h-9 rounded-xl items-center justify-center mr-3 ${
            isCritical ? 'bg-rose-50' : 'bg-amber-50'
          }`}
        >
          <Ionicons
            name="alert-circle-outline"
            size={18}
            color={isCritical ? '#F43F5E' : '#F59E0B'}
          />
        </View>
        <View className="flex-1">
          <Text className="text-[13px] font-semibold text-gray-900" numberOfLines={1}>
            {item.name}
          </Text>
          <Text className="text-[11px] text-gray-500">
            Min {item.minStock} • Left {item.stock}
          </Text>
        </View>
      </View>
      <Text className={`text-[13px] font-bold ${isCritical ? 'text-rose-600' : 'text-amber-600'}`}>
        {item.stock}
      </Text>
    </View>
  )
}

type Props = { items: LowStockItem[] }

export function LowStockList({ items }: Props): React.JSX.Element {
  return (
    <View className="bg-white rounded-2xl border border-gray-100 px-4">
      {items.map((item, i) => (
        <View key={item.id} className={i !== items.length - 1 ? 'border-b border-gray-100' : ''}>
          <LowStockRow item={item} />
        </View>
      ))}
    </View>
  )
}
