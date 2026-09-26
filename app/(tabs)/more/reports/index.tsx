// screens/ReportsScreen.tsx
import React, { useState, useMemo, useEffect } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Pressable,
  Animated,
  Easing,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useDispatch } from 'react-redux'
import { apiSlice } from '../../../../store/api/apiSlice'

// Reports API
import {
  useGetDashboardQuery,
  useGetProductWiseSalesQuery,
  useGetCustomerWiseSalesQuery,
  useGetCategoryWiseSalesQuery,
  useGetSupplierWisePurchasesQuery,
  useGetProductWisePurchasesQuery,
  useGetPurchasesMonthlyReportQuery,
  useGetInventoryValueQuery,
  useGetLowStockProductsQuery,
  useGetOutOfStockProductsQuery,
  useGetStockMovementsQuery,
  useGetFinancialExpenseReportQuery,
  useGetFinancialReceivablesQuery,
  useGetFinancialPayablesQuery,
  useGetFinancialCashFlowQuery,
} from '../../../../store/api/reportsApi'

// Profit API
import {
  useGetProfitSummaryQuery,
  useGetDailyProfitQuery,
  useGetMonthlyProfitQuery,
  useGetProductWiseProfitQuery,
  useGetSalesVsProfitQuery,
  useGetExpensesVsProfitQuery,
} from '../../../../store/api/profitApi'

// ================================================================
// THEME
// ================================================================
const T = {
  bg: '#FBFBFD',
  surface: '#FFFFFF',
  surfaceAlt: '#F5F5F7',

  text: '#18181B',
  textSoft: '#52525B',
  textMuted: '#A1A1AA',

  rose: '#FB7185',
  roseSoft: '#FFF1F2',
  roseBorder: '#FECDD3',

  peach: '#FB923C',
  peachSoft: '#FFF7ED',
  peachBorder: '#FED7AA',

  mint: '#34D399',
  mintSoft: '#ECFDF5',
  mintBorder: '#A7F3D0',

  lavender: '#A78BFA',
  lavenderSoft: '#F5F3FF',
  lavenderBorder: '#DDD6FE',

  sky: '#60A5FA',
  skySoft: '#EFF6FF',
  skyBorder: '#BFDBFE',

  amber: '#FBBF24',
  amberSoft: '#FFFBEB',
  amberBorder: '#FDE68A',

  success: '#10B981',
  danger: '#EF4444',
  warning: '#F59E0B',
  info: '#6366F1',

  border: '#EEEEF2',
  borderStrong: '#E4E4E7',
}

const GRADIENTS = {
  rose: ['#FFF1F2', '#FFE4E6', '#FECDD3'] as const,
  profit: ['#ECFDF5', '#D1FAE5', '#A7F3D0'] as const,
  sky: ['#EFF6FF', '#DBEAFE', '#BFDBFE'] as const,
  lavender: ['#F5F3FF', '#EDE9FE', '#DDD6FE'] as const,
  peach: ['#FFF7ED', '#FFEDD5', '#FED7AA'] as const,
  amber: ['#FFFBEB', '#FEF3C7', '#FDE68A'] as const,
}

// ================================================================
// TYPES
// ================================================================
type Tab = 'overview' | 'profit' | 'sales' | 'purchases' | 'inventory' | 'financial' | 'cashflow'
type RangeKey = 'today' | 'week' | 'month' | 'year' | 'all'

type RangeParams = { from?: string; to?: string }

// ================================================================
// HELPERS
// ================================================================
function formatPKR(n: number): string {
  return `Rs ${Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 0 })}`
}

function formatShort(n: number): string {
  const v = Number(n || 0)
  const sign = v < 0 ? '-' : ''
  const abs = Math.abs(v)
  if (abs >= 1_000_000) return `${sign}Rs ${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${sign}Rs ${(abs / 1_000).toFixed(1)}K`
  return `${sign}Rs ${abs.toFixed(0)}`
}

function formatDate(d?: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-PK', { day: '2-digit', month: 'short' })
}

function buildRangeParams(range: RangeKey): RangeParams {
  if (range === 'all') return {}

  const now = new Date()
  const to = new Date(now)
  const from = new Date(now)

  if (range === 'today') {
    from.setHours(0, 0, 0, 0)
    to.setHours(23, 59, 59, 999)
  } else if (range === 'week') {
    from.setDate(from.getDate() - 6)
    from.setHours(0, 0, 0, 0)
  } else if (range === 'month') {
    from.setDate(from.getDate() - 29)
    from.setHours(0, 0, 0, 0)
  } else if (range === 'year') {
    from.setMonth(0, 1)
    from.setHours(0, 0, 0, 0)
  }

  const toLocalDate = (d: Date) => {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  }

  return { from: toLocalDate(from), to: toLocalDate(to) }
}

// ================================================================
// ANIMATION HELPERS — no useRef anywhere
// ================================================================
function useCountUp(target: number, duration = 800) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    // Plain local variable — not a ref, not state.
    // Its lifetime is one effect run, and the cleanup closure
    // captures the same variable, so cancel works correctly.
    let animId: number | null = null
    const start = Date.now()

    const tick = () => {
      const now = Date.now()
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const v = target * eased
      setValue(v)
      if (t < 1) {
        animId = requestAnimationFrame(tick)
      }
    }

    animId = requestAnimationFrame(tick)

    return () => {
      if (animId !== null) cancelAnimationFrame(animId)
    }
  }, [target, duration])

  return value
}

function useSlideUp(delay = 0) {
  const [animated] = useState(() => {
    const opacity = new Animated.Value(0)
    const translateY = new Animated.Value(12)

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 400,
        delay,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 400,
        delay,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
    ]).start()

    return { opacity, translateY }
  })

  return {
    opacity: animated.opacity,
    transform: [{ translateY: animated.translateY }],
  }
}

function useShimmer() {
  const [shimmer] = useState(() => {
    const value = new Animated.Value(0)

    const loop = Animated.loop(
      Animated.timing(value, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
        easing: Easing.linear,
      })
    )
    loop.start()

    return value
  })

  return shimmer
}

// ================================================================
// BUILDING BLOCKS
// ================================================================
function AnimatedNumber({
  value,
  format,
  style,
  duration = 800,
}: {
  value: number
  format: (n: number) => string
  style?: any
  duration?: number
}) {
  const animated = useCountUp(value, duration)
  return <Text style={style}>{format(animated)}</Text>
}

function Card({ children, style }: { children: React.ReactNode; style?: any }) {
  return (
    <View
      className="rounded-2xl"
      style={[
        {
          backgroundColor: T.surface,
          borderWidth: 1,
          borderColor: T.border,
          shadowColor: '#000',
          shadowOpacity: 0.03,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 2 },
          elevation: 1,
        },
        style,
      ]}
    >
      {children}
    </View>
  )
}

function SectionTitle({
  icon,
  title,
  action,
  color = T.rose,
}: {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  action?: string
  color?: string
}) {
  const anim = useSlideUp(0)
  return (
    <Animated.View style={[anim]} className="flex-row items-center justify-between px-5 mt-6 mb-3">
      <View className="flex-row items-center gap-2">
        <View
          className="w-7 h-7 rounded-lg items-center justify-center"
          style={{ backgroundColor: `${color}15` }}
        >
          <Ionicons name={icon} size={13} color={color} />
        </View>
        <Text className="text-[13px] font-bold" style={{ color: T.text }}>
          {title}
        </Text>
      </View>
      {action ? (
        <Text className="text-[11px] font-semibold" style={{ color: T.textMuted }}>
          {action}
        </Text>
      ) : null}
    </Animated.View>
  )
}

