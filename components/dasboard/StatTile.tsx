import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

export type StatTone = 'emerald' | 'sky' | 'amber' | 'rose' | 'violet' | 'indigo' | 'slate'

type Props = {
  label: string
  value: string
  icon: keyof typeof Ionicons.glyphMap
  tone?: StatTone
  subtitle?: string
  delta?: { direction: 'up' | 'down' | 'flat'; value: string }
}

const TONES: Record<StatTone, { bg: string; icon: string }> = {
  emerald: { bg: 'bg-emerald-50', icon: '#10B981' },
  sky: { bg: 'bg-sky-50', icon: '#0EA5E9' },
  amber: { bg: 'bg-amber-50', icon: '#F59E0B' },
  rose: { bg: 'bg-rose-50', icon: '#F43F5E' },
  violet: { bg: 'bg-violet-50', icon: '#8B5CF6' },
  indigo: { bg: 'bg-indigo-50', icon: '#6366F1' },
  slate: { bg: 'bg-slate-100', icon: '#64748B' },
}

export function StatTile({
  label,
  value,
  icon,
  tone = 'slate',
  subtitle,
  delta,
}: Props): React.JSX.Element {
  const t = TONES[tone]

  const deltaColor =
    delta?.direction === 'up'
      ? 'text-emerald-600'
      : delta?.direction === 'down'
        ? 'text-rose-600'
        : 'text-gray-400'

  const deltaIcon: keyof typeof Ionicons.glyphMap =
    delta?.direction === 'up' ? 'arrow-up' : delta?.direction === 'down' ? 'arrow-down' : 'remove'

  const deltaIconColor =
    delta?.direction === 'up' ? '#10B981' : delta?.direction === 'down' ? '#F43F5E' : '#9CA3AF'

  return (
    <View className="w-[48%] bg-white rounded-2xl border border-gray-100 p-4 mb-3">
      <View className="flex-row items-center justify-between mb-3">
        <View className={`w-10 h-10 rounded-xl ${t.bg} items-center justify-center`}>
          <Ionicons name={icon} size={20} color={t.icon} />
        </View>
        {delta ? (
          <View className="flex-row items-center">
            <Ionicons name={deltaIcon} size={11} color={deltaIconColor} />
            <Text className={`text-[11px] font-bold ml-0.5 ${deltaColor}`}>{delta.value}</Text>
          </View>
        ) : null}
      </View>
      <Text className="text-[12px] font-medium text-gray-500 mb-1">{label}</Text>
      <Text className="text-[20px] font-bold text-gray-900">{value}</Text>
      {subtitle ? <Text className="text-[11px] text-gray-400 mt-0.5">{subtitle}</Text> : null}
    </View>
  )
}
