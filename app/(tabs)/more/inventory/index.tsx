import React, { useMemo, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'

import {
  useGetInventoryQuery,
  useGetLowStockQuery,
  useGetOutOfStockQuery,
  useGetTotalQuantityQuery,
  useGetInventoryValuationQuery,
  useGetStockHistoryQuery,
  useAdjustStockMutation,
  type InventoryItem,
  type StockMovement,
  type StockStatus,
  type MovementType,
} from '../../../../store/api/inventoryApi'

type ScreenMode = 'overview' | 'low-stock' | 'valuation' | 'adjust' | 'history'

const ADJUST_REASONS = [
  'Stock count correction',
  'Damaged goods',
  'Lost / stolen',
  'Return to supplier',
  'Found stock',
  'Transfer',
]

function formatCurrency(amount: number): string {
  return `Rs ${Number(amount || 0).toLocaleString('en-PK', {
    maximumFractionDigits: 2,
  })}`
}

function formatDate(iso?: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  if (diffHours < 1) return 'Just now'
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function performedByName(
  performedBy?: { username: string; email: string } | string
): string | null {
  if (!performedBy) return null
  if (typeof performedBy === 'string') return performedBy
  return performedBy.username
}

function statusTone(status: StockStatus): {
  bg: string
  text: string
  dot: string
  label: string
} {
  if (status === 'in_stock')
    return {
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      dot: '#10B981',
      label: 'In Stock',
    }
  if (status === 'low_stock')
    return {
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      dot: '#F59E0B',
      label: 'Low Stock',
    }
  return {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    dot: '#F43F5E',
    label: 'Out of Stock',
  }
}

function StockBadge({ status }: { status: StockStatus }): React.JSX.Element {
  const tone = statusTone(status)
  return (
    <View className={`flex-row items-center px-2 py-1 rounded-full ${tone.bg}`}>
      <View className="w-1.5 h-1.5 rounded-full mr-1.5" style={{ backgroundColor: tone.dot }} />
      <Text className={`text-[10px] font-bold ${tone.text}`}>{tone.label}</Text>
    </View>
  )
}

function MovementBadge({ type }: { type: MovementType }): React.JSX.Element {
  const tone =
    type === 'purchase' || type === 'return'
      ? {
          bg: 'bg-emerald-50',
          text: 'text-emerald-700',
          icon: 'arrow-up-outline',
          color: '#10B981',
        }
      : type === 'sale' || type === 'damage'
        ? {
            bg: 'bg-rose-50',
            text: 'text-rose-700',
            icon: 'arrow-down-outline',
            color: '#F43F5E',
          }
        : {
            bg: 'bg-blue-50',
            text: 'text-blue-700',
            icon: 'swap-horizontal-outline',
            color: '#3B82F6',
          }

  const label =
    type === 'purchase'
      ? 'Purchase'
      : type === 'sale'
        ? 'Sale'
        : type === 'adjustment'
          ? 'Adjustment'
          : type === 'return'
            ? 'Return'
            : type === 'damage'
              ? 'Damage'
              : 'Transfer'

  return (
    <View className={`flex-row items-center px-2 py-1 rounded-full ${tone.bg}`}>
      <Ionicons name={tone.icon as keyof typeof Ionicons.glyphMap} size={10} color={tone.color} />
      <Text className={`text-[10px] font-bold ml-1 ${tone.text}`}>{label}</Text>
    </View>
  )
}

function OverviewStat({
  label,
  value,
  icon,
  tone,
  hint,
}: {
  label: string
  value: string
  icon: keyof typeof Ionicons.glyphMap
  tone: { bg: string; color: string }
  hint?: string
}): React.JSX.Element {
  return (
    <View className="w-[48%] bg-white rounded-2xl border border-gray-100 p-4 mb-3">
      <View className={`w-10 h-10 rounded-xl ${tone.bg} items-center justify-center mb-3`}>
        <Ionicons name={icon} size={20} color={tone.color} />
      </View>
      <Text className="text-[12px] font-medium text-gray-500 mb-1">{label}</Text>
      <Text className="text-[20px] font-bold text-gray-900">{value}</Text>
      {hint ? <Text className="text-[11px] text-gray-400 mt-1">{hint}</Text> : null}
    </View>
  )
}

function InventoryRow({
  item,
  onPress,
}: {
  item: InventoryItem
  onPress: () => void
}): React.JSX.Element {
  const value = item.currentStock * item.costPrice

  return (
    <TouchableOpacity
      className="flex-row items-center bg-white rounded-2xl border border-gray-100 p-3 mb-2"
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View className="w-12 h-12 rounded-xl bg-emerald-50 items-center justify-center mr-3">
        <Ionicons name="cube-outline" size={22} color="#10B981" />
      </View>

      <View className="flex-1">
        <Text className="text-[14px] font-semibold text-gray-900" numberOfLines={1}>
          {item.product?.name ?? 'Unknown product'}
        </Text>
        <View className="flex-row items-center mt-0.5">
          <Text className="text-[11px] text-gray-500">{item.product?.sku ?? '—'}</Text>
          <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
          <Text className="text-[11px] text-gray-500">{formatDate(item.lastMovementAt)}</Text>
        </View>
        <View className="flex-row items-center mt-1.5">
          <StockBadge status={item.stockStatus} />
          <Text className="text-[11px] text-gray-500 ml-2">
            {item.currentStock} • Min {item.minimumStockLevel}
          </Text>
        </View>
      </View>

      <View className="items-end">
        <Text className="text-[13px] font-bold text-gray-900">{formatCurrency(value)}</Text>
        <Text className="text-[11px] text-gray-400 mt-0.5">
          {formatCurrency(item.costPrice)}/unit
        </Text>
      </View>
    </TouchableOpacity>
  )
}

function SearchBar({
  value,
  onChangeText,
}: {
  value: string
  onChangeText: (v: string) => void
}): React.JSX.Element {
  return (
    <View className="flex-row items-center bg-white border border-gray-200 rounded-xl px-[14px] h-[48px] gap-[10px]">
      <Ionicons name="search-outline" size={18} color="#9CA3AF" />
      <TextInput
        className="flex-1 text-[15px] text-gray-900 py-0"
        placeholder="Search by name or SKU"
        placeholderTextColor="#9CA3AF"
        value={value}
        onChangeText={onChangeText}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {value.length > 0 ? (
        <TouchableOpacity onPress={() => onChangeText('')}>
          <Ionicons name="close-circle" size={18} color="#9CA3AF" />
        </TouchableOpacity>
      ) : null}
    </View>
  )
}

function FilterChips({
  options,
  value,
  onChange,
}: {
  options: { key: string; label: string; count?: number }[]
  value: string
  onChange: (k: string) => void
}): React.JSX.Element {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingRight: 8 }}
    >
      {options.map((opt) => {
        const isActive = opt.key === value
        return (
          <TouchableOpacity
            key={opt.key}
            onPress={() => onChange(opt.key)}
            activeOpacity={0.7}
            className={`flex-row items-center px-3.5 h-9 rounded-full mr-2 ${
              isActive ? 'bg-emerald-500' : 'bg-white border border-gray-200'
            }`}
          >
            <Text
              className={`text-[12px] font-semibold ${isActive ? 'text-white' : 'text-gray-700'}`}
            >
              {opt.label}
            </Text>
            {typeof opt.count === 'number' ? (
              <View
                className={`ml-1.5 px-1.5 py-0.5 rounded-full ${
                  isActive ? 'bg-white/25' : 'bg-gray-100'
                }`}
              >
                <Text
                  className={`text-[10px] font-bold ${isActive ? 'text-white' : 'text-gray-600'}`}
                >
                  {opt.count}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        )
      })}
    </ScrollView>
  )
}

function HistoryRow({
  movement,
  productName,
}: {
  movement: StockMovement
  productName: string
}): React.JSX.Element {
  const isPositive = movement.type === 'purchase' || movement.type === 'return'
  const isNegative = movement.type === 'sale' || movement.type === 'damage'
  const isAdjustment = movement.type === 'adjustment'
  const delta = movement.newStock - movement.previousStock
  const isIncrease = isPositive || (!isNegative && !isAdjustment && delta > 0)
  const performer = performedByName(movement.performedBy)

  return (
    <View className="bg-white rounded-2xl border border-gray-100 p-3 mb-2">
      <View className="flex-row items-center justify-between mb-2">
        <MovementBadge type={movement.type} />
        <Text className="text-[11px] text-gray-400">{formatDate(movement.createdAt)}</Text>
      </View>

      <Text className="text-[13px] font-semibold text-gray-900 mb-0.5">{productName}</Text>
      <Text className="text-[12px] text-gray-500 mb-2">{movement.reason}</Text>

      <View className="flex-row items-center justify-between">
        <Text className="text-[11px] text-gray-500">
          {movement.previousStock} → {movement.newStock} units
          {performer ? ` • by ${performer}` : ''}
        </Text>
        <Text
          className={`text-[13px] font-bold ${
            isAdjustment ? 'text-blue-600' : isIncrease ? 'text-emerald-600' : 'text-rose-600'
          }`}
        >
          {isAdjustment ? '±' : isIncrease ? '+' : '−'}
          {movement.quantity}
        </Text>
      </View>
    </View>
  )
}

function AdjustForm({
  items,
  onCancel,
  onSubmit,
  isLoading,
}: {
  items: InventoryItem[]
  onCancel: () => void
  onSubmit: (payload: { productId: string; newStock: number; reason: string }) => void
  isLoading: boolean
}): React.JSX.Element {
  const [selected, setSelected] = useState<InventoryItem | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [newStock, setNewStock] = useState('')
  const [reason, setReason] = useState(ADJUST_REASONS[0])
  const [reasonPickerOpen, setReasonPickerOpen] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = (): void => {
    if (!selected) {
      setError('Please select a product')
      return
    }
    const parsed = Number(newStock)
    if (Number.isNaN(parsed) || parsed < 0) {
      setError('Enter a valid stock value')
      return
    }
    if (parsed === selected.currentStock) {
      setError('New stock is same as current stock')
      return
    }
    setError('')
    onSubmit({
      productId: selected.product._id,
      newStock: parsed,
      reason,
    })
  }

  return (
    <View>
      <Text className="text-[13px] font-semibold text-gray-700 mb-2">Product</Text>
      <TouchableOpacity
        className="flex-row items-center justify-between bg-gray-50 border border-gray-200 rounded-xl px-[14px] h-[52px] mb-4"
        activeOpacity={0.7}
        onPress={() => setPickerOpen((s) => !s)}
      >
        <Text className={`text-[15px] ${selected ? 'text-gray-900' : 'text-gray-400'}`}>
          {selected ? selected.product.name : 'Select a product'}
        </Text>
        <Ionicons name={pickerOpen ? 'chevron-up' : 'chevron-down'} size={18} color="#9CA3AF" />
      </TouchableOpacity>

      {pickerOpen ? (
        <View className="bg-white border border-gray-200 rounded-xl mb-4 overflow-hidden max-h-[260px]">
          <ScrollView nestedScrollEnabled>
            {items.map((item, i) => (
              <TouchableOpacity
                key={item._id}
                className={`px-4 py-3 flex-row items-center justify-between ${
                  i !== items.length - 1 ? 'border-b border-gray-100' : ''
                } ${selected?._id === item._id ? 'bg-emerald-50' : ''}`}
                onPress={() => {
                  setSelected(item)
                  setNewStock(String(item.currentStock))
                  setPickerOpen(false)
                }}
                activeOpacity={0.6}
              >
                <View className="flex-1">
                  <Text className="text-[14px] font-semibold text-gray-900">
                    {item.product.name}
                  </Text>
                  <Text className="text-[11px] text-gray-500 mt-0.5">
                    {item.product.sku} • Current: {item.currentStock}
                  </Text>
                </View>
                {selected?._id === item._id ? (
                  <Ionicons name="checkmark" size={18} color="#10B981" />
                ) : null}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {selected ? (
        <View className="bg-blue-50 border border-blue-100 rounded-xl p-3 mb-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[12px] text-blue-700">Current stock</Text>
            <Text className="text-[13px] font-bold text-blue-700">
              {selected.currentStock} units
            </Text>
          </View>
          <View className="flex-row items-center justify-between mt-1">
            <Text className="text-[12px] text-blue-700">Minimum level</Text>
            <Text className="text-[13px] font-bold text-blue-700">
              {selected.minimumStockLevel} units
            </Text>
          </View>
        </View>
      ) : null}

      <Text className="text-[13px] font-semibold text-gray-700 mb-2">New Stock Level</Text>
      <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-xl px-[14px] h-[52px] mb-4">
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="Enter new stock"
          placeholderTextColor="#9CA3AF"
          value={newStock}
          onChangeText={setNewStock}
          keyboardType="number-pad"
        />
        <Text className="text-[13px] text-gray-400">units</Text>
      </View>

      <Text className="text-[13px] font-semibold text-gray-700 mb-2">Reason</Text>
      <TouchableOpacity
        className="flex-row items-center justify-between bg-gray-50 border border-gray-200 rounded-xl px-[14px] h-[52px] mb-4"
        activeOpacity={0.7}
        onPress={() => setReasonPickerOpen((s) => !s)}
      >
        <Text className="text-[15px] text-gray-900">{reason}</Text>
        <Ionicons
          name={reasonPickerOpen ? 'chevron-up' : 'chevron-down'}
          size={18}
          color="#9CA3AF"
        />
      </TouchableOpacity>

      {reasonPickerOpen ? (
        <View className="bg-white border border-gray-200 rounded-xl mb-4 overflow-hidden">
          {ADJUST_REASONS.map((r, i) => (
            <TouchableOpacity
              key={r}
              className={`px-4 py-3 ${
                i !== ADJUST_REASONS.length - 1 ? 'border-b border-gray-100' : ''
              } ${r === reason ? 'bg-emerald-50' : ''}`}
              onPress={() => {
                setReason(r)
                setReasonPickerOpen(false)
              }}
              activeOpacity={0.6}
            >
              <Text
                className={`text-[14px] ${
                  r === reason ? 'text-emerald-600 font-semibold' : 'text-gray-900'
                }`}
              >
                {r}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      {error ? (
        <View className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 mb-4">
          <Text className="text-[13px] text-rose-600">{error}</Text>
        </View>
      ) : null}

      <View className="flex-row gap-3 mt-2">
        <TouchableOpacity
          className="flex-1 items-center justify-center h-14 rounded-[14px] bg-gray-100"
          activeOpacity={0.7}
          onPress={onCancel}
          disabled={isLoading}
        >
          <Text className="text-gray-700 text-base font-semibold">Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="flex-[2] flex-row items-center justify-center h-14 rounded-[14px] gap-2 bg-emerald-500"
          style={{ opacity: isLoading ? 0.7 : 1 }}
          activeOpacity={0.85}
          onPress={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text className="text-white text-base font-semibold">Applying...</Text>
            </>
          ) : (
            <>
              <Ionicons name="checkmark-outline" size={18} color="#FFFFFF" />
              <Text className="text-white text-base font-semibold">Apply Adjustment</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}

function LoadingState({ label }: { label: string }): React.JSX.Element {
  return (
    <View className="flex-1 items-center justify-center py-20">
      <ActivityIndicator size="large" color="#10B981" />
      <Text className="text-[13px] text-gray-500 mt-3">{label}</Text>
    </View>
  )
}

function ErrorState({ label, onRetry }: { label: string; onRetry: () => void }): React.JSX.Element {
  return (
    <View className="items-center justify-center py-20 px-8">
      <View className="w-14 h-14 rounded-2xl bg-rose-50 items-center justify-center mb-3">
        <Ionicons name="cloud-offline-outline" size={24} color="#F43F5E" />
      </View>
      <Text className="text-[14px] font-semibold text-gray-900 mb-1">
        Couldn&apos;t load inventory
      </Text>
      <Text className="text-[12px] text-gray-500 text-center mb-4">
        {label || 'Check your connection and try again.'}
      </Text>
      <TouchableOpacity
        className="bg-emerald-500 px-6 h-11 rounded-xl items-center justify-center"
        activeOpacity={0.85}
        onPress={onRetry}
      >
        <Text className="text-white text-[13px] font-semibold">Retry</Text>
      </TouchableOpacity>
    </View>
  )
}

function EmptyState({
  icon,
  title,
  message,
}: {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  message: string
}): React.JSX.Element {
  return (
    <View className="items-center justify-center py-16">
      <View className="w-14 h-14 rounded-2xl bg-gray-100 items-center justify-center mb-3">
        <Ionicons name={icon} size={24} color="#9CA3AF" />
      </View>
      <Text className="text-[14px] font-semibold text-gray-900">{title}</Text>
      <Text className="text-[12px] text-gray-500 mt-1 text-center px-8">{message}</Text>
    </View>
  )
}

function extractErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'data' in error) {
    const data = (error as { data?: { message?: string } }).data
    if (data?.message) return data.message
  }
  return 'Something went wrong. Please try again.'
}

export default function InventoryScreen(): React.JSX.Element {
  const [mode, setMode] = useState<ScreenMode>('overview')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [historyProduct, setHistoryProduct] = useState<InventoryItem | null>(null)

  const {
    data: inventoryData,
    isLoading,
    isError,
    isFetching,
    refetch: refetchInventory,
    error,
  } = useGetInventoryQuery({
    search: query.trim() || undefined,
    status: statusFilter === 'all' ? undefined : (statusFilter as StockStatus),
  })

  const {
    data: lowStockData,
    isLoading: isLoadingLowStock,
    refetch: refetchLowStock,
  } = useGetLowStockQuery()

  const {
    data: outOfStockData,
    isLoading: isLoadingOutOfStock,
    refetch: refetchOutOfStock,
  } = useGetOutOfStockQuery()

  const { data: totalQuantityData, refetch: refetchTotalQuantity } = useGetTotalQuantityQuery()
  const { data: valuationData, refetch: refetchValuation } = useGetInventoryValuationQuery()

  const {
    data: historyData,
    isLoading: isLoadingHistory,
    isFetching: isFetchingHistory,
    refetch: refetchHistory,
  } = useGetStockHistoryQuery(
    {
      productId: historyProduct?.product._id ?? '',
      limit: 50,
    },
    { skip: !historyProduct }
  )

  const [adjustStock, { isLoading: isAdjusting }] = useAdjustStockMutation()

  const items = inventoryData?.inventories ?? []
  const lowStockItems = lowStockData?.inventories ?? []
  const outOfStockItems = outOfStockData?.inventories ?? []
  const totalQuantity = totalQuantityData?.totalQuantity ?? 0
  const totalValue = valuationData?.totalValue ?? 0
  const movements = historyData?.movements ?? []

  // ---- Refresh everything at once ----
  const refreshAll = async (): Promise<void> => {
    await Promise.all([
      refetchInventory(),
      refetchLowStock(),
      refetchOutOfStock(),
      refetchTotalQuantity(),
      refetchValuation(),
    ])
  }

  const stats = useMemo(() => {
    const retailValue = items.reduce((s, i) => s + i.currentStock * i.product.sellingPrice, 0)
    return {
      totalItems: items.length,
      totalQuantity,
      totalValue,
      retailValue,
      lowStock: lowStockItems.length,
      outOfStock: outOfStockItems.length,
      potentialProfit: retailValue - totalValue,
    }
  }, [items, totalQuantity, totalValue, lowStockItems, outOfStockItems])

  const valuationByCategory = useMemo(() => {
    const map = new Map<string, { units: number; value: number }>()
    items.forEach((i) => {
      const category = i.product.category ?? 'Uncategorized'
      const current = map.get(category) ?? { units: 0, value: 0 }
      map.set(category, {
        units: current.units + i.currentStock,
        value: current.value + i.currentStock * i.costPrice,
      })
    })
    return Array.from(map.entries())
      .map(([category, data]) => ({ category, ...data }))
      .sort((a, b) => b.value - a.value)
  }, [items])

  const handleAdjust = async (payload: {
    productId: string
    newStock: number
    reason: string
  }): Promise<void> => {
    try {
      await adjustStock({
        product: payload.productId,
        newStock: payload.newStock,
        reason: payload.reason,
      }).unwrap()
      setMode('overview')
      await refreshAll()
      if (historyProduct?.product._id === payload.productId) {
        refetchHistory()
      }
    } catch (err) {
      console.error('Adjust failed:', err)
    }
  }

  const statusOptions = [
    { key: 'all', label: 'All', count: items.length },
    {
      key: 'in_stock',
      label: 'In Stock',
      count: items.length - stats.lowStock - stats.outOfStock,
    },
    { key: 'low_stock', label: 'Low', count: stats.lowStock },
    { key: 'out_of_stock', label: 'Out', count: stats.outOfStock },
  ]

  if (mode === 'adjust') {
    return (
      <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
        <View className="flex-row items-center justify-between px-5 py-3 border-b border-gray-100">
          <TouchableOpacity
            className="w-10 h-10 rounded-full items-center justify-center bg-gray-100"
            onPress={() => setMode('overview')}
            activeOpacity={0.7}
            disabled={isAdjusting}
          >
            <Ionicons name="close" size={22} color="#111827" />
          </TouchableOpacity>
          <Text className="text-[16px] font-bold text-gray-900">Stock Adjustment</Text>
          <View className="w-10" />
        </View>
        <KeyboardAwareScrollView
          enableOnAndroid
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
        >
          {isLoading ? (
            <LoadingState label="Loading products…" />
          ) : items.length === 0 ? (
            <EmptyState
              icon="cube-outline"
              title="No inventory items"
              message="Add products and their stock before making adjustments."
            />
          ) : (
            <AdjustForm
              items={items}
              onCancel={() => setMode('overview')}
              onSubmit={handleAdjust}
              isLoading={isAdjusting}
            />
          )}
        </KeyboardAwareScrollView>
      </SafeAreaView>
    )
  }

  if (mode === 'history') {
    const title = historyProduct ? historyProduct.product.name : 'All History'

    return (
      <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
        <View className="flex-row items-center justify-between px-5 py-3 bg-white border-b border-gray-100">
          <TouchableOpacity
            className="w-10 h-10 rounded-full items-center justify-center bg-gray-100"
            onPress={() => {
              setMode('overview')
              setHistoryProduct(null)
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={22} color="#111827" />
          </TouchableOpacity>
          <View className="flex-1 items-center">
            <Text className="text-[16px] font-bold text-gray-900">Stock History</Text>
            <Text className="text-[11px] text-gray-500 mt-0.5" numberOfLines={1}>
              {title}
            </Text>
          </View>
          <View className="w-10" />
        </View>

        {!historyProduct ? (
          <EmptyState
            icon="information-circle-outline"
            title="Select a product"
            message="Open a product from the inventory list to view its stock history."
          />
        ) : isLoadingHistory ? (
          <LoadingState label="Loading history…" />
        ) : (
          <FlatList<StockMovement>
            data={movements}
            keyExtractor={(item) => item._id}
            contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
            refreshControl={
              <RefreshControl refreshing={isFetchingHistory} onRefresh={refetchHistory} />
            }
            renderItem={({ item }) => (
              <HistoryRow movement={item} productName={historyProduct.product.name} />
            )}
            ListEmptyComponent={
              <EmptyState
                icon="time-outline"
                title="No stock movements"
                message="Adjustments, sales, and purchases will appear here."
              />
            }
          />
        )}
      </SafeAreaView>
    )
  }

  if (mode === 'low-stock') {
    const alertItems = [...outOfStockItems, ...lowStockItems]

    return (
      <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
        <View className="flex-row items-center justify-between px-5 py-3 bg-white border-b border-gray-100">
          <TouchableOpacity
            className="w-10 h-10 rounded-full items-center justify-center bg-gray-100"
            onPress={() => setMode('overview')}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={22} color="#111827" />
          </TouchableOpacity>
          <Text className="text-[16px] font-bold text-gray-900">Low & Out of Stock</Text>
          <View className="w-10" />
        </View>

        {isLoadingLowStock || isLoadingOutOfStock ? (
          <LoadingState label="Loading alerts…" />
        ) : (
          <FlatList<InventoryItem>
            data={alertItems}
            keyExtractor={(item) => item._id}
            contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
            refreshControl={
              <RefreshControl
                refreshing={isLoadingLowStock || isLoadingOutOfStock}
                onRefresh={refreshAll}
              />
            }
            renderItem={({ item }) => (
              <InventoryRow
                item={item}
                onPress={() => {
                  setHistoryProduct(item)
                  setMode('history')
                }}
              />
            )}
            ListHeaderComponent={
              <View className="mb-4">
                <View className="bg-rose-50 border border-rose-100 rounded-2xl p-4 mb-3">
                  <View className="flex-row items-center mb-1">
                    <Ionicons name="alert-circle" size={16} color="#F43F5E" />
                    <Text className="text-[13px] font-bold text-rose-700 ml-2">Out of Stock</Text>
                  </View>
                  <Text className="text-[12px] text-rose-600">
                    {outOfStockItems.length} products need immediate restocking
                  </Text>
                </View>

                <View className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
                  <View className="flex-row items-center mb-1">
                    <Ionicons name="warning" size={16} color="#F59E0B" />
                    <Text className="text-[13px] font-bold text-amber-700 ml-2">Low Stock</Text>
                  </View>
                  <Text className="text-[12px] text-amber-600">
                    {lowStockItems.length} products approaching minimum
                  </Text>
                </View>
              </View>
            }
            ListEmptyComponent={
              <EmptyState
                icon="checkmark-circle-outline"
                title="All stocked up"
                message="No products are below their minimum stock level."
              />
            }
          />
        )}
      </SafeAreaView>
    )
  }

  if (mode === 'valuation') {
    return (
      <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
        <View className="flex-row items-center justify-between px-5 py-3 bg-white border-b border-gray-100">
          <TouchableOpacity
            className="w-10 h-10 rounded-full items-center justify-center bg-gray-100"
            onPress={() => setMode('overview')}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={22} color="#111827" />
          </TouchableOpacity>
          <Text className="text-[16px] font-bold text-gray-900">Inventory Valuation</Text>
          <View className="w-10" />
        </View>

        {isLoading ? (
          <LoadingState label="Loading valuation…" />
        ) : (
          <ScrollView
            contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
            refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refreshAll} />}
          >
            <View className="bg-emerald-500 rounded-2xl p-5 mb-4 overflow-hidden">
              <View className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-emerald-400 opacity-40" />
              <Text className="text-[11px] font-bold tracking-widest text-emerald-100 mb-1">
                TOTAL INVENTORY VALUE
              </Text>
              <Text className="text-[28px] font-bold text-white">
                {formatCurrency(stats.totalValue)}
              </Text>
              <Text className="text-[12px] text-emerald-50 mt-1">
                {stats.totalQuantity} units across {stats.totalItems} products
              </Text>
            </View>

            <View className="flex-row gap-3 mb-4">
              <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-4">
                <Text className="text-[11px] font-medium text-gray-500 mb-1">Retail Value</Text>
                <Text className="text-[18px] font-bold text-gray-900">
                  {formatCurrency(stats.retailValue)}
                </Text>
              </View>
              <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-4">
                <Text className="text-[11px] font-medium text-gray-500 mb-1">Potential Profit</Text>
                <Text className="text-[18px] font-bold text-emerald-600">
                  {formatCurrency(stats.potentialProfit)}
                </Text>
              </View>
            </View>

            <Text className="text-[13px] font-bold text-gray-900 mb-3 mt-2">
              Valuation by Category
            </Text>

            {valuationByCategory.length === 0 ? (
              <EmptyState
                icon="calculator-outline"
                title="No valuation data"
                message="Add products to your inventory to see valuation."
              />
            ) : (
              valuationByCategory.map((row) => {
                const pct = stats.totalValue > 0 ? (row.value / stats.totalValue) * 100 : 0
                return (
                  <View
                    key={row.category}
                    className="bg-white rounded-2xl border border-gray-100 p-4 mb-2"
                  >
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className="text-[13px] font-semibold text-gray-900">
                        {row.category}
                      </Text>
                      <Text className="text-[13px] font-bold text-gray-900">
                        {formatCurrency(row.value)}
                      </Text>
                    </View>
                    <View className="h-2 rounded-full bg-gray-100 overflow-hidden mb-1.5">
                      <View
                        className="h-full bg-emerald-500"
                        style={{ width: `${Math.min(pct, 100)}%` }}
                      />
                    </View>
                    <View className="flex-row items-center justify-between">
                      <Text className="text-[11px] text-gray-500">{row.units} units</Text>
                      <Text className="text-[11px] text-gray-500">{pct.toFixed(1)}% of total</Text>
                    </View>
                  </View>
                )
              })
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
      <View className="px-5 pt-4 pb-4 bg-white">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-1">
            <Text className="text-[24px] font-bold text-gray-900">Inventory</Text>
            <Text className="text-[12px] text-gray-500 mt-0.5">
              {stats.totalItems} products • {stats.totalQuantity} units
            </Text>
          </View>
          <TouchableOpacity
            className="flex-row items-center bg-emerald-500 pl-3 pr-4 h-11 rounded-full"
            style={{
              shadowColor: '#10B981',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.4,
              shadowRadius: 12,
              elevation: 6,
            }}
            onPress={() => setMode('adjust')}
            activeOpacity={0.85}
          >
            <View className="w-7 h-7 rounded-full bg-white/20 items-center justify-center mr-2">
              <Ionicons name="swap-horizontal" size={16} color="#FFFFFF" />
            </View>
            <Text className="text-white text-[13px] font-bold">Adjust</Text>
          </TouchableOpacity>
        </View>

        <View className="mb-3">
          <SearchBar value={query} onChangeText={setQuery} />
        </View>

        <FilterChips options={statusOptions} value={statusFilter} onChange={setStatusFilter} />
      </View>

      {isLoading ? (
        <LoadingState label="Loading inventory…" />
      ) : isError ? (
        <ErrorState label={extractErrorMessage(error)} onRetry={refetchInventory} />
      ) : (
        <FlatList<InventoryItem>
          data={items}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
          refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refreshAll} />}
          ListHeaderComponent={
            <View className="pt-4">
              <View className="flex-row flex-wrap justify-between">
                <OverviewStat
                  label="Total Value"
                  value={formatCurrency(stats.totalValue)}
                  icon="wallet-outline"
                  tone={{ bg: 'bg-emerald-50', color: '#10B981' }}
                  hint="At cost"
                />
                <OverviewStat
                  label="Total Units"
                  value={String(stats.totalQuantity)}
                  icon="cube-outline"
                  tone={{ bg: 'bg-blue-50', color: '#3B82F6' }}
                  hint={`${stats.totalItems} products`}
                />
                <OverviewStat
                  label="Low Stock"
                  value={String(stats.lowStock)}
                  icon="warning-outline"
                  tone={{ bg: 'bg-amber-50', color: '#F59E0B' }}
                  hint="Needs reorder"
                />
                <OverviewStat
                  label="Out of Stock"
                  value={String(stats.outOfStock)}
                  icon="alert-circle-outline"
                  tone={{ bg: 'bg-rose-50', color: '#F43F5E' }}
                  hint="Urgent"
                />
              </View>

              <View className="flex-row gap-3 mb-4">
                <TouchableOpacity
                  className="flex-1 flex-row items-center justify-center bg-white border border-gray-100 rounded-2xl py-3"
                  activeOpacity={0.7}
                  onPress={() => setMode('low-stock')}
                >
                  <Ionicons name="warning-outline" size={18} color="#F59E0B" />
                  <Text className="text-[13px] font-semibold text-gray-900 ml-2">Alerts</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 flex-row items-center justify-center bg-white border border-gray-100 rounded-2xl py-3"
                  activeOpacity={0.7}
                  onPress={() => setMode('valuation')}
                >
                  <Ionicons name="calculator-outline" size={18} color="#10B981" />
                  <Text className="text-[13px] font-semibold text-gray-900 ml-2">Valuation</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 flex-row items-center justify-center bg-white border border-gray-100 rounded-2xl py-3"
                  activeOpacity={0.7}
                  onPress={() => {
                    setHistoryProduct(null)
                    setMode('history')
                  }}
                >
                  <Ionicons name="time-outline" size={18} color="#3B82F6" />
                  <Text className="text-[13px] font-semibold text-gray-900 ml-2">History</Text>
                </TouchableOpacity>
              </View>

              <Text className="text-[13px] font-bold text-gray-900 mb-2 mt-1">Stock Overview</Text>
            </View>
          }
          renderItem={({ item }) => (
            <InventoryRow
              item={item}
              onPress={() => {
                setHistoryProduct(item)
                setMode('history')
              }}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon="cube-outline"
              title="No inventory yet"
              message={
                query
                  ? 'No products match your search.'
                  : 'Products with stock will appear here once added.'
              }
            />
          }
        />
      )}
    </SafeAreaView>
  )
}