function StatTile({
  label,
  value,
  sub,
  tone = 'neutral',
  icon,
  index = 0,
}: {
  label: string
  value: string
  sub?: string
  tone?: 'neutral' | 'success' | 'danger' | 'warning' | 'info' | 'rose' | 'lavender'
  icon: keyof typeof Ionicons.glyphMap
  index?: number
}) {
  const tones = {
    neutral: { fg: T.text, bg: T.surfaceAlt, ic: T.textSoft },
    success: { fg: '#047857', bg: T.mintSoft, ic: T.mint },
    danger: { fg: '#B91C1C', bg: T.roseSoft, ic: T.danger },
    warning: { fg: '#B45309', bg: T.amberSoft, ic: T.warning },
    info: { fg: '#3730A3', bg: T.skySoft, ic: T.info },
    rose: { fg: '#9F1239', bg: T.roseSoft, ic: T.rose },
    lavender: { fg: '#5B21B6', bg: T.lavenderSoft, ic: T.lavender },
  }
  const t = tones[tone]
  const anim = useSlideUp(index * 60)

  return (
    <Animated.View style={[anim, { flex: 1 }]}>
      <View
        className="rounded-2xl p-4"
        style={{
          backgroundColor: T.surface,
          borderWidth: 1,
          borderColor: T.border,
          shadowColor: '#000',
          shadowOpacity: 0.03,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 2 },
          elevation: 1,
        }}
      >
        <View className="flex-row items-center justify-between mb-3">
          <Text
            className="text-[10px] font-bold uppercase flex-1"
            style={{ color: T.textMuted, letterSpacing: 0.5 }}
            numberOfLines={1}
          >
            {label}
          </Text>
          <View
            className="w-8 h-8 rounded-xl items-center justify-center"
            style={{ backgroundColor: t.bg }}
          >
            <Ionicons name={icon} size={14} color={t.ic} />
          </View>
        </View>
        <Text className="text-[19px] font-bold" style={{ color: t.fg }} numberOfLines={1}>
          {value}
        </Text>
        {sub ? (
          <Text className="text-[10px] mt-1" style={{ color: T.textSoft }} numberOfLines={1}>
            {sub}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  )
}

function MiniStat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View className="flex-1 rounded-xl p-3" style={{ backgroundColor: 'rgba(255,255,255,0.6)' }}>
      <Text
        className="text-[9px] font-bold uppercase"
        style={{ color: T.textMuted, letterSpacing: 0.5 }}
      >
        {label}
      </Text>
      <Text
        className="text-[14px] font-bold mt-1"
        style={{ color: color || T.text }}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  )
}

function RankRow({
  rank,
  title,
  subtitle,
  value,
  valueSub,
  icon,
}: {
  rank: number
  title: string
  subtitle?: string
  value: string
  valueSub?: string
  icon: keyof typeof Ionicons.glyphMap
}) {
  const isTop = rank <= 3
  const rankColor =
    rank === 1 ? '#F59E0B' : rank === 2 ? '#71717A' : rank === 3 ? '#FB923C' : T.textMuted
  const anim = useSlideUp(rank * 40)

  return (
    <Animated.View style={[anim]} className="flex-row items-center py-3 px-4">
      <View
        className="w-7 h-7 rounded-lg items-center justify-center mr-3"
        style={{ backgroundColor: isTop ? `${rankColor}20` : T.surfaceAlt }}
      >
        <Text className="text-[11px] font-bold" style={{ color: rankColor }}>
          {rank}
        </Text>
      </View>
      <View
        className="w-9 h-9 rounded-xl items-center justify-center mr-2.5"
        style={{ backgroundColor: isTop ? `${rankColor}10` : T.surfaceAlt }}
      >
        <Ionicons name={icon} size={15} color={isTop ? rankColor : T.textSoft} />
      </View>
      <View className="flex-1 mr-2">
        <Text className="text-[13px] font-semibold" style={{ color: T.text }} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View className="items-end">
        <Text className="text-[13px] font-bold" style={{ color: T.text }}>
          {value}
        </Text>
        {valueSub ? (
          <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }}>
            {valueSub}
          </Text>
        ) : null}
      </View>
    </Animated.View>
  )
}

function BarRow({
  label,
  value,
  formattedValue,
  sub,
  max,
  color,
  index = 0,
}: {
  label: string
  value: number
  formattedValue?: string
  sub?: string
  max: number
  color: string
  index?: number
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  const [widthAnim] = useState(() => new Animated.Value(0))

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: pct,
      duration: 700,
      delay: index * 80,
      useNativeDriver: false,
      easing: Easing.out(Easing.cubic),
    }).start()
  }, [pct, index, widthAnim])

  const widthInterpolate = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  })

  return (
    <View className="py-3 px-4">
      <View className="flex-row items-center justify-between mb-2">
        <Text
          className="text-[13px] font-semibold flex-1 mr-2"
          style={{ color: T.text }}
          numberOfLines={1}
        >
          {label}
        </Text>
        <Text className="text-[13px] font-bold" style={{ color: T.text }}>
          {formattedValue || formatShort(value)}
        </Text>
      </View>
      <View className="h-1.5 rounded-full" style={{ backgroundColor: T.surfaceAlt }}>
        <Animated.View
          style={{
            width: widthInterpolate,
            height: '100%',
            backgroundColor: color,
            borderRadius: 3,
          }}
        />
      </View>
      {sub ? (
        <Text className="text-[10px] mt-1.5" style={{ color: T.textMuted }}>
          {sub}
        </Text>
      ) : null}
    </View>
  )
}

