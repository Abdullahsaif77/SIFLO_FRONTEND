// screens/ExpensesScreen.tsx
import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  SectionList,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'

import {
  useGetExpensesQuery,
  useSearchExpensesQuery,
  useGetExpenseStatsQuery,
  useCreateExpenseMutation,
  useCancelExpenseMutation,
  useDeleteExpenseMutation,
} from '../../../../store/api/expenseApi'

import {
  useGetExpenseCategoriesQuery,
  useCreateExpenseCategoryMutation,
  useUpdateExpenseCategoryMutation,
  useDeactivateExpenseCategoryMutation,
  useActivateExpenseCategoryMutation,
  useDeleteExpenseCategoryMutation,
} from '../../../../store/api/expenseCategoryApi'

// ---------- Types ----------
type ExpenseStatus = 'active' | 'cancelled'
type CategoryStatus = 'active' | 'inactive'

type ExpenseCategory = {
  _id: string
  name: string
  description?: string
  status: CategoryStatus
  createdAt?: string
}

type Expense = {
  _id: string
  expenseNumber: string
  category: ExpenseCategory | string
  categoryName?: string
  amount: number
  paymentMethod: string
  expenseDate: string
  reference?: string
  description?: string
  notes?: string
  status: ExpenseStatus
  createdAt: string
}

type Tab = 'expenses' | 'categories'

// ---------- Helpers ----------
const formatPKR = (n: number) =>
  `Rs ${Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`

const shortDate = (d?: string) =>
  d ? new Date(d).toLocaleDateString('en-PK', { day: '2-digit', month: 'short' }) : '—'

const fullDate = (d?: string) =>
  d ? new Date(d).toLocaleDateString('en-PK', { dateStyle: 'medium' }) : '—'

const dayKey = (d: string | undefined, today: string, yesterday: string) => {
  if (!d) return 'Unknown'
  const dt = new Date(d)
  if (dt.toDateString() === today) return 'Today'
  if (dt.toDateString() === yesterday) return 'Yesterday'
  return dt.toLocaleDateString('en-PK', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
  })
}

const catName = (e: Expense) =>
  typeof e.category === 'object' && e.category ? e.category.name : e.categoryName || '—'

const CAT_COLORS = [
  '#10B981',
  '#F59E0B',
  '#F43F5E',
  '#3B82F6',
  '#8B5CF6',
  '#06B6D4',
  '#EC4899',
  '#F97316',
]

const catColor = (name?: string) => {
  const idx = (name?.charCodeAt(0) || 0) % CAT_COLORS.length
  return CAT_COLORS[idx]
}

const toLocalDateStr = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// ================================================================
// MAIN
// ================================================================
export default function ExpensesScreen() {
  const [tab, setTab] = useState<Tab>('expenses')
  const [showAdd, setShowAdd] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)

  const expensesRefetch = useRef<(() => void) | null>(null)
  const categoriesRefetch = useRef<(() => void) | null>(null)

  const handleExpenseCreated = () => {
    expensesRefetch.current?.()
  }

  const handleCategoryCreated = () => {
    categoriesRefetch.current?.()
    expensesRefetch.current?.()
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
      <View className="px-5 pt-4 pb-2 bg-white">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-[28px] font-bold text-gray-900">Money Out</Text>
          <TouchableOpacity
            className="w-11 h-11 rounded-full bg-rose-50 items-center justify-center"
            onPress={() => setShowAdd(true)}
          >
            <Ionicons name="add" size={22} color="#F43F5E" />
          </TouchableOpacity>
        </View>

        <View className="flex-row bg-gray-100 rounded-2xl p-1">
          {(['expenses', 'categories'] as const).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setTab(t)}
              className={`flex-1 h-10 rounded-xl items-center justify-center ${
                tab === t ? 'bg-white' : ''
              }`}
              activeOpacity={0.7}
            >
              <Text
                className={`text-[13px] font-bold ${tab === t ? 'text-gray-900' : 'text-gray-500'}`}
              >
                {t === 'expenses' ? 'Expenses' : 'Categories'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {tab === 'expenses' ? (
        <ExpensesTab
          onOpenDetail={setDetailId}
          onRequestAdd={() => setShowAdd(true)}
          registerRefetch={(fn) => {
            expensesRefetch.current = fn
          }}
        />
      ) : (
        <CategoriesTab
          registerRefetch={(fn) => {
            categoriesRefetch.current = fn
          }}
        />
      )}

      {detailId ? (
        <ExpenseDetailSheet visible={true} expenseId={detailId} onClose={() => setDetailId(null)} />
      ) : null}

      {/*
        ✅ KEY FIX: pass a `key` that changes each time the modal opens.
        React unmounts + remounts the modal on key change, which resets
        all internal state automatically — no effect needed.
      */}
      {showAdd ? (
        <CreateExpenseModal
          key={`create-${tab}-${showAdd}`}
          visible={true}
          defaultTab={tab}
          onClose={() => setShowAdd(false)}
          onExpenseCreated={handleExpenseCreated}
          onCategoryCreated={handleCategoryCreated}
        />
      ) : null}
    </SafeAreaView>
  )
}

