// components/dasboard/CompactTile.tsx
import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export type CompactTone = 'emerald' | 'sky' | 'amber' | 'rose' | 'violet' | 'indigo' | 'slate'

type Props = {
  title: string
  value: string
  subtitle?: string
  icon: keyof typeof Ionicons.glyphMap
  tone?: CompactTone
  isLast?: boolean
}

const TONES: Record<CompactTone, { bg: string; icon: string }> = {
  emerald: { bg: 'bg-emerald-50', icon: '#10B981' },
  sky: { bg: 'bg-sky-50', icon: '#0EA5E9' },
  amber: { bg: 'bg-amber-50', icon: '#F59E0B' },
  rose: { bg: 'bg-rose-50', icon: '#F43F5E' },
  violet: { bg: 'bg-violet-50', icon: '#8B5CF6' },
  indigo: { bg: 'bg-indigo-50', icon: '#6366F1' },
  slate: { bg: 'bg-slate-100', icon: '#64748B' },
}

export function CompactTile({
  title,
  value,
  subtitle,
  icon,
  tone = 'slate',
  isLast,
}: Props): React.JSX.Element {
  const t = TONES[tone]
  return (
    <View
      className={`flex-1 bg-white rounded-2xl border border-gray-100 p-3 ${isLast ? '' : 'mr-2'}`}
    >
      <View className="flex-row items-center justify-between mb-2">
        <Text className="text-[11px] font-medium text-gray-500 flex-1" numberOfLines={1}>
          {title}
        </Text>
        <View className={`w-7 h-7 rounded-lg ${t.bg} items-center justify-center`}>
          <Ionicons name={icon} size={14} color={t.icon} />
        </View>
      </View>
      <Text className="text-[16px] font-bold text-gray-900" numberOfLines={1}>
        {value}
      </Text>
      {subtitle ? (
        <Text className="text-[10px] text-gray-400 mt-0.5" numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  )
}
