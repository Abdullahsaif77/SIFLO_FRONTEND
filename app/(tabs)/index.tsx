// app/(tabs)/index.tsx
import React, { useState, useMemo } from 'react'
import { View, Text, ScrollView, RefreshControl } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'

import { DashboardHeader } from '../../components/dasboard/DashboardHeader'
import { WelcomeCard } from '../../components/dasboard/WelcomeCard'
import { RangeFilter, type RangeKey } from '../../components/dasboard/RangeFilter'
import { StatTile } from '../../components/dasboard/StatTile'
import { CompactTile } from '../../components/dasboard/CompactTile'
import { SalesChart } from '../../components/dasboard/SalesChart'
import { ProfitChart } from '../../components/dasboard/ProfitChart'
import { CategoryChart } from '../../components/dasboard/CategoryChart'
import { LowStockList } from '../../components/dasboard/LowStockList'
import { TransactionList } from '../../components/dasboard/TransactionList'
import { SectionHeader } from '../../components/dasboard/SectionHeader'
import { FadeInView } from '../../components/ui/FadeInView'
import { useStaggeredFade } from '../../components/hooks/useStaggeredFade'

import { useGetDashboardQuery, useGetCustomerWiseSalesQuery } from '../../store/api/reportsApi'
import {
  useGetSalesChartQuery,
  useGetProfitChartQuery,
  useGetRecentSalesQuery,
  useGetRecentPurchasesQuery,
} from '../../store/api/dashboardApi'
import { useGetLowStockQuery } from '../../store/api/inventoryApi'

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'GOOD MORNING'
  if (h < 18) return 'GOOD AFTERNOON'
  return 'GOOD EVENING'
}

function formatCurrency(n?: number): string {
  const v = Number(n || 0)
  const sign = v < 0 ? '-' : ''
  const abs = Math.abs(v)
  if (abs >= 1_000_000) return `${sign}Rs ${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${sign}Rs ${(abs / 1_000).toFixed(1)}K`
  return `${sign}Rs ${abs.toFixed(0)}`
}