// ================================================================
// EXPENSES TAB
// ================================================================
function ExpensesTab({
  onOpenDetail,
  onRequestAdd,
  registerRefetch,
}: {
  onOpenDetail: (id: string) => void
  onRequestAdd: () => void
  registerRefetch: (fn: () => void) => void
}) {
  const [query, setQuery] = useState('')
  const [range, setRange] = useState<'week' | 'month' | 'all'>('month')
  const [activeCat, setActiveCat] = useState<string>('all')

  // ✅ Stabilize "today" / "yesterday" so `dayKey` doesn't call new Date() in render
  const [todayKey] = useState(() => {
    const d = new Date()
    const y = new Date()
    y.setDate(d.getDate() - 1)
    return {
      today: d.toDateString(),
      yesterday: y.toDateString(),
    }
  })

  const dateRange = useMemo(() => {
    if (range === 'all') return {}
    const to = new Date()
    const from = new Date()
    if (range === 'week') from.setDate(to.getDate() - 7)
    else from.setMonth(to.getMonth() - 1)
    return {
      from: toLocalDateStr(from),
      to: toLocalDateStr(to),
    }
  }, [range])

  const {
    data: expensesData,
    isLoading,
    isFetching,
    refetch: refetchExpenses,
  } = useGetExpensesQuery({
    ...dateRange,
    category: activeCat !== 'all' ? activeCat : undefined,
    limit: 200,
  })

  const {
    data: searchData,
    isFetching: searching,
    refetch: refetchSearch,
  } = useSearchExpensesQuery(query, { skip: query.trim().length === 0 })

  const { data: statsData, refetch: refetchStats } = useGetExpenseStatsQuery(dateRange)

  const { data: catsData, refetch: refetchCats } = useGetExpenseCategoriesQuery({
    status: 'active',
  })

  useEffect(() => {
    registerRefetch(() => {
      refetchExpenses()
      refetchStats()
      refetchCats()
      if (query.trim()) refetchSearch()
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, refetchExpenses, refetchStats, refetchCats, refetchSearch])

  const categories: ExpenseCategory[] = catsData?.categories || catsData || []

  const expenses: Expense[] = useMemo(() => {
    if (query.trim()) return searchData?.expenses || []
    return expensesData?.expenses || []
  }, [query, searchData, expensesData])

  const totalFromServer: number = useMemo(() => {
    if (query.trim()) {
      return (searchData?.expenses || [])
        .filter((e: Expense) => e.status === 'active')
        .reduce((s: number, e: Expense) => s + e.amount, 0)
    }
    const serverTotal = expensesData?.totalAmount
    if (typeof serverTotal === 'number' && serverTotal > 0) return serverTotal
    return (expensesData?.expenses || [])
      .filter((e: Expense) => e.status === 'active')
      .reduce((s: number, e: Expense) => s + e.amount, 0)
  }, [query, searchData, expensesData])

  const countFromServer: number = useMemo(() => {
    if (query.trim()) return searchData?.count ?? 0
    return expensesData?.total ?? expenses.length
  }, [query, expensesData, searchData, expenses.length])

  const sections = useMemo(() => {
    const map = new Map<string, Expense[]>()
    expenses.forEach((e) => {
      const k = dayKey(e.expenseDate || e.createdAt, todayKey.today, todayKey.yesterday)
      if (!map.has(k)) map.set(k, [])
      map.get(k)!.push(e)
    })
    return Array.from(map.entries()).map(([title, data]) => ({ title, data }))
  }, [expenses, todayKey])

  const stats: any = statsData || {}
  const topCategory = stats.byCategory?.[0]
  const topCategoryLabel = topCategory?.categoryName || '—'

  const handleRefresh = () => {
    refetchExpenses()
    refetchStats()
    refetchCats()
    if (query.trim()) refetchSearch()
  }

  return (
    <View className="flex-1">
      <View className="px-5 pt-4 pb-5 bg-white">
        <View className="rounded-3xl p-5 mb-4" style={{ backgroundColor: '#E11D48' }}>
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[11px] font-bold text-rose-100 uppercase tracking-wider">
              {range === 'week' ? 'Last 7 days' : range === 'month' ? 'This month' : 'All time'}
            </Text>
            <Ionicons name="trending-up" size={16} color="#FECDD3" />
          </View>
          <Text className="text-[32px] font-bold text-white mb-1">
            {formatPKR(totalFromServer)}
          </Text>
          <View className="flex-row items-center">
            <Text className="text-[11px] text-rose-100">{countFromServer} expenses</Text>
            {topCategory ? (
              <>
                <View className="w-1 h-1 rounded-full bg-rose-200 mx-2" />
                <Text className="text-[11px] text-rose-100">Top: {topCategoryLabel}</Text>
              </>
            ) : null}
          </View>
        </View>

        <View className="flex-row gap-2 mb-4">
          {(['week', 'month', 'all'] as const).map((r) => (
            <TouchableOpacity
              key={r}
              onPress={() => setRange(r)}
              className={`px-4 h-8 rounded-full items-center justify-center ${
                range === r ? 'bg-rose-500' : 'bg-gray-100'
              }`}
            >
              <Text
                className={`text-[12px] font-bold capitalize ${
                  range === r ? 'text-white' : 'text-gray-600'
                }`}
              >
                {r === 'week' ? '7 days' : r === 'month' ? '30 days' : 'All'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View className="flex-row items-center bg-gray-100 rounded-2xl px-4 h-12 gap-2">
          <Ionicons name="search" size={18} color="#9CA3AF" />
          <TextInput
            className="flex-1 text-[14px] text-gray-900 py-0"
            placeholder="Search expenses"
            placeholderTextColor="#9CA3AF"
            value={query}
            onChangeText={setQuery}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View className="bg-white pb-3">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}
        >
          <CategoryRailItem
            active={activeCat === 'all'}
            label="All"
            icon="apps-outline"
            color="#111827"
            onPress={() => setActiveCat('all')}
          />
          {categories.map((c) => (
            <CategoryRailItem
              key={c._id}
              active={activeCat === c._id}
              label={c.name}
              icon="pricetag-outline"
              color={catColor(c.name)}
              onPress={() => setActiveCat(c._id)}
            />
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#F43F5E" />
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item._id}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={{ paddingBottom: 100 }}
          refreshControl={
            <RefreshControl
              refreshing={isFetching || searching}
              onRefresh={handleRefresh}
              tintColor="#F43F5E"
            />
          }
          renderSectionHeader={({ section: { title, data } }) => {
            const dayTotal = data
              .filter((e) => e.status === 'active')
              .reduce((s, e) => s + e.amount, 0)
            return (
              <View className="flex-row items-center justify-between px-5 pt-5 pb-2">
                <Text className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                  {title}
                </Text>
                <Text className="text-[11px] font-bold text-gray-500">{formatPKR(dayTotal)}</Text>
              </View>
            )
          }}
          renderItem={({ item, index, section }) => (
            <TimelineRow
              expense={item}
              isLast={index === section.data.length - 1}
              onPress={() => onOpenDetail(item._id)}
            />
          )}
          ListEmptyComponent={
            <View className="items-center justify-center py-20">
              <View className="w-16 h-16 rounded-full bg-rose-50 items-center justify-center mb-3">
                <Ionicons name="receipt-outline" size={28} color="#F43F5E" />
              </View>
              <Text className="text-[14px] font-bold text-gray-900">No expenses yet</Text>
              <Text className="text-[12px] text-gray-500 mt-1 mb-4">
                Record your first one to get started
              </Text>
              <TouchableOpacity
                onPress={onRequestAdd}
                className="flex-row items-center bg-rose-500 px-5 h-11 rounded-full"
              >
                <Ionicons name="add" size={18} color="#FFF" />
                <Text className="text-white text-[13px] font-bold ml-1">Add Expense</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  )
}

// ---------- Category rail item ----------
function CategoryRailItem({
  active,
  label,
  icon,
  color,
  onPress,
}: {
  active: boolean
  label: string
  icon: keyof typeof Ionicons.glyphMap
  color: string
  onPress: () => void
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} className="items-center">
      <View
        className="w-14 h-14 rounded-2xl items-center justify-center mb-1.5"
        style={{ backgroundColor: active ? color : `${color}10` }}
      >
        <Ionicons name={icon} size={22} color={active ? '#FFF' : color} />
      </View>
      <Text
        className={`text-[11px] font-bold max-w-[64px] ${
          active ? 'text-gray-900' : 'text-gray-500'
        }`}
        numberOfLines={1}
      >
        {label}
      </Text>
    </TouchableOpacity>
  )
}

// ---------- Timeline row ----------
function TimelineRow({
  expense,
  isLast,
  onPress,
}: {
  expense: Expense
  isLast: boolean
  onPress: () => void
}) {
  const cancelled = expense.status === 'cancelled'
  const color = catColor(catName(expense))

  return (
    <Pressable
      onPress={onPress}
      className="px-5 flex-row"
      style={({ pressed }) => ({
        opacity: pressed ? 0.6 : cancelled ? 0.5 : 1,
      })}
    >
      <View className="w-10 items-center">
        <View className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
        {!isLast && <View className="w-[1px] flex-1 mt-1" style={{ backgroundColor: '#E5E7EB' }} />}
      </View>

      <View
        className={`flex-1 flex-row items-center py-3 ${isLast ? '' : 'border-b border-gray-100'}`}
      >
        <View className="flex-1 mr-3">
          <Text
            className={`text-[14px] font-semibold ${
              cancelled ? 'text-gray-400 line-through' : 'text-gray-900'
            }`}
            numberOfLines={1}
          >
            {expense.description || expense.categoryName || catName(expense)}
          </Text>
          <View className="flex-row items-center mt-1">
            <Text className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
              {catName(expense)}
            </Text>
            <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
            <Text className="text-[10px] text-gray-400">{expense.paymentMethod}</Text>
            {expense.reference ? (
              <>
                <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
                <Text className="text-[10px] text-gray-400" numberOfLines={1}>
                  #{expense.reference}
                </Text>
              </>
            ) : null}
          </View>
        </View>

        <View className="items-end">
          <Text
            className={`text-[15px] font-bold ${cancelled ? 'text-gray-400' : 'text-gray-900'}`}
          >
            −{formatPKR(expense.amount)}
          </Text>
          <Text className="text-[10px] text-gray-400 mt-0.5">
            {shortDate(expense.expenseDate || expense.createdAt)}
          </Text>
        </View>
      </View>
    </Pressable>
  )
}

// ================================================================
// CATEGORIES TAB
// ================================================================
function CategoriesTab({ registerRefetch }: { registerRefetch: (fn: () => void) => void }) {
  const {
    data: catsData,
    isLoading,
    isFetching,
    refetch,
  } = useGetExpenseCategoriesQuery({ limit: 100 })

  useEffect(() => {
    registerRefetch(refetch)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refetch])

  const categories: ExpenseCategory[] = catsData?.categories || catsData || []

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')

  const [updateCategory] = useUpdateExpenseCategoryMutation()
  const [deactivateCategory] = useDeactivateExpenseCategoryMutation()
  const [activateCategory] = useActivateExpenseCategoryMutation()
  const [deleteCategory] = useDeleteExpenseCategoryMutation()

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      'Delete Category',
      `Delete "${name}"? Existing expenses will keep the old reference.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCategory(id).unwrap()
              refetch()
            } catch (err: any) {
              Alert.alert('Error', err?.data?.message || 'Failed to delete')
            }
          },
        },
      ]
    )
  }

  const startEdit = (c: ExpenseCategory) => {
    setEditingId(c._id)
    setEditingName(c.name)
  }

  const submitEdit = async (id: string) => {
    if (!editingName.trim()) {
      setEditingId(null)
      return
    }
    try {
      await updateCategory({ id, name: editingName.trim() }).unwrap()
      setEditingId(null)
      refetch()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to update')
    }
  }

  const handleToggleStatus = async (c: ExpenseCategory) => {
    try {
      if (c.status === 'inactive') {
        await activateCategory(c._id).unwrap()
      } else {
        await deactivateCategory(c._id).unwrap()
      }
      refetch()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to update status')
    }
  }

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color="#F43F5E" />
      </View>
    )
  }

  return (
    <FlatList
      data={categories}
      keyExtractor={(item) => item._id}
      numColumns={2}
      columnWrapperStyle={{ gap: 12, paddingHorizontal: 20 }}
      contentContainerStyle={{ paddingTop: 20, paddingBottom: 100, gap: 12 }}
      refreshControl={
        <RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor="#F43F5E" />
      }
      renderItem={({ item }) => {
        const color = catColor(item.name)
        const inactive = item.status === 'inactive'
        const isEditing = editingId === item._id

        return (
          <View
            className={`flex-1 bg-white rounded-2xl border border-gray-100 p-3.5 ${
              inactive ? 'opacity-60' : ''
            }`}
          >
            <View className="flex-row items-center justify-between mb-3">
              <View
                className="w-10 h-10 rounded-xl items-center justify-center"
                style={{ backgroundColor: `${color}15` }}
              >
                <Ionicons name="pricetag-outline" size={18} color={color} />
              </View>
              <View
                className={`px-2 py-0.5 rounded-full ${inactive ? 'bg-gray-100' : 'bg-emerald-50'}`}
              >
                <Text
                  className={`text-[9px] font-bold uppercase tracking-wider ${
                    inactive ? 'text-gray-500' : 'text-emerald-700'
                  }`}
                >
                  {item.status}
                </Text>
              </View>
            </View>

            {isEditing ? (
              <TextInput
                autoFocus
                value={editingName}
                onChangeText={setEditingName}
                onBlur={() => submitEdit(item._id)}
                onSubmitEditing={() => submitEdit(item._id)}
                className="text-[14px] font-bold text-gray-900 border-b border-rose-400 pb-0.5"
              />
            ) : (
              <Text className="text-[14px] font-bold text-gray-900" numberOfLines={1}>
                {item.name}
              </Text>
            )}

            {item.description ? (
              <Text className="text-[10px] text-gray-500 mt-1" numberOfLines={2}>
                {item.description}
              </Text>
            ) : (
              <Text className="text-[10px] text-gray-300 mt-1 italic">No description</Text>
            )}

            <View className="flex-row items-center gap-1.5 mt-3">
              <TouchableOpacity
                onPress={() => startEdit(item)}
                className="flex-1 h-8 rounded-lg bg-gray-100 items-center justify-center"
              >
                <Ionicons name="pencil" size={13} color="#374151" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleToggleStatus(item)}
                className="flex-1 h-8 rounded-lg bg-amber-50 items-center justify-center"
              >
                <Ionicons name={inactive ? 'play' : 'pause'} size={13} color="#F59E0B" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleDelete(item._id, item.name)}
                className="flex-1 h-8 rounded-lg bg-rose-50 items-center justify-center"
              >
                <Ionicons name="trash" size={13} color="#F43F5E" />
              </TouchableOpacity>
            </View>
          </View>
        )
      }}
      ListEmptyComponent={
        <View className="items-center justify-center py-20 px-10">
          <View className="w-16 h-16 rounded-full bg-rose-50 items-center justify-center mb-3">
            <Ionicons name="pricetags-outline" size={28} color="#F43F5E" />
          </View>
          <Text className="text-[14px] font-bold text-gray-900">No categories yet</Text>
          <Text className="text-[12px] text-gray-500 mt-1 text-center">
            Create categories to organize your expenses
          </Text>
        </View>
      }
    />
  )
}

// ================================================================
// EXPENSE DETAIL SHEET
// ================================================================
function ExpenseDetailSheet({
  visible,
  expenseId,
  onClose,
}: {
  visible: boolean
  expenseId: string | null
  onClose: () => void
}) {
  const { data: listData } = useGetExpensesQuery({ limit: 200 })
  const [cancelExpense, { isLoading: cancelling }] = useCancelExpenseMutation()
  const [deleteExpense, { isLoading: deleting }] = useDeleteExpenseMutation()
  const [showReason, setShowReason] = useState(false)
  const [reason, setReason] = useState('')

  const expense: Expense | undefined = useMemo(
    () => (listData?.expenses || []).find((e: Expense) => e._id === expenseId),
    [listData, expenseId]
  )

  if (!visible || !expense) return null

  const color = catColor(catName(expense))
  const cancelled = expense.status === 'cancelled'

  const handleCancel = async () => {
    try {
      await cancelExpense({ id: expense._id, reason }).unwrap()
      setShowReason(false)
      setReason('')
      onClose()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to cancel')
    }
  }

  const handleDelete = () => {
    Alert.alert('Delete Expense', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteExpense(expense._id).unwrap()
            onClose()
          } catch (err: any) {
            Alert.alert('Error', err?.data?.message || 'Failed to delete')
          }
        },
      },
    ])
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-3xl" style={{ maxHeight: '88%' }}>
          <View className="items-center pt-3 pb-2">
            <View className="w-10 h-1 rounded-full bg-gray-300" />
          </View>

          <KeyboardAwareScrollView
            contentContainerStyle={{ paddingBottom: 40 }}
            keyboardShouldPersistTaps="handled"
            enableOnAndroid
          >
            <View className="items-center py-6">
              <View
                className="w-16 h-16 rounded-2xl items-center justify-center mb-3"
                style={{ backgroundColor: `${color}15` }}
              >
                <Ionicons name="receipt-outline" size={28} color={color} />
              </View>
              <Text className="text-[36px] font-bold text-gray-900">
                −{formatPKR(expense.amount)}
              </Text>
              <Text className="text-[12px] text-gray-500 mt-1">
                {fullDate(expense.expenseDate || expense.createdAt)}
              </Text>
              {cancelled && (
                <View className="mt-2 px-3 py-1 rounded-full bg-rose-50">
                  <Text className="text-[10px] font-bold text-rose-700 uppercase tracking-wider">
                    Cancelled
                  </Text>
                </View>
              )}
            </View>

            <View className="px-5 flex-row flex-wrap gap-3">
              <InfoTile label="Category" value={catName(expense)} icon="pricetag-outline" />
              <InfoTile label="Payment" value={expense.paymentMethod} icon="card-outline" />
              <InfoTile label="Number" value={expense.expenseNumber} icon="document-text-outline" />
              {expense.reference ? (
                <InfoTile label="Reference" value={expense.reference} icon="link-outline" />
              ) : null}
            </View>

            {expense.description ? (
              <View className="px-5 mt-5">
                <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                  Description
                </Text>
                <View className="bg-gray-50 rounded-2xl p-4">
                  <Text className="text-[13px] text-gray-700 leading-5">{expense.description}</Text>
                </View>
              </View>
            ) : null}

            {expense.notes ? (
              <View className="px-5 mt-4">
                <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                  Notes
                </Text>
                <View className="bg-gray-50 rounded-2xl p-4">
                  <Text className="text-[13px] text-gray-700 leading-5">{expense.notes}</Text>
                </View>
              </View>
            ) : null}

            <View className="px-5 mt-6 gap-2">
              {!cancelled && !showReason && (
                <TouchableOpacity
                  onPress={() => setShowReason(true)}
                  className="h-12 rounded-xl bg-amber-50 border border-amber-100 items-center justify-center flex-row gap-2"
                >
                  <Ionicons name="pause-circle-outline" size={18} color="#F59E0B" />
                  <Text className="text-amber-700 font-bold text-[13px]">Cancel Expense</Text>
                </TouchableOpacity>
              )}

              {showReason && (
                <View className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
                  <Text className="text-[12px] font-bold text-amber-700 mb-2">
                    Reason for cancellation
                  </Text>
                  <TextInput
                    className="bg-white rounded-lg px-3 py-2.5 text-[13px] text-gray-900 border border-amber-200"
                    placeholder="e.g. duplicate, wrong amount"
                    placeholderTextColor="#9CA3AF"
                    value={reason}
                    onChangeText={setReason}
                    multiline
                  />
                  <View className="flex-row gap-2 mt-3">
                    <TouchableOpacity
                      onPress={() => {
                        setShowReason(false)
                        setReason('')
                      }}
                      className="flex-1 h-10 rounded-lg bg-white border border-gray-200 items-center justify-center"
                    >
                      <Text className="text-[12px] font-semibold text-gray-700">Back</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleCancel}
                      disabled={cancelling}
                      className={`flex-1 h-10 rounded-lg items-center justify-center ${
                        cancelling ? 'bg-amber-300' : 'bg-amber-500'
                      }`}
                    >
                      {cancelling ? (
                        <ActivityIndicator color="#FFF" size="small" />
                      ) : (
                        <Text className="text-white text-[12px] font-bold">Confirm</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              <TouchableOpacity
                onPress={handleDelete}
                disabled={deleting}
                className="h-12 rounded-xl bg-rose-50 border border-rose-100 items-center justify-center flex-row gap-2"
              >
                {deleting ? (
                  <ActivityIndicator size="small" color="#F43F5E" />
                ) : (
                  <>
                    <Ionicons name="trash-outline" size={18} color="#F43F5E" />
                    <Text className="text-rose-600 font-bold text-[13px]">Delete Expense</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAwareScrollView>
        </View>
      </View>
    </Modal>
  )
}

function InfoTile({
  label,
  value,
  icon,
}: {
  label: string
  value: string
  icon: keyof typeof Ionicons.glyphMap
}) {
  return (
    <View className="bg-gray-50 rounded-2xl p-3.5" style={{ width: '48%' }}>
      <View className="flex-row items-center mb-1.5">
        <Ionicons name={icon} size={13} color="#9CA3AF" />
        <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-1.5">
          {label}
        </Text>
      </View>
      <Text className="text-[13px] font-bold text-gray-900 capitalize" numberOfLines={1}>
        {value}
      </Text>
    </View>
  )
}

// ================================================================
// CREATE EXPENSE MODAL — no effect, uses `key` from parent to reset
// ================================================================
function CreateExpenseModal({
  visible,
  defaultTab,
  onClose,
  onExpenseCreated,
  onCategoryCreated,
}: {
  visible: boolean
  defaultTab: Tab
  onClose: () => void
  onExpenseCreated: () => void
  onCategoryCreated: () => void
}) {
  // ✅ Initial state derived from prop — no effect needed.
  //    Parent passes a changing `key`, so when the modal reopens,
  //    React remounts this component with fresh initial state.
  const [step, setStep] = useState<'pick' | 'form' | 'newCategory'>(
    defaultTab === 'categories' ? 'newCategory' : 'pick'
  )
  const [categoryId, setCategoryId] = useState<string | null>(null)

  const handleClose = () => {
    setCategoryId(null)
    onClose()
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-3xl" style={{ maxHeight: '92%' }}>
          <View className="items-center pt-3 pb-1">
            <View className="w-10 h-1 rounded-full bg-gray-300" />
          </View>

          {step === 'pick' && (
            <CategoryPicker
              onPick={(id) => {
                setCategoryId(id)
                setStep('form')
              }}
              onClose={handleClose}
            />
          )}

          {step === 'form' && (
            <ExpenseForm
              initialCategoryId={categoryId}
              onClose={handleClose}
              onCreated={onExpenseCreated}
            />
          )}

          {step === 'newCategory' && (
            <NewCategoryForm
              onCreated={() => {
                onCategoryCreated()
                handleClose()
              }}
              onClose={handleClose}
            />
          )}
        </View>
      </View>
    </Modal>
  )
}

// ================================================================
// STEP 1: Category picker
// ================================================================
function CategoryPicker({
  onPick,
  onClose,
}: {
  onPick: (categoryId: string) => void
  onClose: () => void
}) {
  const { data: catsData, isLoading } = useGetExpenseCategoriesQuery({
    status: 'active',
  })

  const categories: ExpenseCategory[] = catsData?.categories || catsData || []

  return (
    <>
      <View className="flex-row items-center justify-between px-5 py-3 border-b border-gray-100">
        <TouchableOpacity
          onPress={onClose}
          className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
        >
          <Ionicons name="close" size={18} color="#111827" />
        </TouchableOpacity>
        <Text className="text-[16px] font-bold text-gray-900">Pick a Category</Text>
        <View className="w-9" />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        {isLoading ? (
          <View className="py-10 items-center">
            <ActivityIndicator color="#F43F5E" />
          </View>
        ) : categories.length === 0 ? (
          <View className="py-10 items-center">
            <View className="w-16 h-16 rounded-full bg-rose-50 items-center justify-center mb-3">
              <Ionicons name="pricetags-outline" size={28} color="#F43F5E" />
            </View>
            <Text className="text-[14px] font-bold text-gray-900">No categories yet</Text>
            <Text className="text-[12px] text-gray-500 mt-1 text-center px-6">
              Create a category first, then come back to record an expense
            </Text>
          </View>
        ) : (
          <View className="flex-row flex-wrap gap-3">
            {categories.map((c) => (
              <CategoryTile key={c._id} category={c} onPress={() => onPick(c._id)} />
            ))}
          </View>
        )}
      </ScrollView>
    </>
  )
}

function CategoryTile({ category, onPress }: { category: ExpenseCategory; onPress: () => void }) {
  const color = catColor(category.name)
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      style={{ width: '48%' }}
      className="bg-white border border-gray-100 rounded-2xl p-4 items-center"
    >
      <View
        className="w-12 h-12 rounded-2xl items-center justify-center mb-2"
        style={{ backgroundColor: `${color}15` }}
      >
        <Ionicons name="pricetag-outline" size={22} color={color} />
      </View>
      <Text className="text-[13px] font-bold text-gray-900 text-center" numberOfLines={1}>
        {category.name}
      </Text>
    </TouchableOpacity>
  )
}

// ================================================================
// STEP 2: Expense form
// ================================================================
function ExpenseForm({
  initialCategoryId,
  onClose,
  onCreated,
}: {
  initialCategoryId: string | null
  onClose: () => void
  onCreated: () => void
}) {
  const [createExpense, { isLoading }] = useCreateExpenseMutation()
  const { data: catsData } = useGetExpenseCategoriesQuery({ status: 'active' })
  const categories: ExpenseCategory[] = catsData?.categories || catsData || []

  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(initialCategoryId || '')
  const [method, setMethod] = useState<'cash' | 'card' | 'bank' | 'cheque' | 'other'>('cash')
  const [description, setDescription] = useState('')
  const [reference, setReference] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleSubmit = async () => {
    const next: Record<string, string> = {}
    if (!amount || Number(amount) <= 0) next.amount = 'Amount required'
    if (!category) next.category = 'Pick a category'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    try {
      await createExpense({
        category,
        amount: Number(amount),
        paymentMethod: method,
        description,
        reference,
      }).unwrap()

      onCreated()
      Alert.alert('Success', 'Expense recorded')
      onClose()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to create')
    }
  }

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={{ paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      enableOnAndroid
    >
      <View className="px-5 py-4">
        <View className="flex-row items-center justify-between mb-2">
          <TouchableOpacity
            onPress={onClose}
            className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
          >
            <Ionicons name="close" size={18} color="#111827" />
          </TouchableOpacity>
          <Text className="text-[16px] font-bold text-gray-900">New Expense</Text>
          <View className="w-9" />
        </View>

        <View className="items-center py-6">
          <Text className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
            Amount
          </Text>
          <View className="flex-row items-center">
            <Text className="text-[28px] font-bold text-gray-400 mr-1">Rs</Text>
            <TextInput
              className="text-[44px] font-bold text-gray-900 text-center min-w-[160px]"
              placeholder="0"
              placeholderTextColor="#D1D5DB"
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ''))}
              autoFocus
            />
          </View>
          {errors.amount ? (
            <Text className="text-[11px] text-rose-500 mt-1">{errors.amount}</Text>
          ) : null}
        </View>

        <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
          Category
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          className="mb-4"
        >
          {categories.map((c) => {
            const active = category === c._id
            const color = catColor(c.name)
            return (
              <TouchableOpacity
                key={c._id}
                onPress={() => {
                  setCategory(c._id)
                  setErrors((p) => {
                    const n = { ...p }
                    delete n.category
                    return n
                  })
                }}
                className={`px-4 h-9 rounded-full items-center justify-center flex-row gap-1.5 ${
                  active ? '' : 'bg-gray-100'
                }`}
                style={active ? { backgroundColor: color } : undefined}
              >
                <View
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: active ? '#FFF' : color }}
                />
                <Text
                  className={`text-[12px] font-bold ${active ? 'text-white' : 'text-gray-700'}`}
                >
                  {c.name}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
        {errors.category ? (
          <Text className="text-[11px] text-rose-500 -mt-2 mb-3">{errors.category}</Text>
        ) : null}

        <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
          Payment
        </Text>
        <View className="flex-row gap-1.5 mb-4">
          {(['cash', 'card', 'bank', 'cheque', 'other'] as const).map((m) => {
            const active = method === m
            return (
              <TouchableOpacity
                key={m}
                onPress={() => setMethod(m)}
                className={`flex-1 h-10 rounded-xl items-center justify-center ${
                  active ? 'bg-gray-900' : 'bg-gray-100'
                }`}
              >
                <Text
                  className={`text-[10px] font-bold capitalize ${
                    active ? 'text-white' : 'text-gray-600'
                  }`}
                >
                  {m}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
          Description
        </Text>
        <TextInput
          className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] text-gray-900 mb-3"
          placeholder="What was this for?"
          placeholderTextColor="#9CA3AF"
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
          Reference (optional)
        </Text>
        <TextInput
          className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] text-gray-900 mb-6"
          placeholder="e.g. bill #, receipt #"
          placeholderTextColor="#9CA3AF"
          value={reference}
          onChangeText={setReference}
        />

        <TouchableOpacity
          onPress={handleSubmit}
          disabled={isLoading}
          className={`h-14 rounded-2xl items-center justify-center flex-row gap-2 ${
            isLoading ? 'bg-rose-300' : 'bg-rose-500'
          }`}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <>
              <Text className="text-white text-[15px] font-bold">Record Expense</Text>
              <Ionicons name="checkmark" size={18} color="#FFF" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAwareScrollView>
  )
}

// ================================================================
// STEP 3: New category form
// ================================================================
function NewCategoryForm({
  onCreated,
  onClose,
}: {
  onCreated: (id: string) => void
  onClose: () => void
}) {
  const [createCategory, { isLoading }] = useCreateExpenseCategoryMutation()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('Name is required')
      return
    }
    try {
      const res: any = await createCategory({
        name: name.trim(),
        description: description.trim(),
      }).unwrap()
      const newId = res?.category?._id || res?._id
      Alert.alert('Success', 'Category created')
      onCreated(newId)
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to create')
    }
  }

  return (
    <KeyboardAwareScrollView
      contentContainerStyle={{ paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      enableOnAndroid
    >
      <View className="px-5 py-4">
        <View className="flex-row items-center justify-between mb-4">
          <TouchableOpacity
            onPress={onClose}
            className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
          >
            <Ionicons name="close" size={18} color="#111827" />
          </TouchableOpacity>
          <Text className="text-[16px] font-bold text-gray-900">New Category</Text>
          <View className="w-9" />
        </View>

        <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
          Category Name *
        </Text>
        <TextInput
          className={`bg-gray-50 border rounded-xl px-4 h-12 text-[14px] text-gray-900 mb-1 ${
            error ? 'border-rose-300' : 'border-gray-200'
          }`}
          placeholder="e.g. Travel, Rent, Utilities"
          placeholderTextColor="#9CA3AF"
          value={name}
          onChangeText={(t) => {
            setName(t)
            if (error) setError('')
          }}
          autoFocus
        />
        {error ? (
          <Text className="text-[11px] text-rose-500 mb-3">{error}</Text>
        ) : (
          <View className="mb-3" />
        )}

        <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
          Description (optional)
        </Text>
        <TextInput
          className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] text-gray-900 mb-6"
          placeholder="Short note about this category"
          placeholderTextColor="#9CA3AF"
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <TouchableOpacity
          onPress={handleSubmit}
          disabled={isLoading}
          className={`h-14 rounded-2xl items-center justify-center flex-row gap-2 ${
            isLoading ? 'bg-rose-300' : 'bg-rose-500'
          }`}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <>
              <Text className="text-white text-[15px] font-bold">Create Category</Text>
              <Ionicons name="checkmark" size={18} color="#FFF" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAwareScrollView>
  )
}
