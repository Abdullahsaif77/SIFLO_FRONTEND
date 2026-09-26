// components/reports/PurchasesSection.tsx
import React from 'react'
import { View, Text, ActivityIndicator } from 'react-native'
import {
  useGetSupplierWisePurchasesQuery,
  useGetProductWisePurchasesQuery,
  useGetPurchasesMonthlyReportQuery,
} from '../../store/api/reportsApi'
import { ListRow } from './shared/ListRow'
import { SimpleBarRow } from './shared/SimpleBarRow'
import { SectionTitle } from './shared/SectionTitle'

function formatPKR(amount: number): string {
  return `Rs ${Number(amount || 0).toLocaleString('en-PK', {
    maximumFractionDigits: 0,
  })}`
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

export function PurchasesSection({ from, to }: { from?: string; to?: string }) {
  const range = { from, to }
  const year = new Date().getFullYear()

  const { data: suppliers, isLoading: loadingSuppliers } = useGetSupplierWisePurchasesQuery({
    ...range,
    limit: 10,
  })
  const { data: products, isLoading: loadingProducts } = useGetProductWisePurchasesQuery({
    ...range,
    limit: 10,
  })
  const { data: monthly, isLoading: loadingMonthly } = useGetPurchasesMonthlyReportQuery({
    year,
  })

  return (
    <View>
      <SectionTitle text="Top Suppliers" trailing={`${suppliers?.count || 0}`} />
      <View className="px-5">
        {loadingSuppliers ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : (suppliers?.data || []).length === 0 ? (
          <View className="bg-white rounded-2xl border border-gray-100 p-6 items-center">
            <Text className="text-[12px] text-gray-400">No purchases in range</Text>
          </View>
        ) : (
          <View className="bg-white rounded-2xl border border-gray-100 p-4">
            {(suppliers?.data || []).map((s: any, i: number) => (
              <ListRow
                key={s._id || i}
                icon="business-outline"
                iconColor="#14B8A6"
                iconBg="bg-teal-50"
                title={s.supplierName || '—'}
                subtitle={`${s.count} bills`}
                right={formatPKR(s.totalPurchases || 0)}
                rightSub={s.totalRemaining > 0 ? `${formatPKR(s.totalRemaining)} due` : undefined}
              />
            ))}
          </View>
        )}
      </View>

      <SectionTitle text="Top Purchased Products" trailing={`${products?.count || 0}`} />
      <View className="px-5">
        {loadingProducts ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : (products?.data || []).length === 0 ? (
          <View className="bg-white rounded-2xl border border-gray-100 p-6 items-center">
            <Text className="text-[12px] text-gray-400">No products purchased</Text>
          </View>
        ) : (
          <View className="bg-white rounded-2xl border border-gray-100 p-4">
            {(products?.data || []).map((p: any, i: number) => (
              <SimpleBarRow
                key={p._id || i}
                label={p.name || '—'}
                sublabel={`${p.quantity} units`}
                value={p.totalSpent || 0}
                formattedValue={formatPKR(p.totalSpent || 0)}
                max={products?.data?.[0]?.totalSpent || 1}
                color="#6366F1"
              />
            ))}
          </View>
        )}
      </View>

      <SectionTitle text={`Monthly Purchases (${year})`} />
      <View className="px-5">
        {loadingMonthly ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : (
          <View className="bg-white rounded-2xl border border-gray-100 p-4">
            {(() => {
              const max = Math.max(
                ...((monthly?.months || []).map((m: any) => m.totalPurchases || 0) || [1])
              )
              return (monthly?.months || []).map((m: any) => (
                <SimpleBarRow
                  key={m.month}
                  label={MONTH_NAMES[m.month - 1]}
                  sublabel={m.count ? `${m.count} bills` : undefined}
                  value={m.totalPurchases || 0}
                  formattedValue={formatPKR(m.totalPurchases || 0)}
                  max={max || 1}
                  color="#6366F1"
                />
              ))
            })()}
          </View>
        )}
      </View>

      <View className="h-6" />
    </View>
  )
}