export default function DashboardScreen(): React.JSX.Element {
  const [range, setRange] = useState<RangeKey>('today')
  const anims = useStaggeredFade(7, 90)

  // ================================================================
  // DASHBOARD (main aggregate)
  // ================================================================
  const { data: dashboardData, isLoading, isFetching, refetch } = useGetDashboardQuery({})

  // ================================================================
  // SUPPORTING QUERIES
  // ================================================================
  const { data: lowStockData, refetch: refetchLowStock } = useGetLowStockQuery()
  const { data: recentSalesData, refetch: refetchRecentSales } = useGetRecentSalesQuery({
    limit: 5,
  })
  const { data: recentPurchasesData, refetch: refetchRecentPurchases } = useGetRecentPurchasesQuery(
    { limit: 5 }
  )
  const { data: salesChartData, refetch: refetchSalesChart } = useGetSalesChartQuery({
    period: '7d',
  })
  const { data: profitChartData, refetch: refetchProfitChart } = useGetProfitChartQuery({
    period: '7d',
  })
  const { data: categorySalesData, refetch: refetchCategorySales } = useGetCustomerWiseSalesQuery({
    limit: 5,
  })

  // ================================================================
  // OWNER
  // ================================================================
  const ownerName = dashboardData?.owner?.name || 'Owner'

  // ================================================================
  // RANGE-AWARE VALUES — every range has a real bucket now
  // ================================================================
  const activeBucket = useMemo(() => {
    if (range === 'today') return dashboardData?.today
    if (range === 'month') return dashboardData?.month
    if (range === 'year') return dashboardData?.year
    return dashboardData?.all
  }, [range, dashboardData])

  // ✅ FIX: API returns `sales.revenue`, not `sales.total`
  const rangeSalesTotal = activeBucket?.sales?.revenue ?? 0
  const rangeSalesCount = activeBucket?.sales?.count ?? 0
  const rangePurchasesTotal = activeBucket?.purchases?.total ?? 0
  const rangePurchasesCount = activeBucket?.purchases?.count ?? 0
  const rangeExpensesTotal = activeBucket?.expenses?.total ?? 0

  // ✅ Profit comes straight from the server (COGS-aware)
  const rangeGrossProfit = activeBucket?.grossProfit ?? 0
  const rangeNetProfit = activeBucket?.netProfit ?? 0
  const rangeCogs = activeBucket?.cogs ?? 0

  const rangeLabel =
    range === 'today'
      ? 'Today'
      : range === 'month'
        ? 'This Month'
        : range === 'year'
          ? 'This Year'
          : 'All Time'

  // ================================================================
  // MONTH SNAPSHOT (used by the Cash & Accounts section)
  // ================================================================
  // ✅ FIX: same field-name correction for month
  const monthSalesTotal = dashboardData?.month?.sales?.revenue ?? 0
  const monthSalesCount = dashboardData?.month?.sales?.count ?? 0
  const monthPurchasesTotal = dashboardData?.month?.purchases?.total ?? 0
  const monthPurchasesCount = dashboardData?.month?.purchases?.count ?? 0
  const monthExpensesTotal = dashboardData?.month?.expenses?.total ?? 0
  const monthNetProfit = dashboardData?.month?.netProfit ?? 0

  // ================================================================
  // TOTALS
  // ================================================================
  const totalCustomers = dashboardData?.totals?.customers ?? 0
  const totalSuppliers = dashboardData?.totals?.suppliers ?? 0
  const totalProducts = dashboardData?.totals?.products ?? 0
  const lowStockCount = dashboardData?.totals?.lowStock ?? 0
  const outOfStockCount = dashboardData?.totals?.outOfStock ?? 0
  // ✅ FIX: receivables & payables live under `accounts`, not `totals`
  const receivablesTotal = dashboardData?.accounts?.receivables ?? 0
  const payablesTotal = dashboardData?.accounts?.payables ?? 0

  // ================================================================
  // LOW STOCK
  // ================================================================
  const lowStockItems = lowStockData?.items ?? []

  // ================================================================
  // CHART DATA
  // ================================================================
  const salesChartPoints = useMemo(
    () =>
      (salesChartData?.data ?? []).map((d: any) => ({
        label: d.label,
        revenue: d.revenue ?? 0,
      })),
    [salesChartData]
  )

  const profitChartPoints = useMemo(
    () =>
      (profitChartData?.data ?? []).map((d: any) => ({
        label: d.label,
        netProfit: d.netProfit ?? 0,
      })),
    [profitChartData]
  )

  // Category share — derived from top customers
  const categoryShares = useMemo(() => {
    const rows = categorySalesData?.data ?? []
    if (rows.length === 0) return []
    const total = rows.reduce((s: number, r: any) => s + (r.totalSales || 0), 0)
    if (total === 0) return []
    const palette = ['#10B981', '#3B82F6', '#F59E0B', '#8B5CF6', '#F43F5E']
    return rows.map((r: any, i: number) => ({
      label: r.customerName || 'Unknown',
      value: r.totalSales || 0,
      color: palette[i % palette.length],
    }))
  }, [categorySalesData])

  // Recent transactions
  const recentTransactions = useMemo(() => {
    const sales = (recentSalesData?.sales ?? []).map((s: any) => ({
      _id: s._id,
      kind: 'sale' as const,
      title: s.invoiceNumber || 'Sale',
      subtitle: s.customer?.name || s.customerName || 'Walk-in',
      amount: s.grandTotal ?? 0,
      date: s.createdAt,
    }))

    const purchases = (recentPurchasesData?.purchases ?? []).map((p: any) => ({
      _id: p._id,
      kind: 'purchase' as const,
      title: p.invoiceNumber || 'Purchase',
      subtitle: p.supplier?.name || p.supplierName || 'Supplier',
      amount: p.grandTotal ?? 0,
      date: p.createdAt,
    }))

    return [...sales, ...purchases]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5)
  }, [recentSalesData, recentPurchasesData])

  // ================================================================
  // REFRESH ALL
  // ================================================================
  const handleRefresh = () => {
    refetch()
    refetchLowStock()
    refetchRecentSales()
    refetchRecentPurchases()
    refetchSalesChart()
    refetchProfitChart()
    refetchCategorySales()
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl refreshing={isFetching && !isLoading} onRefresh={handleRefresh} />
        }
      >
        <DashboardHeader />

        <View className="px-5">
          {/* WELCOME */}
          <FadeInView anim={anims[0]}>
            <WelcomeCard ownerName={ownerName} greeting={getGreeting()} />
          </FadeInView>

          {/* OVERVIEW */}
          <FadeInView anim={anims[1]}>
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-[13px] font-bold text-gray-700">Overview</Text>
              <RangeFilter value={range} onChange={setRange} />
            </View>
          </FadeInView>

          <FadeInView anim={anims[2]}>
            <View className="flex-row flex-wrap justify-between">
              <StatTile
                label={`${rangeLabel} Sales`}
                value={formatCurrency(rangeSalesTotal)}
                subtitle={`${rangeSalesCount} invoices`}
                icon="cart-outline"
                tone="emerald"
              />
              <StatTile
                label={`${rangeLabel} Profit`}
                value={formatCurrency(rangeNetProfit)}
                subtitle={`Gross ${formatCurrency(rangeGrossProfit)} · COGS ${formatCurrency(rangeCogs)}`}
                icon="trending-up-outline"
                tone={rangeNetProfit >= 0 ? 'emerald' : 'rose'}
              />
              <StatTile
                label={`${rangeLabel} Purchases`}
                value={formatCurrency(rangePurchasesTotal)}
                subtitle={`${rangePurchasesCount} bills`}
                icon="bag-add-outline"
                tone="indigo"
              />
              <StatTile
                label={`${rangeLabel} Expenses`}
                value={formatCurrency(rangeExpensesTotal)}
                subtitle={rangeLabel}
                icon="receipt-outline"
                tone="amber"
              />
            </View>
          </FadeInView>

          {/* CASH & ACCOUNTS */}
          <FadeInView anim={anims[3]}>
            <SectionHeader title="Cash & Accounts" />
            <View className="flex-row mb-3">
              <CompactTile
                title="Receivables"
                value={formatCurrency(receivablesTotal)}
                subtitle={`${totalCustomers} customers`}
                icon="arrow-down-outline"
                tone="amber"
              />
              <CompactTile
                title="Payables"
                value={formatCurrency(payablesTotal)}
                subtitle={`${totalSuppliers} suppliers`}
                icon="arrow-up-outline"
                tone="rose"
                isLast
              />
            </View>
            <View className="flex-row mb-3">
              <CompactTile
                title="Month Sales"
                value={formatCurrency(monthSalesTotal)}
                subtitle={`${monthSalesCount} invoices`}
                icon="trending-up-outline"
                tone="violet"
              />
              <CompactTile
                title="Month Profit"
                value={formatCurrency(monthNetProfit)}
                subtitle="This month"
                icon="stats-chart-outline"
                tone={monthNetProfit >= 0 ? 'indigo' : 'rose'}
                isLast
              />
            </View>
            <View className="flex-row mb-3">
              <CompactTile
                title="Month Purchases"
                value={formatCurrency(monthPurchasesTotal)}
                subtitle={`${monthPurchasesCount} bills`}
                icon="bag-add-outline"
                tone="sky"
              />
              <CompactTile
                title="Month Expenses"
                value={formatCurrency(monthExpensesTotal)}
                subtitle="This month"
                icon="receipt-outline"
                tone="amber"
                isLast
              />
            </View>
          </FadeInView>

          {/* PERFORMANCE */}
          <FadeInView anim={anims[4]}>
            <SectionHeader
              title="Performance"
              actionLabel="View reports"
              onAction={() => router.push('/(tabs)/more/reports' as never)}
            />
            <SalesChart data={salesChartPoints} />
            <View className="mt-3">
              <ProfitChart data={profitChartPoints} />
            </View>
            <View className="mt-3">
              <CategoryChart data={categoryShares} />
            </View>
          </FadeInView>

          {/* LOW STOCK */}
          <FadeInView anim={anims[5]}>
            <SectionHeader
              title="Low Stock Alerts"
              actionLabel="Manage"
              onAction={() => router.push('/(tabs)/products' as never)}
            />
            <LowStockList items={lowStockItems} />
          </FadeInView>

          {/* RECENT TRANSACTIONS */}
          <FadeInView anim={anims[6]}>
            <SectionHeader
              title="Recent Transactions"
              actionLabel="See all"
              onAction={() => router.push('/(tabs)/transactions' as never)}
            />
            <TransactionList items={recentTransactions} />
          </FadeInView>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
