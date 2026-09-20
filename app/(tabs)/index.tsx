import React, { useState } from 'react'
import { View, Text, ScrollView, RefreshControl } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'

import { DashboardHeader } from '../../components/dasboard/DashboardHeader'
import { WelcomeCard } from '../../components/dasboard/WelcomeCard'
import { RangeFilter } from '../../components/dasboard/RangeFilter'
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

import {
  COMPACT_CARDS,
  LOW_STOCK,
  OWNER_NAME,
  RECENT_TRANSACTIONS,
  STAT_CARDS,
  WEEKLY_PROFIT,
  WEEKLY_SALES,
  type RangeKey,
} from '../../components/constants/dasboard'

function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'GOOD MORNING'
  if (h < 18) return 'GOOD AFTERNOON'
  return 'GOOD EVENING'
}

export default function DashboardScreen(): React.JSX.Element {
  const [range, setRange] = useState<RangeKey>('today')
  const anims = useStaggeredFade(7, 90)

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => {}} />}
      >
        <DashboardHeader />

        <View className="px-5">
          <FadeInView anim={anims[0]}>
            <WelcomeCard ownerName={OWNER_NAME} greeting={getGreeting()} />
          </FadeInView>

          <FadeInView anim={anims[1]}>
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-[13px] font-bold text-gray-700">Overview</Text>
              <RangeFilter value={range} onChange={setRange} />
            </View>
          </FadeInView>

          <FadeInView anim={anims[2]}>
            <View className="flex-row flex-wrap justify-between">
              {STAT_CARDS.map((card) => (
                <StatTile key={card.key} card={card} />
              ))}
            </View>
          </FadeInView>

          <FadeInView anim={anims[3]}>
            <SectionHeader title="Cash & Accounts" />
            <View className="flex-row mb-3">
              {COMPACT_CARDS.slice(0, 2).map((card) => (
                <CompactTile key={card.key} card={card} />
              ))}
            </View>
            <View className="flex-row mb-3">
              {COMPACT_CARDS.slice(2, 4).map((card) => (
                <CompactTile key={card.key} card={card} />
              ))}
            </View>
          </FadeInView>

          <FadeInView anim={anims[4]}>
            <SectionHeader
              title="Performance"
              actionLabel="View reports"
              onAction={() => router.push('/(tabs)/reports' as never)}
            />
            <SalesChart data={WEEKLY_SALES} />
            <View className="mt-3">
              <ProfitChart data={WEEKLY_PROFIT} />
            </View>
            <View className="mt-3">
              <CategoryChart />
            </View>
          </FadeInView>

          <FadeInView anim={anims[5]}>
            <SectionHeader
              title="Low Stock Alerts"
              actionLabel="Manage"
              onAction={() => router.push('/(tabs)/products' as never)}
            />
            <LowStockList items={LOW_STOCK} />
          </FadeInView>

          <FadeInView anim={anims[6]}>
            <SectionHeader
              title="Recent Transactions"
              actionLabel="See all"
              onAction={() => router.push('/(tabs)/transactions' as never)}
            />
            <TransactionList items={RECENT_TRANSACTIONS} />
          </FadeInView>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
