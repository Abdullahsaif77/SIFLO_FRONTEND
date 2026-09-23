import React, { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, TextInput, RefreshControl } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'

type SectionItem = {
  key: string
  label: string
  description: string
  icon: keyof typeof Ionicons.glyphMap
  color: string
  route: string
  badge?: string
}

type Section = {
  key: string
  title: string
  items: SectionItem[]
}

const SECTIONS: Section[] = [
  {
    key: 'catalog',
    title: 'Catalog',
    items: [
      {
        key: 'products',
        label: 'Products',
        description: 'Manage your product list',
        icon: 'pricetag-outline',
        color: '#10B981',
        route: '/more/Products',
      },
      {
        key: 'inventory',
        label: 'Inventory',
        description: 'Stock levels and adjustments',
        icon: 'cube-outline',
        color: '#8B5CF6',
        route: '/(tabs)/inventory',
      },
    ],
  },
  {
    key: 'people',
    title: 'People',
    items: [
      {
        key: 'customers',
        label: 'Customers',
        description: 'Customer list and balances',
        icon: 'people-outline',
        color: '#10B981',
        route: '/more/customers',
      },
      {
        key: 'suppliers',
        label: 'Suppliers',
        description: 'Vendors and payables',
        icon: 'business-outline',
        color: '#3B82F6',
        route: '/more/suppliers',
      },
    ],
  },
  {
    key: 'operations',
    title: 'Operations',
    items: [
      {
        key: 'sales',
        label: 'Sales',
        description: 'Record sales and invoices',
        icon: 'cart-outline',
        color: '#10B981',
        route: '/(tabs)/sales',
      },
      {
        key: 'sale-returns',
        label: 'Sale Returns',
        description: 'Customer returns and refunds',
        icon: 'return-down-back-outline',
        color: '#F43F5E',
        route: '/more/sale-returns',
      },
      {
        key: 'purchases',
        label: 'Purchases',
        description: 'Record stock purchases',
        icon: 'bag-add-outline',
        color: '#F59E0B',
        route: '/more/purchases',
      },
      {
        key: 'purchase-returns',
        label: 'Purchase Returns',
        description: 'Returns to suppliers',
        icon: 'return-up-back-outline',
        color: '#F97316',
        route: '/more/purchase-returns',
      },
      {
        key: 'expenses',
        label: 'Expenses',
        description: 'Track store expenses',
        icon: 'receipt-outline',
        color: '#F43F5E',
        route: '/more/expenses',
      },
      {
        key: 'cash',
        label: 'Cash Management',
        description: 'Open/close register shifts',
        icon: 'wallet-outline',
        color: '#10B981',
        route: '/more/cash',
      },
    ],
  },
  {
    key: 'ledgers',
    title: 'Ledgers',
    items: [
      {
        key: 'customer-ledger',
        label: 'Customer Ledger',
        description: 'Customer transactions and balances',
        icon: 'person-circle-outline',
        color: '#10B981',
        route: '/more/customer-ledger',
      },
      {
        key: 'supplier-ledger',
        label: 'Supplier Ledger',
        description: 'Supplier transactions and balances',
        icon: 'business-outline',
        color: '#3B82F6',
        route: '/more/supplier-ledger',
      },
    ],
  },
  {
    key: 'documents',
    title: 'Documents',
    items: [
      {
        key: 'invoice',
        label: 'Invoice & Receipt',
        description: 'Print or share documents',
        icon: 'document-text-outline',
        color: '#8B5CF6',
        route: '/more/documents',
      },
      {
        key: 'reports',
        label: 'Reports',
        description: 'Sales, profit, stock analytics',
        icon: 'bar-chart-outline',
        color: '#3B82F6',
        route: '/more/reports',
      },
    ],
  },
  {
    key: 'backup',
    title: 'Backup & Data',
    items: [
      {
        key: 'backup-restore',
        label: 'Backup & Restore',
        description: 'Back up your data or restore a previous backup',
        icon: 'cloud-upload-outline',
        color: '#0EA5E9',
        route: '/more/backup',
      },
      {
        key: 'export-data',
        label: 'Export Data',
        description: 'Export sales, purchases, and products to CSV/Excel',
        icon: 'download-outline',
        color: '#14B8A6',
        route: '/more/export',
      },
    ],
  },
  {
    key: 'settings',
    title: 'Settings',
    items: [
      {
        key: 'business',
        label: 'Business Settings',
        description: 'Store info, tax, currency',
        icon: 'settings-outline',
        color: '#64748B',
        route: '/more/business',
      },
    ],
  },
]

