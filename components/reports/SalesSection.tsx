// components/reports/SalesSection.tsx
import React from 'react'
import { View, Text, ActivityIndicator } from 'react-native'
import {
  useGetProductWiseSalesQuery,
  useGetCustomerWiseSalesQuery,
  useGetCategoryWiseSalesQuery,
} from '../../store/api/reportsApi'
import { ListRow } from './shared/ListRow'
import { SimpleBarRow } from './shared/SimpleBarRow'
import { SectionTitle } from './shared/SectionTitle'

function formatPKR(amount: number): string {
  return `Rs ${Number(amount || 0).toLocaleString('en-PK', {
    maximumFractionDigits: 0,
  })}`
}

export function SalesSection({ from, to }: { from?: string; to?: string }) {
  const range = { from, to }

  const { data: products, isLoading: loadingProducts } = useGetProductWiseSalesQuery({
    ...range,
    limit: 10,
  })
  const { data: customers, isLoading: loadingCustomers } = useGetCustomerWiseSalesQuery({
    ...range,
    limit: 10,
  })
  const { data: categories, isLoading: loadingCategories } = useGetCategoryWiseSalesQuery(range)

  return (
    <View>
      <SectionTitle text="Top Products" trailing={`${products?.count || 0}`} />
      <View className="px-5">
        {loadingProducts ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : (products?.data || []).length === 0 ? (
          <View className="bg-white rounded-2xl border border-gray-100 p-6 items-center">
            <Text className="text-[12px] text-gray-400">No sales in range</Text>
          </View>
        ) : (
          <View className="bg-white rounded-2xl border border-gray-100 p-4">
            {(products?.data || []).map((p: any, i: number) => (
              <SimpleBarRow
                key={p._id || i}
                label={p.name || '—'}
                sublabel={`${p.quantity} sold`}
                value={p.revenue || 0}
                formattedValue={formatPKR(p.revenue || 0)}
                max={products?.data?.[0]?.revenue || 1}
                color="#10B981"
              />
            ))}
          </View>
        )}
      </View>

      <SectionTitle text="Top Customers" trailing={`${customers?.count || 0}`} />
      <View className="px-5">
        {loadingCustomers ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : (customers?.data || []).length === 0 ? (
          <View className="bg-white rounded-2xl border border-gray-100 p-6 items-center">
            <Text className="text-[12px] text-gray-400">No customer sales</Text>
          </View>
        ) : (
          <View className="bg-white rounded-2xl border border-gray-100 p-4">
            {(customers?.data || []).map((c: any, i: number) => (
              <ListRow
                key={c._id || i}
                icon="person-outline"
                iconColor="#0EA5E9"
                iconBg="bg-sky-50"
                title={c.customerName || 'Walk-in'}
                subtitle={`${c.count} orders`}
                right={formatPKR(c.totalSales || 0)}
                rightSub={c.totalRemaining > 0 ? `${formatPKR(c.totalRemaining)} due` : undefined}
              />
            ))}
          </View>
        )}
      </View>

      <SectionTitle text="By Category" trailing={`${categories?.count || 0}`} />
      <View className="px-5">
        {loadingCategories ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : (categories?.data || []).length === 0 ? (
          <View className="bg-white rounded-2xl border border-gray-100 p-6 items-center">
            <Text className="text-[12px] text-gray-400">No category data</Text>
          </View>
        ) : (
          <View className="bg-white rounded-2xl border border-gray-100 p-4">
            {(categories?.data || []).map((c: any, i: number) => (
              <SimpleBarRow
                key={c._id || i}
                label={c.categoryName || 'Uncategorized'}
                sublabel={`${c.quantity} units`}
                value={c.revenue || 0}
                formattedValue={formatPKR(c.revenue || 0)}
                max={categories?.data?.[0]?.revenue || 1}
                color="#6366F1"
              />
            ))}
          </View>
        )}
      </View>

      <View className="h-6" />
    </View>
  )
}
