// components/reports/InventorySection.tsx
import React from 'react'
import { View, Text, ActivityIndicator } from 'react-native'
import {
  useGetInventoryValueQuery,
  useGetLowStockProductsQuery,
  useGetOutOfStockProductsQuery,
  useGetStockMovementsQuery,
} from '../../store/api/reportsApi'
import { StatCard } from './shared/StatCard'
import { ListRow } from './shared/ListRow'
import { SectionTitle } from './shared/SectionTitle'

function formatPKR(amount: number): string {
  return `Rs ${Number(amount || 0).toLocaleString('en-PK', {
    maximumFractionDigits: 0,
  })}`
}

function formatDate(d?: string) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-PK', {
    day: '2-digit',
    month: 'short',
  })
}

export function InventorySection() {
  const { data: valueData, isLoading: loadingValue } = useGetInventoryValueQuery({})
  const { data: lowStock, isLoading: loadingLow } = useGetLowStockProductsQuery({})
  const { data: outOfStock, isLoading: loadingOut } = useGetOutOfStockProductsQuery({})
  const { data: movements, isLoading: loadingMovements } = useGetStockMovementsQuery({
    limit: 15,
  })

  return (
    <View>
      <SectionTitle text="Inventory Value" />
      <View className="px-5 flex-row gap-3 mb-3">
        <StatCard
          label="Total Cost Value"
          value={formatPKR(valueData?.totalCostValue || 0)}
          icon="cash-outline"
          color="#10B981"
          sublabel={`${valueData?.totalItems || 0} items`}
        />
        <StatCard
          label="Total Quantity"
          value={String(valueData?.totalQuantity || 0)}
          icon="cube-outline"
          color="#6366F1"
        />
      </View>

      <SectionTitle text="Low Stock" trailing={`${lowStock?.count || 0} items`} />
      <View className="px-5">
        {loadingLow ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : (lowStock?.items || []).length === 0 ? (
          <View className="bg-white rounded-2xl border border-gray-100 p-6 items-center">
            <Text className="text-[12px] text-gray-400">All stock is healthy ✓</Text>
          </View>
        ) : (
          <View className="bg-white rounded-2xl border border-gray-100 p-4">
            {(lowStock?.items || []).slice(0, 10).map((it: any, i: number) => (
              <ListRow
                key={it._id || i}
                icon="warning-outline"
                iconColor="#F59E0B"
                iconBg="bg-amber-50"
                title={it.product?.name || '—'}
                subtitle={it.product?.sku}
                right={String(it.currentStock)}
                rightSub={`min ${it.minimumStockLevel}`}
              />
            ))}
          </View>
        )}
      </View>

      <SectionTitle text="Out of Stock" trailing={`${outOfStock?.count || 0} items`} />
      <View className="px-5">
        {loadingOut ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : (outOfStock?.items || []).length === 0 ? (
          <View className="bg-white rounded-2xl border border-gray-100 p-6 items-center">
            <Text className="text-[12px] text-gray-400">No out-of-stock items ✓</Text>
          </View>
        ) : (
          <View className="bg-white rounded-2xl border border-gray-100 p-4">
            {(outOfStock?.items || []).slice(0, 10).map((it: any, i: number) => (
              <ListRow
                key={it._id || i}
                icon="alert-circle-outline"
                iconColor="#EF4444"
                iconBg="bg-rose-50"
                title={it.product?.name || '—'}
                subtitle={it.product?.sku}
                right="0"
                rightSub="out"
              />
            ))}
          </View>
        )}
      </View>

      <SectionTitle text="Recent Stock Movements" />
      <View className="px-5">
        {loadingMovements ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : (movements?.movements || []).length === 0 ? (
          <View className="bg-white rounded-2xl border border-gray-100 p-6 items-center">
            <Text className="text-[12px] text-gray-400">No movements recorded</Text>
          </View>
        ) : (
          <View className="bg-white rounded-2xl border border-gray-100 p-4">
            {(movements?.movements || []).map((m: any, i: number) => {
              const isIn = m.type === 'increase' || m.type === 'return'
              return (
                <ListRow
                  key={m._id || i}
                  icon={isIn ? 'arrow-down-outline' : 'arrow-up-outline'}
                  iconColor={isIn ? '#10B981' : '#F43F5E'}
                  iconBg={isIn ? 'bg-emerald-50' : 'bg-rose-50'}
                  title={m.product?.name || '—'}
                  subtitle={`${m.reason || m.type} · ${formatDate(m.transactionDate)}`}
                  right={`${isIn ? '+' : '−'}${m.quantity}`}
                  rightSub={String(m.newStock)}
                />
              )
            })}
          </View>
        )}
      </View>

      <View className="h-6" />
    </View>
  )
}
