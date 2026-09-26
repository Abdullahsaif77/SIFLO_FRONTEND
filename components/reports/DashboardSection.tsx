// components/reports/DashboardSection.tsx
import React from 'react'
import { View, Text, ActivityIndicator } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useGetDashboardQuery } from '../../store/api/reportsApi'
import { StatCard } from './shared/StatCard'
import { SectionTitle } from './shared/SectionTitle'

function formatPKR(amount: number): string {
  return `Rs ${Number(amount || 0).toLocaleString('en-PK', {
    maximumFractionDigits: 0,
  })}`
}

export function DashboardSection() {
  const { data, isLoading } = useGetDashboardQuery({})

  if (isLoading) {
    return (
      <View className="py-20 items-center">
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    )
  }

  const today = data?.today || {}
  const month = data?.month || {}
  const totals = data?.totals || {}

  return (
    <View>
      <SectionTitle text="Today" />
      <View className="px-5 flex-row gap-3 mb-3">
        <StatCard
          label="Sales"
          value={formatPKR(today.sales?.total || 0)}
          icon="cart-outline"
          color="#10B981"
          sublabel={`${today.sales?.count || 0} orders`}
        />
        <StatCard
          label="Purchases"
          value={formatPKR(today.purchases?.total || 0)}
          icon="bag-add-outline"
          color="#6366F1"
          sublabel={`${today.purchases?.count || 0} bills`}
        />
      </View>
      <View className="px-5 flex-row gap-3 mb-3">
        <StatCard
          label="Expenses"
          value={formatPKR(today.expenses?.total || 0)}
          icon="receipt-outline"
          color="#F43F5E"
        />
        <View className="flex-1" />
      </View>

      <SectionTitle text="This Month" />
      <View className="px-5 flex-row gap-3 mb-3">
        <StatCard
          label="Sales"
          value={formatPKR(month.sales?.total || 0)}
          icon="cart-outline"
          color="#10B981"
          sublabel={`${month.sales?.count || 0} orders`}
        />
        <StatCard
          label="Purchases"
          value={formatPKR(month.purchases?.total || 0)}
          icon="bag-add-outline"
          color="#6366F1"
          sublabel={`${month.purchases?.count || 0} bills`}
        />
      </View>
      <View className="px-5 flex-row gap-3 mb-3">
        <StatCard
          label="Expenses"
          value={formatPKR(month.expenses?.total || 0)}
          icon="receipt-outline"
          color="#F43F5E"
        />
        <View className="flex-1" />
      </View>

      <SectionTitle text="Business Overview" />
      <View className="px-5 flex-row gap-3 mb-3">
        <StatCard
          label="Receivables"
          value={formatPKR(totals.receivables || 0)}
          icon="cash-outline"
          color="#F59E0B"
          sublabel="Customers owe you"
        />
        <StatCard
          label="Payables"
          value={formatPKR(totals.payables || 0)}
          icon="wallet-outline"
          color="#F97316"
          sublabel="You owe suppliers"
        />
      </View>

      <SectionTitle text="Inventory Health" />
      <View className="px-5 flex-row gap-3 mb-3">
        <StatCard
          label="Products"
          value={String(totals.products || 0)}
          icon="cube-outline"
          color="#0EA5E9"
        />
        <StatCard
          label="Low Stock"
          value={String(totals.lowStock || 0)}
          icon="warning-outline"
          color="#F59E0B"
        />
      </View>
      <View className="px-5 flex-row gap-3">
        <StatCard
          label="Out of Stock"
          value={String(totals.outOfStock || 0)}
          icon="alert-circle-outline"
          color="#EF4444"
        />
        <View className="flex-1" />
      </View>

      <SectionTitle text="Contact Base" />
      <View className="px-5 flex-row gap-3">
        <StatCard
          label="Customers"
          value={String(totals.customers || 0)}
          icon="people-outline"
          color="#0EA5E9"
        />
        <StatCard
          label="Suppliers"
          value={String(totals.suppliers || 0)}
          icon="business-outline"
          color="#14B8A6"
        />
      </View>

      <View className="h-6" />
    </View>
  )
}