function SectionItemRow({ item }: { item: SectionItem }): React.JSX.Element {
  return (
    <TouchableOpacity
      className="flex-row items-center bg-white px-4 py-3.5"
      activeOpacity={0.6}
      onPress={() => router.push(item.route as never)}
    >
      <View
        className="w-11 h-11 rounded-xl items-center justify-center mr-3"
        style={{ backgroundColor: `${item.color}15` }}
      >
        <Ionicons name={item.icon} size={20} color={item.color} />
      </View>

      <View className="flex-1">
        <Text className="text-[14px] font-semibold text-gray-900">{item.label}</Text>
        <Text className="text-[12px] text-gray-500 mt-0.5">{item.description}</Text>
      </View>

      <Ionicons name="chevron-forward" size={18} color="#D1D5DB" />
    </TouchableOpacity>
  )
}

function SectionGroup({ section }: { section: Section }): React.JSX.Element {
  return (
    <View className="mb-5">
      <Text className="text-[12px] font-bold tracking-wider text-gray-500 mb-2 px-1">
        {section.title.toUpperCase()}
      </Text>
      <View className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {section.items.map((item, i) => (
          <View
            key={item.key}
            className={i !== section.items.length - 1 ? 'border-b border-gray-100' : ''}
          >
            <SectionItemRow item={item} />
          </View>
        ))}
      </View>
    </View>
  )
}

export default function MoreScreen(): React.JSX.Element {
  const [query, setQuery] = useState('')

  const filteredSections = SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.label.toLowerCase().includes(query.toLowerCase())),
  })).filter((section) => section.items.length > 0)

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => {}} />}
      >
        {/* Header */}
        <View className="px-5 pt-4 pb-4 bg-white">
          <Text className="text-[24px] font-bold text-gray-900">More</Text>
          <Text className="text-[13px] text-gray-500 mt-1">Manage everything in your store</Text>
        </View>

        <View className="px-5 pt-5">
          {/* Search */}
          <View className="flex-row items-center bg-white border border-gray-200 rounded-xl px-[14px] h-[48px] gap-[10px] mb-6">
            <Ionicons name="search-outline" size={18} color="#9CA3AF" />
            <TextInput
              className="flex-1 text-[15px] text-gray-900 py-0"
              placeholder="Search settings"
              placeholderTextColor="#9CA3AF"
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {query.length > 0 ? (
              <TouchableOpacity onPress={() => setQuery('')}>
                <Ionicons name="close-circle" size={18} color="#9CA3AF" />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Sections */}
          {filteredSections.length === 0 ? (
            <View className="items-center justify-center py-12">
              <View className="w-14 h-14 rounded-2xl bg-gray-100 items-center justify-center mb-3">
                <Ionicons name="search-outline" size={24} color="#9CA3AF" />
              </View>
              <Text className="text-[14px] font-semibold text-gray-900">No results</Text>
              <Text className="text-[12px] text-gray-500 mt-1">Try a different search term</Text>
            </View>
          ) : (
            filteredSections.map((section) => <SectionGroup key={section.key} section={section} />)
          )}

          {/* Footer version */}
          <View className="items-center mt-4 mb-2">
            <Text className="text-[11px] text-gray-400">Siflo POS • v1.0.0</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