function BarChart({
  data,
  color,
  highlightColor,
  valueFormatter,
}: {
  data: { label: string; value: number }[]
  color: string
  highlightColor: string
  valueFormatter?: (n: number) => string
}) {
  if (!data || data.length === 0) {
    return (
      <Card>
        <View className="items-center py-10">
          <Text className="text-[12px]" style={{ color: T.textMuted }}>
            No data available
          </Text>
        </View>
      </Card>
    )
  }
  const max = Math.max(...data.map((d) => d.value), 1)
  const maxIdx = data.reduce((b, c, i) => (c.value > data[b].value ? i : b), 0)
  const height = 110
  const topValue = data[maxIdx]?.value || 0

  return (
    <Card>
      <View className="p-4">
        <Text
          className="text-[10px] font-bold uppercase mb-3"
          style={{ color: T.textMuted, letterSpacing: 0.5 }}
        >
          Peak: {valueFormatter ? valueFormatter(topValue) : formatShort(topValue)}
        </Text>
        <View style={{ height, flexDirection: 'row', alignItems: 'flex-end' }}>
          {data.map((d, i) => {
            const pct = d.value / max
            const h = Math.max(3, pct * height)
            const isTop = i === maxIdx
            return (
              <AnimatedBar key={i} height={h} color={isTop ? highlightColor : color} index={i} />
            )
          })}
        </View>
        <View className="flex-row mt-3">
          {data.map((d, i) => (
            <View key={i} style={{ flex: 1, alignItems: 'center' }}>
              <Text
                className="text-[9px] font-semibold"
                style={{ color: T.textMuted }}
                numberOfLines={1}
              >
                {d.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Card>
  )
}

function AnimatedBar({ height, color, index }: { height: number; color: string; index: number }) {
  const [anim] = useState(() => new Animated.Value(0))

  useEffect(() => {
    Animated.timing(anim, {
      toValue: height,
      duration: 600,
      delay: index * 40,
      useNativeDriver: false,
      easing: Easing.out(Easing.back(1.5)),
    }).start()
  }, [height, index, anim])

  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Animated.View
        style={{
          width: '60%',
          height: anim,
          borderRadius: 4,
          backgroundColor: color,
        }}
      />
    </View>
  )
}

function DualLine({
  data,
  colorA,
  colorB,
  labelA,
  labelB,
}: {
  data: { label: string; a: number; b: number }[]
  colorA: string
  colorB: string
  labelA: string
  labelB: string
}) {
  if (!data || data.length === 0) {
    return (
      <Card>
        <View className="items-center py-10">
          <Text className="text-[12px]" style={{ color: T.textMuted }}>
            No data
          </Text>
        </View>
      </Card>
    )
  }
  const max = Math.max(...data.map((d) => Math.max(d.a, d.b)), 1)
  const chartHeight = 100

  return (
    <Card>
      <View className="p-4">
        <View className="flex-row items-center gap-4 mb-3">
          <View className="flex-row items-center gap-1.5">
            <View className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colorA }} />
            <Text className="text-[10px] font-semibold" style={{ color: T.textSoft }}>
              {labelA}
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: colorB }} />
            <Text className="text-[10px] font-semibold" style={{ color: T.textSoft }}>
              {labelB}
            </Text>
          </View>
        </View>

        <View style={{ height: chartHeight, flexDirection: 'row', alignItems: 'flex-end' }}>
          {data.map((d, i) => (
            <View
              key={i}
              style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 2 }}
            >
              <AnimatedBar
                height={Math.max(2, (d.a / max) * chartHeight)}
                color={colorA}
                index={i}
              />
              <AnimatedBar
                height={Math.max(2, (d.b / max) * chartHeight)}
                color={colorB}
                index={i + 1}
              />
            </View>
          ))}
        </View>

        <View className="flex-row mt-3">
          {data.map((d, i) => (
            <View key={i} style={{ flex: 1, alignItems: 'center' }}>
              <Text
                className="text-[9px] font-semibold"
                style={{ color: T.textMuted }}
                numberOfLines={1}
              >
                {d.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Card>
  )
}

function DonutChart({
  segments,
  size = 120,
  thickness = 14,
  centerValue,
  centerLabel,
}: {
  segments: { value: number; color: string }[]
  size?: number
  thickness?: number
  centerValue: string
  centerLabel: string
}) {
  const [animated] = useState(() => {
    const scale = new Animated.Value(0.85)
    const opacity = new Animated.Value(0)

    Animated.parallel([
      Animated.timing(scale, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
        easing: Easing.out(Easing.back(1.4)),
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start()

    return { scale, opacity }
  })

  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0) || 1

  return (
    <Animated.View style={{ transform: [{ scale: animated.scale }], opacity: animated.opacity }}>
      <View
        style={{
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {segments.map((seg, i) => {
          const pct = Math.max(0, seg.value) / total
          const rotation = i === 0 ? 0 : i === 1 ? 90 : 180
          return (
            <View
              key={i}
              style={{
                position: 'absolute',
                width: size,
                height: size,
                borderRadius: size / 2,
                borderWidth: thickness,
                borderColor: 'transparent',
                borderTopColor: seg.color,
                borderRightColor: pct > 0.25 ? seg.color : 'transparent',
                borderBottomColor: pct > 0.5 ? seg.color : 'transparent',
                borderLeftColor: pct > 0.75 ? seg.color : 'transparent',
                transform: [{ rotate: `${rotation - 90}deg` }],
              }}
            />
          )
        })}
        <View className="items-center">
          <Text className="text-[18px] font-bold" style={{ color: T.text }}>
            {centerValue}
          </Text>
          <Text
            className="text-[9px] font-bold uppercase mt-0.5"
            style={{ color: T.textMuted, letterSpacing: 0.5 }}
          >
            {centerLabel}
          </Text>
        </View>
      </View>
    </Animated.View>
  )
}

function EmptyBlock({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <Card>
      <View className="items-center py-10">
        <View
          className="w-11 h-11 rounded-full items-center justify-center mb-2"
          style={{ backgroundColor: T.surfaceAlt }}
        >
          <Ionicons name={icon} size={20} color={T.textMuted} />
        </View>
        <Text className="text-[12px]" style={{ color: T.textMuted }}>
          {text}
        </Text>
      </View>
    </Card>
  )
}

function Skeleton({ width, height = 14, radius = 8, style }: any) {
  const shimmer = useShimmer()
  const translateX = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-200, 200],
  })

  return (
    <View
      style={[
        { width, height, borderRadius: radius, backgroundColor: T.surfaceAlt, overflow: 'hidden' },
        style,
      ]}
    >
      <Animated.View
        style={{
          flex: 1,
          transform: [{ translateX }],
          backgroundColor: 'rgba(255,255,255,0.5)',
        }}
      />
    </View>
  )
}

function HeroCard({
  gradient,
  children,
  style,
}: {
  gradient: readonly [string, string, ...string[]]
  children: React.ReactNode
  style?: any
}) {
  const anim = useSlideUp(0)
  return (
    <Animated.View style={[anim, style]}>
      <View
        className="rounded-3xl overflow-hidden"
        style={{
          shadowColor: '#000',
          shadowOpacity: 0.05,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 4 },
          elevation: 2,
        }}
      >
        <LinearGradient
          colors={gradient as unknown as string[]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ padding: 20 }}
        >
          {children}
        </LinearGradient>
      </View>
    </Animated.View>
  )
}

// ================================================================
// OVERVIEW
// ================================================================
function OverviewSection({ range }: { range: RangeParams }) {
  const { data: dash, isLoading: ld } = useGetDashboardQuery({})
  const { data: profit, isLoading: lp } = useGetProfitSummaryQuery(range)

  if (ld || lp) {
    return (
      <View className="px-5 pt-4">
        <Skeleton width="100%" height={150} radius={24} />
        <View className="h-3" />
        <Skeleton width="100%" height={110} radius={16} />
      </View>
    )
  }

  const totals = dash?.totals || {}
  const today = dash?.today || {}
  const revenue = profit?.revenue || 0
  const cogs = profit?.cogs || 0
  const expenses = profit?.expenses || 0
  const netProfit = profit?.netProfit || 0

  return (
    <View className="pt-4">
      <View className="px-5">
        <HeroCard gradient={GRADIENTS.profit}>
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <View
                className="w-9 h-9 rounded-xl items-center justify-center"
                style={{ backgroundColor: 'rgba(255,255,255,0.7)' }}
              >
                <Ionicons name="trending-up-outline" size={16} color="#047857" />
              </View>
              <View>
                <Text
                  className="text-[10px] font-bold uppercase"
                  style={{ color: '#065F46', letterSpacing: 0.5 }}
                >
                  Net Profit
                </Text>
                <Text className="text-[10px] mt-0.5" style={{ color: '#047857' }}>
                  This period
                </Text>
              </View>
            </View>
            <View
              className="px-2.5 py-1 rounded-full flex-row items-center"
              style={{ backgroundColor: 'rgba(255,255,255,0.7)' }}
            >
              <View
                className="w-1.5 h-1.5 rounded-full mr-1.5"
                style={{ backgroundColor: T.success }}
              />
              <Text className="text-[10px] font-bold" style={{ color: '#047857' }}>
                {profit?.netMargin || 0}% margin
              </Text>
            </View>
          </View>

          <AnimatedNumber
            value={netProfit}
            format={formatPKR}
            style={{
              fontSize: 32,
              fontWeight: '700',
              color: netProfit >= 0 ? '#065F46' : '#991B1B',
            }}
          />

          <View
            className="mt-4 pt-4 flex-row"
            style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.6)' }}
          >
            <MiniStat label="Revenue" value={formatShort(revenue)} color="#065F46" />
            <View style={{ width: 8 }} />
            <MiniStat label="COGS" value={formatShort(cogs)} color="#78350F" />
            <View style={{ width: 8 }} />
            <MiniStat label="Expenses" value={formatShort(expenses)} color="#7F1D1D" />
          </View>
        </HeroCard>
      </View>

      <SectionTitle icon="today-outline" title="Today" color={T.peach} />
      <View className="px-5 flex-row gap-3">
        <StatTile
          label="Sales"
          value={formatShort(today.sales?.total || 0)}
          sub={`${today.sales?.count || 0} orders`}
          icon="cart-outline"
          tone="success"
          index={0}
        />
        <StatTile
          label="Purchases"
          value={formatShort(today.purchases?.total || 0)}
          sub={`${today.purchases?.count || 0} bills`}
          icon="bag-add-outline"
          tone="info"
          index={1}
        />
      </View>

      <SectionTitle icon="stats-chart-outline" title="Business Totals" color={T.lavender} />
      <View className="px-5 flex-row gap-3 mb-6">
        <StatTile
          label="Receivable"
          value={formatShort(totals.receivables || 0)}
          sub="Customers owe"
          icon="arrow-down-outline"
          tone="warning"
          index={0}
        />
        <StatTile
          label="Payable"
          value={formatShort(totals.payables || 0)}
          sub="You owe"
          icon="arrow-up-outline"
          tone="rose"
          index={1}
        />
      </View>
    </View>
  )
}

