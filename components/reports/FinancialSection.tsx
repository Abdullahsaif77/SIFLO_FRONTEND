// components/reports/FinancialSection.tsx
import React from 'react'
import { View, Text, ActivityIndicator } from 'react-native'
import {
  useGetFinancialProfitReportQuery,
  useGetFinancialExpenseReportQuery,
  useGetFinancialReceivablesQuery,
  useGetFinancialPayablesQuery,
  useGetFinancialCashFlowQuery,
} from '../../store/api/reportsApi'
import { StatCard } from './shared/StatCard'
import { ListRow } from './shared/ListRow'
import { SimpleBarRow } from './shared/SimpleBarRow'
import { SectionTitle } from './shared/SectionTitle'

function formatPKR(amount: number): string {
  return `Rs ${Number(amount || 0).toLocaleString('en-PK', {
    maximumFractionDigits: 0,
  })}`
}

export function FinancialSection({ from, to }: { from?: string; to?: string }) {
  const range = { from, to }

  const { data: profit, isLoading: loadingProfit } = useGetFinancialProfitReportQuery(range)
  const { data: expenses, isLoading: loadingExpenses } = useGetFinancialExpenseReportQuery(range)
  const { data: cashFlow, isLoading: loadingCash } = useGetFinancialCashFlowQuery(range)
  const { data: receivables, isLoading: loadingReceivables } = useGetFinancialReceivablesQuery({})
  const { data: payables, isLoading: loadingPayables } = useGetFinancialPayablesQuery({})

  return (
    <View>
      <SectionTitle text="Profit & Loss" />
      <View className="px-5 flex-row gap-3 mb-3">
        <StatCard
          label="Revenue"
          value={formatPKR(profit?.revenue || 0)}
          icon="trending-up-outline"
          color="#10B981"
        />
        <StatCard
          label="COGS"
          value={formatPKR(profit?.cogs || 0)}
          icon="cart-outline"
          color="#F59E0B"
        />
      </View>
      <View className="px-5 flex-row gap-3 mb-3">
        <StatCard
          label="Gross Profit"
          value={formatPKR(profit?.grossProfit || 0)}
          icon="analytics-outline"
          color="#6366F1"
          sublabel={`${profit?.grossMargin || 0}% margin`}
        />
        <StatCard
          label="Net Profit"
          value={formatPKR(profit?.netProfit || 0)}
          icon="trophy-outline"
          color={profit?.netProfit >= 0 ? '#10B981' : '#EF4444'}
          sublabel={`${profit?.netMargin || 0}% margin`}
        />
      </View>

      <SectionTitle text="Cash Flow" />
      <View className="px-5">
        {loadingCash ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : (
          <View className="bg-white rounded-2xl border border-gray-100 p-4">
            <SimpleBarRow
              label="Sales (cash)"
              value={cashFlow?.cashIn?.sales || 0}
              formattedValue={formatPKR(cashFlow?.cashIn?.sales || 0)}
              max={Math.max(cashFlow?.cashIn?.total || 1, cashFlow?.cashOut?.total || 1)}
              color="#10B981"
            />
            <SimpleBarRow
              label="Customer payments"
              value={cashFlow?.cashIn?.customerPayments || 0}
              formattedValue={formatPKR(cashFlow?.cashIn?.customerPayments || 0)}
              max={Math.max(cashFlow?.cashIn?.total || 1, cashFlow?.cashOut?.total || 1)}
              color="#14B8A6"
            />
            <SimpleBarRow
              label="Supplier payments"
              value={cashFlow?.cashOut?.supplierPayments || 0}
              formattedValue={formatPKR(cashFlow?.cashOut?.supplierPayments || 0)}
              max={Math.max(cashFlow?.cashIn?.total || 1, cashFlow?.cashOut?.total || 1)}
              color="#F97316"
            />
            <SimpleBarRow
              label="Expenses"
              value={cashFlow?.cashOut?.expenses || 0}
              formattedValue={formatPKR(cashFlow?.cashOut?.expenses || 0)}
              max={Math.max(cashFlow?.cashIn?.total || 1, cashFlow?.cashOut?.total || 1)}
              color="#F43F5E"
            />

            <View className="h-[1px] bg-gray-100 my-2" />
            <View className="flex-row items-center justify-between pt-1">
              <Text className="text-[13px] font-bold text-gray-900">Net Cash Flow</Text>
              <Text
                className={`text-[15px] font-bold ${
                  (cashFlow?.netCashFlow || 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {(cashFlow?.netCashFlow || 0) >= 0 ? '+' : ''}
                {formatPKR(cashFlow?.netCashFlow || 0)}
              </Text>
            </View>
          </View>
        )}
      </View>

      <SectionTitle text="Expenses by Category" trailing={`${expenses?.overall?.count || 0}`} />
      <View className="px-5">
        {loadingExpenses ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : (expenses?.byCategory || []).length === 0 ? (
          <View className="bg-white rounded-2xl border border-gray-100 p-6 items-center">
            <Text className="text-[12px] text-gray-400">No expenses in range</Text>
          </View>
        ) : (
          <View className="bg-white rounded-2xl border border-gray-100 p-4">
            {(expenses?.byCategory || []).map((e: any, i: number) => (
              <SimpleBarRow
                key={e._id || i}
                label={e.categoryName || 'Uncategorized'}
                sublabel={`${e.count} entries`}
                value={e.total || 0}
                formattedValue={formatPKR(e.total || 0)}
                max={expenses?.byCategory?.[0]?.total || 1}
                color="#F43F5E"
              />
            ))}
          </View>
        )}
      </View>

      <SectionTitle text="Receivables" trailing={`${receivables?.count || 0} customers`} />
      <View className="px-5">
        {loadingReceivables ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : (
          <>
            <View className="bg-amber-50 border border-amber-100 rounded-2xl p-4 mb-3">
              <Text className="text-[11px] font-bold text-amber-700 uppercase tracking-wider mb-1">
                Total Outstanding
              </Text>
              <Text className="text-[20px] font-bold text-amber-800">
                {formatPKR(receivables?.totalReceivable || 0)}
              </Text>
            </View>
            <View className="bg-white rounded-2xl border border-gray-100 p-4">
              {(receivables?.customers || []).slice(0, 8).map((c: any, i: number) => (
                <ListRow
                  key={c._id || i}
                  icon="person-outline"
                  iconColor="#F59E0B"
                  iconBg="bg-amber-50"
                  title={c.name}
                  subtitle={c.phone}
                  right={formatPKR(c.currentBalance)}
                />
              ))}
              {(receivables?.customers || []).length === 0 && (
                <Text className="text-[12px] text-gray-400 text-center py-4">
                  Nothing pending ✓
                </Text>
              )}
            </View>
          </>
        )}
      </View>

      <SectionTitle text="Payables" trailing={`${payables?.count || 0} suppliers`} />
      <View className="px-5">
        {loadingPayables ? (
          <View className="py-8 items-center">
            <ActivityIndicator color="#7C3AED" />
          </View>
        ) : (
          <>
            <View className="bg-orange-50 border border-orange-100 rounded-2xl p-4 mb-3">
              <Text className="text-[11px] font-bold text-orange-700 uppercase tracking-wider mb-1">
                Total Payable
              </Text>
              <Text className="text-[20px] font-bold text-orange-800">
                {formatPKR(payables?.totalPayable || 0)}
              </Text>
            </View>
            <View className="bg-white rounded-2xl border border-gray-100 p-4">
              {(payables?.suppliers || []).slice(0, 8).map((s: any, i: number) => (
                <ListRow
                  key={s._id || i}
                  icon="business-outline"
                  iconColor="#F97316"
                  iconBg="bg-orange-50"
                  title={s.name}
                  subtitle={s.company || s.phone}
                  right={formatPKR(s.currentBalance)}
                />
              ))}
              {(payables?.suppliers || []).length === 0 && (
                <Text className="text-[12px] text-gray-400 text-center py-4">All settled ✓</Text>
              )}
            </View>
          </>
        )}
      </View>

      <View className="h-6" />
    </View>
  )
}
