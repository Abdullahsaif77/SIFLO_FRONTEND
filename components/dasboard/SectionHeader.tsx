import React from 'react'
import { View, Text, TouchableOpacity } from 'react-native'

type Props = {
  title: string
  actionLabel?: string
  onAction?: () => void
}

export function SectionHeader({ title, actionLabel, onAction }: Props): React.JSX.Element {
  return (
    <View className="flex-row items-center justify-between mb-3 mt-5">
      <Text className="text-[15px] font-bold text-gray-900">{title}</Text>
      {actionLabel ? (
        <TouchableOpacity onPress={onAction} activeOpacity={0.6}>
          <Text className="text-[12px] font-semibold text-emerald-500">{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  )
}