// ================================================================
// PROFIT
// ================================================================
function ProfitSection({ range }: { range: RangeParams }) {
  const year = new Date().getFullYear()

  const { data: summary } = useGetProfitSummaryQuery(range)
  const { data: daily } = useGetDailyProfitQuery(range)
  const { data: monthly, isLoading: lmon } = useGetMonthlyProfitQuery({ year })
  const { data: productWise, isLoading: lprod } = useGetProductWiseProfitQuery({
    ...range,
    limit: 8,
  })
  const { data: salesVsProfit, isLoading: lsvp } = useGetSalesVsProfitQuery({
    period: 'month',
    year,
  })
  const { data: expVsProfit, isLoading: levp } = useGetExpensesVsProfitQuery({ year })

  const revenue = summary?.revenue || 0
  const cogs = summary?.cogs || 0
  const grossProfit = summary?.grossProfit || 0
  const expenses = summary?.expenses || 0
  const netProfit = summary?.netProfit || 0

  const pnlSegments = [
    { value: Math.max(0, cogs), color: T.amber },
    { value: Math.max(0, expenses), color: T.rose },
    { value: Math.max(0, netProfit), color: T.mint },
  ]

  const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

  return (
    <View className="pt-4">
      <View className="px-5">
        <HeroCard gradient={GRADIENTS.lavender}>
          <View className="flex-row items-center justify-between mb-3">
            <Text
              className="text-[10px] font-bold uppercase"
              style={{ color: '#5B21B6', letterSpacing: 0.5 }}
            >
              Net Profit
            </Text>
            <View
              className="px-2 py-0.5 rounded-full"
              style={{ backgroundColor: 'rgba(255,255,255,0.7)' }}
            >
              <Text className="text-[10px] font-bold" style={{ color: '#5B21B6' }}>
                {summary?.netMargin || 0}% margin
              </Text>
            </View>
          </View>

          <AnimatedNumber
            value={netProfit}
            format={formatPKR}
            style={{
              fontSize: 32,
              fontWeight: '700',
              color: netProfit >= 0 ? '#065F46' : '#991B1B',
            }}
          />

          <View
            className="mt-4 pt-4 flex-row"
            style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.6)' }}
          >
            <MiniStat label="Revenue" value={formatShort(revenue)} color="#5B21B6" />
            <View style={{ width: 8 }} />
            <MiniStat label="COGS" value={formatShort(cogs)} color="#78350F" />
            <View style={{ width: 8 }} />
            <MiniStat label="Gross" value={formatShort(grossProfit)} color="#047857" />
          </View>
        </HeroCard>
      </View>

      <SectionTitle icon="pie-chart-outline" title="Revenue Breakdown" color={T.lavender} />
      <View className="px-5">
        <Card>
          <View className="p-5 flex-row items-center">
            <DonutChart
              segments={pnlSegments}
              size={116}
              thickness={14}
              centerValue={formatShort(revenue).replace('Rs ', '')}
              centerLabel="Revenue"
            />
            <View className="flex-1 ml-5">
              {[
                { label: 'COGS', value: cogs, color: T.amber },
                { label: 'Expenses', value: expenses, color: T.rose },
                { label: 'Net Profit', value: Math.max(0, netProfit), color: T.mint },
              ].map((row, i) => (
                <View key={i} className="flex-row items-center mb-3 last:mb-0">
                  <View
                    className="w-2.5 h-2.5 rounded-full mr-2.5"
                    style={{ backgroundColor: row.color }}
                  />
                  <View className="flex-1">
                    <Text className="text-[11px]" style={{ color: T.textSoft }}>
                      {row.label}
                    </Text>
                    <Text className="text-[14px] font-bold" style={{ color: T.text }}>
                      {formatShort(row.value)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </Card>
      </View>

      <SectionTitle icon="bar-chart-outline" title={`Monthly Trend · ${year}`} color={T.mint} />
      <View className="px-5">
        {lmon ? (
          <Skeleton width="100%" height={180} radius={16} />
        ) : (
          <BarChart
            data={(monthly?.months || []).map((m: any) => ({
              label: MONTHS[m.month - 1],
              value: m.netProfit || 0,
            }))}
            color="#DDD6FE"
            highlightColor={T.lavender}
            valueFormatter={formatShort}
          />
        )}
      </View>

      <SectionTitle icon="git-compare-outline" title="Sales vs Profit" color={T.sky} />
      <View className="px-5">
        {lsvp ? (
          <Skeleton width="100%" height={180} radius={16} />
        ) : (
          <DualLine
            data={(salesVsProfit?.data || []).map((d: any) => ({
              label: MONTHS[(d._id?.month || 1) - 1],
              a: d.revenue || 0,
              b: d.profit || 0,
            }))}
            colorA={T.sky}
            colorB={T.mint}
            labelA="Revenue"
            labelB="Profit"
          />
        )}
      </View>

      <SectionTitle icon="trending-up-outline" title="Gross vs Net Profit" color={T.peach} />
      <View className="px-5">
        {levp ? (
          <Skeleton width="100%" height={180} radius={16} />
        ) : (
          <DualLine
            data={(expVsProfit?.months || []).map((m: any) => ({
              label: MONTHS[m.month - 1],
              a: m.grossProfit || 0,
              b: m.netProfit || 0,
            }))}
            colorA={T.peach}
            colorB={T.rose}
            labelA="Gross"
            labelB="Net"
          />
        )}
      </View>

      <SectionTitle icon="calendar-outline" title="Daily Profit" color={T.rose} />
      <View className="px-5">
        <BarChart
          data={(daily?.data || []).slice(-14).map((d: any) => ({
            label: new Date(d.date).getDate().toString(),
            value: d.netProfit || 0,
          }))}
          color="#FECDD3"
          highlightColor={T.rose}
          valueFormatter={formatShort}
        />
      </View>

      <SectionTitle
        icon="trophy-outline"
        title="Most Profitable Products"
        action={`${productWise?.count || 0}`}
        color={T.amber}
      />
      <View className="px-5 mb-6">
        {lprod ? (
          <Skeleton width="100%" height={220} radius={16} />
        ) : (productWise?.data || []).length === 0 ? (
          <EmptyBlock icon="cube-outline" text="No product profit data" />
        ) : (
          <Card>
            {(productWise?.data || []).map((p: any, i: number) => (
              <RankRow
                key={p._id || i}
                rank={i + 1}
                title={p.name || '—'}
                subtitle={`${p.quantitySold} sold · ${p.margin?.toFixed(0) || 0}% margin`}
                value={formatShort(p.profit || 0)}
                icon="pricetag-outline"
              />
            ))}
          </Card>
        )}
      </View>
    </View>
  )
}

// ================================================================
// SALES
// ================================================================
function SalesSection({ range }: { range: RangeParams }) {
  const { data: products, isLoading: lp } = useGetProductWiseSalesQuery({
    ...range,
    limit: 8,
  })
  const { data: customers, isLoading: lc } = useGetCustomerWiseSalesQuery({
    ...range,
    limit: 8,
  })
  const { data: categories, isLoading: lcat } = useGetCategoryWiseSalesQuery(range)

  const COLORS = [T.rose, T.lavender, T.mint, T.amber, T.sky, T.peach]

  return (
    <View className="pt-4">
      <SectionTitle
        icon="trophy-outline"
        title="Top Products"
        action={`${products?.count || 0}`}
        color={T.rose}
      />
      <View className="px-5">
        {lp ? (
          <Skeleton width="100%" height={220} radius={16} />
        ) : (products?.data || []).length === 0 ? (
          <EmptyBlock icon="cart-outline" text="No product sales in range" />
        ) : (
          <Card>
            {(products?.data || []).map((p: any, i: number) => (
              <RankRow
                key={p._id || i}
                rank={i + 1}
                title={p.name || '—'}
                subtitle={`${p.quantity} units · ${p.timesOrdered || 0} orders`}
                value={formatShort(p.revenue || 0)}
                icon="pricetag-outline"
              />
            ))}
          </Card>
        )}
      </View>

      <SectionTitle
        icon="people-outline"
        title="Top Customers"
        action={`${customers?.count || 0}`}
        color={T.sky}
      />
      <View className="px-5">
        {lc ? (
          <Skeleton width="100%" height={220} radius={16} />
        ) : (customers?.data || []).length === 0 ? (
          <EmptyBlock icon="people-outline" text="No customer sales in range" />
        ) : (
          <Card>
            {(customers?.data || []).map((c: any, i: number) => (
              <RankRow
                key={c._id || i}
                rank={i + 1}
                title={c.customerName || 'Walk-in'}
                subtitle={`${c.count} orders${
                  c.totalRemaining > 0 ? ` · ${formatShort(c.totalRemaining)} due` : ''
                }`}
                value={formatShort(c.totalSales || 0)}
                icon="person-outline"
              />
            ))}
          </Card>
        )}
      </View>

      <SectionTitle
        icon="grid-outline"
        title="By Category"
        action={`${categories?.count || 0}`}
        color={T.lavender}
      />
      <View className="px-5 mb-6">
        {lcat ? (
          <Skeleton width="100%" height={180} radius={16} />
        ) : (categories?.data || []).length === 0 ? (
          <EmptyBlock icon="grid-outline" text="No category data" />
        ) : (
          <Card>
            {(categories?.data || []).map((c: any, i: number) => (
              <BarRow
                key={c._id || i}
                label={c.categoryName || 'Uncategorized'}
                value={c.revenue || 0}
                sub={`${c.quantity || 0} units sold`}
                max={categories?.data?.[0]?.revenue || 1}
                color={COLORS[i % COLORS.length]}
                index={i}
              />
            ))}
          </Card>
        )}
      </View>
    </View>
  )
}

// ================================================================
// PURCHASES
// ================================================================
function PurchasesSection({ range }: { range: RangeParams }) {
  const year = new Date().getFullYear()
  const { data: suppliers, isLoading: ls } = useGetSupplierWisePurchasesQuery({
    ...range,
    limit: 8,
  })
  const { data: products, isLoading: lp } = useGetProductWisePurchasesQuery({
    ...range,
    limit: 8,
  })
  const { data: monthly, isLoading: lm } = useGetPurchasesMonthlyReportQuery({ year })

  const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']

  return (
    <View className="pt-4">
      <SectionTitle icon="bar-chart-outline" title={`Monthly Trend · ${year}`} color={T.peach} />
      <View className="px-5">
        {lm ? (
          <Skeleton width="100%" height={180} radius={16} />
        ) : (
          <BarChart
            data={(monthly?.months || []).map((m: any) => ({
              label: MONTHS[m.month - 1],
              value: m.totalPurchases || 0,
            }))}
            color="#FED7AA"
            highlightColor={T.peach}
            valueFormatter={formatShort}
          />
        )}
      </View>

      <SectionTitle
        icon="business-outline"
        title="Top Suppliers"
        action={`${suppliers?.count || 0}`}
        color={T.sky}
      />
      <View className="px-5">
        {ls ? (
          <Skeleton width="100%" height={220} radius={16} />
        ) : (suppliers?.data || []).length === 0 ? (
          <EmptyBlock icon="business-outline" text="No supplier purchases in range" />
        ) : (
          <Card>
            {(suppliers?.data || []).map((s: any, i: number) => (
              <RankRow
                key={s._id || i}
                rank={i + 1}
                title={s.supplierName || '—'}
                subtitle={`${s.count} bills${
                  s.totalRemaining > 0 ? ` · ${formatShort(s.totalRemaining)} due` : ''
                }`}
                value={formatShort(s.totalPurchases || 0)}
                icon="business-outline"
              />
            ))}
          </Card>
        )}
      </View>

      <SectionTitle
        icon="cube-outline"
        title="Top Products Bought"
        action={`${products?.count || 0}`}
        color={T.lavender}
      />
      <View className="px-5 mb-6">
        {lp ? (
          <Skeleton width="100%" height={220} radius={16} />
        ) : (products?.data || []).length === 0 ? (
          <EmptyBlock icon="cube-outline" text="No products purchased" />
        ) : (
          <Card>
            {(products?.data || []).map((p: any, i: number) => (
              <RankRow
                key={p._id || i}
                rank={i + 1}
                title={p.name || '—'}
                subtitle={`${p.quantity} units · ${p.timesOrdered || 0} bills`}
                value={formatShort(p.totalSpent || 0)}
                icon="pricetag-outline"
              />
            ))}
          </Card>
        )}
      </View>
    </View>
  )
}

// ================================================================
// INVENTORY
// ================================================================
function InventorySection() {
  const { data: valueData } = useGetInventoryValueQuery({})
  const { data: lowStock, isLoading: ll } = useGetLowStockProductsQuery({})
  const { data: outOfStock, isLoading: lo } = useGetOutOfStockProductsQuery({})
  const { data: movements, isLoading: lm } = useGetStockMovementsQuery({ limit: 15 })

  return (
    <View className="pt-4">
      <SectionTitle icon="cube-outline" title="Inventory Value" color={T.mint} />
      <View className="px-5 flex-row gap-3">
        <StatTile
          label="Cost Value"
          value={formatShort(valueData?.totalCostValue || 0)}
          sub={`${valueData?.totalItems || 0} items`}
          icon="cash-outline"
          tone="success"
          index={0}
        />
        <StatTile
          label="Total Units"
          value={String(valueData?.totalQuantity || 0)}
          sub="in stock"
          icon="cube-outline"
          tone="info"
          index={1}
        />
      </View>

      <SectionTitle
        icon="warning-outline"
        title="Low Stock"
        action={`${lowStock?.count || 0}`}
        color={T.amber}
      />
      <View className="px-5">
        {ll ? (
          <Skeleton width="100%" height={160} radius={16} />
        ) : (lowStock?.items || []).length === 0 ? (
          <EmptyBlock icon="checkmark-circle-outline" text="All stock is healthy" />
        ) : (
          <Card>
            {(lowStock?.items || []).slice(0, 8).map((it: any, i: number) => (
              <View
                key={it._id || i}
                className="flex-row items-center py-3 px-4"
                style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: T.border }}
              >
                <View
                  className="w-8 h-8 rounded-lg items-center justify-center mr-3"
                  style={{ backgroundColor: T.amberSoft }}
                >
                  <Ionicons name="warning-outline" size={14} color={T.amber} />
                </View>
                <View className="flex-1 mr-2">
                  <Text
                    className="text-[13px] font-semibold"
                    style={{ color: T.text }}
                    numberOfLines={1}
                  >
                    {it.product?.name || '—'}
                  </Text>
                  <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }}>
                    {it.product?.sku} · min {it.minimumStockLevel}
                  </Text>
                </View>
                <View className="px-2 py-1 rounded-full" style={{ backgroundColor: T.amberSoft }}>
                  <Text className="text-[10px] font-bold" style={{ color: '#B45309' }}>
                    {it.currentStock} left
                  </Text>
                </View>
              </View>
            ))}
          </Card>
        )}
      </View>

      <SectionTitle
        icon="alert-circle-outline"
        title="Out of Stock"
        action={`${outOfStock?.count || 0}`}
        color={T.rose}
      />
      <View className="px-5">
        {lo ? (
          <Skeleton width="100%" height={160} radius={16} />
        ) : (outOfStock?.items || []).length === 0 ? (
          <EmptyBlock icon="checkmark-circle-outline" text="No items out of stock" />
        ) : (
          <Card>
            {(outOfStock?.items || []).slice(0, 8).map((it: any, i: number) => (
              <View
                key={it._id || i}
                className="flex-row items-center py-3 px-4"
                style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: T.border }}
              >
                <View
                  className="w-8 h-8 rounded-lg items-center justify-center mr-3"
                  style={{ backgroundColor: T.roseSoft }}
                >
                  <Ionicons name="close-circle-outline" size={14} color={T.rose} />
                </View>
                <View className="flex-1 mr-2">
                  <Text
                    className="text-[13px] font-semibold"
                    style={{ color: T.text }}
                    numberOfLines={1}
                  >
                    {it.product?.name || '—'}
                  </Text>
                  <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }}>
                    {it.product?.sku}
                  </Text>
                </View>
                <Text className="text-[10px] font-bold" style={{ color: T.danger }}>
                  0
                </Text>
              </View>
            ))}
          </Card>
        )}
      </View>

      <SectionTitle icon="swap-vertical-outline" title="Recent Movements" color={T.lavender} />
      <View className="px-5 mb-6">
        {lm ? (
          <Skeleton width="100%" height={220} radius={16} />
        ) : (movements?.movements || []).length === 0 ? (
          <EmptyBlock icon="swap-vertical-outline" text="No stock movements" />
        ) : (
          <Card>
            {(movements?.movements || []).map((m: any, i: number) => {
              const isIn = m.type === 'increase' || m.type === 'return'
              return (
                <View
                  key={m._id || i}
                  className="flex-row items-center py-3 px-4"
                  style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: T.border }}
                >
                  <View
                    className="w-8 h-8 rounded-lg items-center justify-center mr-3"
                    style={{ backgroundColor: isIn ? T.mintSoft : T.roseSoft }}
                  >
                    <Ionicons
                      name={isIn ? 'arrow-down-outline' : 'arrow-up-outline'}
                      size={14}
                      color={isIn ? T.mint : T.rose}
                    />
                  </View>
                  <View className="flex-1 mr-2">
                    <Text
                      className="text-[12px] font-semibold"
                      style={{ color: T.text }}
                      numberOfLines={1}
                    >
                      {m.product?.name || '—'}
                    </Text>
                    <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }}>
                      {m.reason || m.type} · {formatDate(m.transactionDate)}
                    </Text>
                  </View>
                  <Text
                    className="text-[12px] font-bold"
                    style={{ color: isIn ? T.success : T.danger }}
                  >
                    {isIn ? '+' : '−'}
                    {m.quantity}
                  </Text>
                </View>
              )
            })}
          </Card>
        )}
      </View>
    </View>
  )
}

// ================================================================
// FINANCIAL
// ================================================================
function FinancialSection({ range }: { range: RangeParams }) {
  const { data: expenses, isLoading: le } = useGetFinancialExpenseReportQuery(range)
  const { data: receivables } = useGetFinancialReceivablesQuery({})
  const { data: payables } = useGetFinancialPayablesQuery({})

  return (
    <View className="pt-4">
      <View className="px-5">
        <HeroCard gradient={GRADIENTS.amber}>
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <View
                className="w-9 h-9 rounded-xl items-center justify-center"
                style={{ backgroundColor: 'rgba(255,255,255,0.7)' }}
              >
                <Ionicons name="arrow-down-outline" size={16} color="#B45309" />
              </View>
              <View>
                <Text
                  className="text-[10px] font-bold uppercase"
                  style={{ color: '#B45309', letterSpacing: 0.5 }}
                >
                  Receivables
                </Text>
                <Text className="text-[10px] mt-0.5" style={{ color: '#92400E' }}>
                  {receivables?.count || 0} customers owe you
                </Text>
              </View>
            </View>
          </View>

          <AnimatedNumber
            value={receivables?.totalReceivable || 0}
            format={formatPKR}
            style={{ fontSize: 28, fontWeight: '700', color: '#78350F' }}
          />

          {(receivables?.customers || []).slice(0, 3).length > 0 ? (
            <View
              className="mt-4 pt-4"
              style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.6)' }}
            >
              {(receivables?.customers || []).slice(0, 3).map((c: any, i: number) => (
                <View key={i} className="flex-row items-center justify-between py-1">
                  <Text className="text-[12px]" style={{ color: '#78350F' }} numberOfLines={1}>
                    {c.name}
                  </Text>
                  <Text className="text-[12px] font-bold" style={{ color: '#78350F' }}>
                    {formatShort(c.currentBalance || 0)}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </HeroCard>
      </View>

      <View className="px-5 mt-3">
        <HeroCard gradient={GRADIENTS.rose}>
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <View
                className="w-9 h-9 rounded-xl items-center justify-center"
                style={{ backgroundColor: 'rgba(255,255,255,0.7)' }}
              >
                <Ionicons name="arrow-up-outline" size={16} color="#9F1239" />
              </View>
              <View>
                <Text
                  className="text-[10px] font-bold uppercase"
                  style={{ color: '#9F1239', letterSpacing: 0.5 }}
                >
                  Payables
                </Text>
                <Text className="text-[10px] mt-0.5" style={{ color: '#BE123C' }}>
                  {payables?.count || 0} suppliers waiting
                </Text>
              </View>
            </View>
          </View>

          <AnimatedNumber
            value={payables?.totalPayable || 0}
            format={formatPKR}
            style={{ fontSize: 28, fontWeight: '700', color: '#881337' }}
          />

          {(payables?.suppliers || []).slice(0, 3).length > 0 ? (
            <View
              className="mt-4 pt-4"
              style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.6)' }}
            >
              {(payables?.suppliers || []).slice(0, 3).map((s: any, i: number) => (
                <View key={i} className="flex-row items-center justify-between py-1">
                  <Text className="text-[12px]" style={{ color: '#881337' }} numberOfLines={1}>
                    {s.name}
                  </Text>
                  <Text className="text-[12px] font-bold" style={{ color: '#881337' }}>
                    {formatShort(s.currentBalance || 0)}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </HeroCard>
      </View>

      <SectionTitle
        icon="receipt-outline"
        title="Expenses by Category"
        action={`${expenses?.overall?.count || 0}`}
        color={T.rose}
      />
      <View className="px-5 mb-6">
        {le ? (
          <Skeleton width="100%" height={180} radius={16} />
        ) : (expenses?.byCategory || []).length === 0 ? (
          <EmptyBlock icon="receipt-outline" text="No expenses in range" />
        ) : (
          <Card>
            {(expenses?.byCategory || []).slice(0, 6).map((e: any, i: number) => {
              const colors = [T.rose, T.peach, T.amber, T.lavender, T.sky, T.mint]
              return (
                <BarRow
                  key={e._id || i}
                  label={e.categoryName || 'Uncategorized'}
                  value={e.total || 0}
                  sub={`${e.count} entries`}
                  max={expenses?.byCategory?.[0]?.total || 1}
                  color={colors[i % colors.length]}
                  index={i}
                />
              )
            })}
          </Card>
        )}
      </View>
    </View>
  )
}

// ================================================================
// CASH FLOW
// ================================================================
function CashFlowSection({ range }: { range: RangeParams }) {
  const { data: cf, isLoading } = useGetFinancialCashFlowQuery(range)

  if (isLoading) {
    return (
      <View className="px-5 pt-4">
        <Skeleton width="100%" height={200} radius={24} />
        <View className="h-3" />
        <Skeleton width="100%" height={160} radius={16} />
      </View>
    )
  }

  const cashIn = cf?.cashIn?.total || 0
  const cashOut = cf?.cashOut?.total || 0
  const net = cf?.netCashFlow || 0

  return (
    <View className="pt-4">
      <View className="px-5">
        <HeroCard gradient={net >= 0 ? GRADIENTS.sky : GRADIENTS.rose}>
          <View className="flex-row items-center justify-between mb-3">
            <Text
              className="text-[10px] font-bold uppercase"
              style={{ color: '#1E3A8A', letterSpacing: 0.5 }}
            >
              Net Cash Flow
            </Text>
            <View
              className="px-2.5 py-1 rounded-full flex-row items-center"
              style={{ backgroundColor: 'rgba(255,255,255,0.7)' }}
            >
              <Ionicons
                name={net >= 0 ? 'arrow-up-outline' : 'arrow-down-outline'}
                size={10}
                color={net >= 0 ? '#047857' : '#B91C1C'}
              />
              <Text
                className="text-[10px] font-bold ml-1"
                style={{ color: net >= 0 ? '#047857' : '#B91C1C' }}
              >
                {net >= 0 ? 'Positive' : 'Negative'}
              </Text>
            </View>
          </View>

          <AnimatedNumber
            value={net}
            format={formatPKR}
            style={{
              fontSize: 30,
              fontWeight: '700',
              color: net >= 0 ? '#065F46' : '#991B1B',
            }}
          />

          <View
            className="mt-4 pt-4 flex-row"
            style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.6)' }}
          >
            <MiniStat label="Cash In" value={formatShort(cashIn)} color="#047857" />
            <View style={{ width: 8 }} />
            <MiniStat label="Cash Out" value={formatShort(cashOut)} color="#B91C1C" />
          </View>
        </HeroCard>
      </View>

      <SectionTitle icon="arrow-down-circle-outline" title="Cash Inflows" color={T.mint} />
      <View className="px-5">
        <Card>
          <View className="p-4 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5">
              <View
                className="w-8 h-8 rounded-lg items-center justify-center"
                style={{ backgroundColor: T.mintSoft }}
              >
                <Ionicons name="cart-outline" size={14} color={T.mint} />
              </View>
              <Text className="text-[13px]" style={{ color: T.textSoft }}>
                Sales (cash)
              </Text>
            </View>
            <Text className="text-[14px] font-bold" style={{ color: T.text }}>
              {formatShort(cf?.cashIn?.sales || 0)}
            </Text>
          </View>
          <View
            className="p-4 flex-row items-center justify-between"
            style={{ borderTopWidth: 1, borderTopColor: T.border }}
          >
            <View className="flex-row items-center gap-2.5">
              <View
                className="w-8 h-8 rounded-lg items-center justify-center"
                style={{ backgroundColor: T.mintSoft }}
              >
                <Ionicons name="cash-outline" size={14} color={T.mint} />
              </View>
              <Text className="text-[13px]" style={{ color: T.textSoft }}>
                Customer payments
              </Text>
            </View>
            <Text className="text-[14px] font-bold" style={{ color: T.text }}>
              {formatShort(cf?.cashIn?.customerPayments || 0)}
            </Text>
          </View>
          <View
            className="p-4 flex-row items-center justify-between"
            style={{
              borderTopWidth: 1,
              borderTopColor: T.border,
              backgroundColor: T.mintSoft,
            }}
          >
            <Text className="text-[13px] font-bold" style={{ color: '#047857' }}>
              Total In
            </Text>
            <Text className="text-[15px] font-bold" style={{ color: T.mint }}>
              {formatShort(cashIn)}
            </Text>
          </View>
        </Card>
      </View>

      <SectionTitle icon="arrow-up-circle-outline" title="Cash Outflows" color={T.rose} />
      <View className="px-5">
        <Card>
          <View className="p-4 flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5">
              <View
                className="w-8 h-8 rounded-lg items-center justify-center"
                style={{ backgroundColor: T.roseSoft }}
              >
                <Ionicons name="card-outline" size={14} color={T.rose} />
              </View>
              <Text className="text-[13px]" style={{ color: T.textSoft }}>
                Supplier payments
              </Text>
            </View>
            <Text className="text-[14px] font-bold" style={{ color: T.text }}>
              {formatShort(cf?.cashOut?.supplierPayments || 0)}
            </Text>
          </View>
          <View
            className="p-4 flex-row items-center justify-between"
            style={{ borderTopWidth: 1, borderTopColor: T.border }}
          >
            <View className="flex-row items-center gap-2.5">
              <View
                className="w-8 h-8 rounded-lg items-center justify-center"
                style={{ backgroundColor: T.roseSoft }}
              >
                <Ionicons name="receipt-outline" size={14} color={T.rose} />
              </View>
              <Text className="text-[13px]" style={{ color: T.textSoft }}>
                Expenses
              </Text>
            </View>
            <Text className="text-[14px] font-bold" style={{ color: T.text }}>
              {formatShort(cf?.cashOut?.expenses || 0)}
            </Text>
          </View>
          <View
            className="p-4 flex-row items-center justify-between"
            style={{
              borderTopWidth: 1,
              borderTopColor: T.border,
              backgroundColor: T.roseSoft,
            }}
          >
            <Text className="text-[13px] font-bold" style={{ color: '#B91C1C' }}>
              Total Out
            </Text>
            <Text className="text-[15px] font-bold" style={{ color: T.rose }}>
              {formatShort(cashOut)}
            </Text>
          </View>
        </Card>
      </View>

      <View className="h-6" />
    </View>
  )
}

// ================================================================
// MAIN SCREEN
// ================================================================
export default function ReportsScreen() {
  const [tab, setTab] = useState<Tab>('overview')
  const [range, setRange] = useState<RangeKey>('month')
  const [rangeOpen, setRangeOpen] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const dispatch = useDispatch()

  const rangeParams: RangeParams = useMemo(() => buildRangeParams(range), [range])

  const [contentOpacity] = useState(() => new Animated.Value(1))

  useEffect(() => {
    contentOpacity.setValue(0)
    Animated.timing(contentOpacity, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
      easing: Easing.out(Easing.cubic),
    }).start()
  }, [tab, contentOpacity])

  const TABS: { key: Tab; label: string; icon: keyof typeof Ionicons.glyphMap; color: string }[] = [
    { key: 'overview', label: 'Overview', icon: 'grid-outline', color: T.rose },
    { key: 'profit', label: 'Profit', icon: 'trending-up-outline', color: T.mint },
    { key: 'sales', label: 'Sales', icon: 'cart-outline', color: T.lavender },
    { key: 'purchases', label: 'Purchases', icon: 'bag-add-outline', color: T.peach },
    { key: 'inventory', label: 'Inventory', icon: 'cube-outline', color: T.amber },
    { key: 'financial', label: 'Financial', icon: 'wallet-outline', color: T.sky },
    { key: 'cashflow', label: 'Cash Flow', icon: 'swap-horizontal-outline', color: T.rose },
  ]

  const RANGES: { key: RangeKey; label: string; hint: string }[] = useMemo(
    () => [
      { key: 'today', label: 'Today', hint: 'Just today' },
      { key: 'week', label: 'Last 7 days', hint: 'Rolling week' },
      { key: 'month', label: 'Last 30 days', hint: 'Rolling month' },
      { key: 'year', label: 'This year', hint: 'YTD' },
      { key: 'all', label: 'All time', hint: 'Everything' },
    ],
    []
  )

  const activeRange = useMemo(() => RANGES.find((r) => r.key === range)!, [range, RANGES])

  const handleRefresh = async () => {
    setRefreshing(true)
    dispatch(apiSlice.util.resetApiState())
    setTimeout(() => setRefreshing(false), 800)
  }

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'left', 'right']}
      style={{ backgroundColor: T.bg }}
    >
      <View
        style={{
          backgroundColor: T.surface,
          borderBottomWidth: 1,
          borderBottomColor: T.border,
        }}
      >
        <View className="flex-row items-center justify-between px-5 pt-4 pb-3">
          <View>
            <Text className="text-[26px] font-bold" style={{ color: T.text }}>
              Reports
            </Text>
            <Text className="text-[11px] mt-0.5" style={{ color: T.textSoft }}>
              Business intelligence · Live
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setRangeOpen(true)}
            activeOpacity={0.7}
            className="flex-row items-center gap-1.5 px-3 h-9 rounded-full"
            style={{
              backgroundColor: T.roseSoft,
              borderWidth: 1,
              borderColor: T.roseBorder,
            }}
          >
            <Ionicons name="calendar-outline" size={13} color={T.rose} />
            <Text className="text-[12px] font-bold" style={{ color: T.rose }}>
              {activeRange.label}
            </Text>
            <Ionicons name="chevron-down" size={12} color={T.rose} />
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12, gap: 6 }}
        >
          {TABS.map((t) => {
            const active = tab === t.key
            return (
              <TouchableOpacity
                key={t.key}
                onPress={() => setTab(t.key)}
                activeOpacity={0.7}
                className="flex-row items-center gap-1.5 px-3.5 h-9 rounded-full"
                style={{
                  backgroundColor: active ? t.color : T.surfaceAlt,
                  shadowColor: active ? t.color : 'transparent',
                  shadowOpacity: active ? 0.3 : 0,
                  shadowRadius: 6,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: active ? 3 : 0,
                }}
              >
                <Ionicons name={t.icon} size={13} color={active ? '#FFF' : T.textSoft} />
                <Text
                  className="text-[12px] font-bold"
                  style={{ color: active ? '#FFF' : T.textSoft }}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      <Animated.View style={{ flex: 1, opacity: contentOpacity }}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: 40 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={T.rose} />
          }
        >
          {tab === 'overview' && <OverviewSection range={rangeParams} />}
          {tab === 'profit' && <ProfitSection range={rangeParams} />}
          {tab === 'sales' && <SalesSection range={rangeParams} />}
          {tab === 'purchases' && <PurchasesSection range={rangeParams} />}
          {tab === 'inventory' && <InventorySection />}
          {tab === 'financial' && <FinancialSection range={rangeParams} />}
          {tab === 'cashflow' && <CashFlowSection range={rangeParams} />}
        </ScrollView>
      </Animated.View>

      <Modal
        visible={rangeOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setRangeOpen(false)}
      >
        <Pressable
          onPress={() => setRangeOpen(false)}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              top: 100,
              right: 20,
              backgroundColor: T.surface,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: T.border,
              overflow: 'hidden',
              minWidth: 220,
              shadowColor: '#000',
              shadowOpacity: 0.15,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: 8 },
              elevation: 8,
            }}
          >
            {RANGES.map((r, i) => {
              const active = r.key === range
              return (
                <TouchableOpacity
                  key={r.key}
                  onPress={() => {
                    setRange(r.key)
                    setRangeOpen(false)
                  }}
                  activeOpacity={0.7}
                  className="flex-row items-center px-4 py-3"
                  style={{
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderTopColor: T.border,
                    backgroundColor: active ? T.roseSoft : 'transparent',
                  }}
                >
                  <View
                    className="w-5 h-5 rounded-full items-center justify-center mr-3"
                    style={{
                      backgroundColor: active ? T.rose : T.surfaceAlt,
                      borderWidth: active ? 0 : 1,
                      borderColor: T.borderStrong,
                    }}
                  >
                    {active ? <Ionicons name="checkmark" size={12} color="#FFF" /> : null}
                  </View>
                  <View className="flex-1">
                    <Text
                      className="text-[13px] font-semibold"
                      style={{ color: active ? T.rose : T.text }}
                    >
                      {r.label}
                    </Text>
                    <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }}>
                      {r.hint}
                    </Text>
                  </View>
                </TouchableOpacity>
              )
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  )
}
