import React, { useMemo, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

// Supplier CRUD + payments
import {
  useGetSuppliersQuery,
  useGetSupplierQuery,
  useSupplierPaymentsMutation,
  useUndoSupplierPaymentMutation,
  useGetSupplierPaymentHistoryQuery,
} from '../../../../store/api/SuppliersApi'

// Ledger endpoints
import {
  useGetSupplierLedgerQuery,
  useGetSupplierLedgerSummaryQuery,
  useGetSupplierOutstandingBalanceQuery,
  useGetSupplierPurchaseHistoryQuery,
  useGetSupplierReturnsQuery,
  type SupplierLedgerEntry,
} from '../../../../store/api/supplierLedgerApi'

// ================================================================
// THEME
// ================================================================
const T = {
  bg: '#FBFBFD',
  surface: '#FFFFFF',
  surfaceAlt: '#F5F5F7',

  text: '#18181B',
  textSoft: '#52525B',
  textMuted: '#A1A1AA',

  debit: '#EF4444',
  debitSoft: '#FEF2F2',

  credit: '#10B981',
  creditSoft: '#ECFDF5',

  primary: '#0EA5E9',
  primarySoft: '#F0F9FF',
  primaryBorder: '#BAE6FD',

  amber: '#F59E0B',
  amberSoft: '#FFFBEB',

  border: '#EEEEF2',
}

// ================================================================
// TRANSACTION META
// ================================================================
type SupplierTxType =
  | 'opening'
  | 'purchase'
  | 'payment'
  | 'return'
  | 'purchase_return'
  | 'adjustment'
  | 'discount'
  | 'refund'

const TX_META: Record<
  SupplierTxType,
  { label: string; icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }
> = {
  opening: { label: 'Opening', icon: 'flag-outline', color: '#6366F1', bg: '#EEF2FF' },
  purchase: { label: 'Purchase', icon: 'bag-add-outline', color: '#EF4444', bg: '#FEF2F2' },
  payment: { label: 'Payment', icon: 'cash-outline', color: '#10B981', bg: '#ECFDF5' },
  return: {
    label: 'Purchase Return',
    icon: 'return-up-back-outline',
    color: '#F97316',
    bg: '#FFF7ED',
  },
  purchase_return: {
    label: 'Purchase Return',
    icon: 'return-up-back-outline',
    color: '#F97316',
    bg: '#FFF7ED',
  },
  refund: { label: 'Refund', icon: 'arrow-undo-outline', color: '#F97316', bg: '#FFF7ED' },
  adjustment: {
    label: 'Adjustment',
    icon: 'swap-vertical-outline',
    color: '#F59E0B',
    bg: '#FFFBEB',
  },
  discount: { label: 'Discount', icon: 'pricetag-outline', color: '#A78BFA', bg: '#F5F3FF' },
}

// ================================================================
// HELPERS
// ================================================================
function formatPKR(n: number): string {
  return `Rs ${Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`
}

function formatShort(n: number): string {
  const v = Number(n || 0)
  const sign = v < 0 ? '-' : ''
  const abs = Math.abs(v)
  if (abs >= 1_000_000) return `${sign}Rs ${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${sign}Rs ${(abs / 1_000).toFixed(1)}K`
  return `${sign}Rs ${abs.toFixed(0)}`
}

function formatDate(d?: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatTime(d?: string | null) {
  if (!d) return ''
  return new Date(d).toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })
}

// Prefer Mongoose-managed createdAt — backend guarantees it exists.
function entryDisplayDate(entry: any): string | null {
  if (!entry) return null
  return entry.createdAt || entry.transactionDate || null
}

function isReversalAdjustment(entry: any): boolean {
  // Backend marks reversals as: type='adjustment' + referenceId != null
  return entry?.type === 'adjustment' && entry?.referenceId != null
}

function ledgerLabel(entry: any): string {
  if (isReversalAdjustment(entry)) return 'Undo Payment'
  if (entry?.type === 'adjustment') return 'Adjustment'
  return TX_META[entry?.type as SupplierTxType]?.label || 'Entry'
}

// ================================================================
// SUPPLIER LIST ROW
// ================================================================
function SupplierRow({ supplier, onPress }: { supplier: any; onPress: () => void }) {
  const balance = Number(supplier.currentBalance || 0)
  const youOwe = balance > 0
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      className="flex-row items-center py-3 px-4 border-b border-gray-100"
    >
      <View
        className="w-11 h-11 rounded-full items-center justify-center mr-3"
        style={{ backgroundColor: T.primarySoft }}
      >
        <Text className="text-[15px] font-bold" style={{ color: T.primary }}>
          {(supplier.name || '?').charAt(0).toUpperCase()}
        </Text>
      </View>
      <View className="flex-1 mr-2">
        <Text className="text-[14px] font-bold" style={{ color: T.text }} numberOfLines={1}>
          {supplier.name || 'Unnamed'}
        </Text>
        <Text className="text-[11px] mt-0.5" style={{ color: T.textMuted }} numberOfLines={1}>
          {supplier.company || supplier.phone || supplier.email || '—'}
        </Text>
      </View>
      <View className="items-end">
        <Text className="text-[14px] font-bold" style={{ color: youOwe ? T.debit : T.credit }}>
          {formatShort(balance)}
        </Text>
        <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }}>
          {youOwe ? 'You owe' : balance < 0 ? 'They owe you' : 'Settled'}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={T.textMuted} style={{ marginLeft: 8 }} />
    </TouchableOpacity>
  )
}

// ================================================================
// LEDGER ROW
// ================================================================
function LedgerRow({ entry, onPress }: { entry: SupplierLedgerEntry; onPress: () => void }) {
  const meta = TX_META[entry.type as SupplierTxType] || TX_META.adjustment
  const isDebit = entry.direction === 'debit'
  const reversal = isReversalAdjustment(entry)

  const icon = reversal ? 'arrow-undo-outline' : meta.icon
  const iconColor = reversal ? '#F97316' : meta.color
  const iconBg = reversal ? '#FFF7ED' : meta.bg
  const label = ledgerLabel(entry)

  const displayDate = entryDisplayDate(entry)

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      className="flex-row items-center py-3 px-4 border-b border-gray-100"
    >
      <View
        className="w-9 h-9 rounded-xl items-center justify-center mr-3"
        style={{ backgroundColor: iconBg }}
      >
        <Ionicons name={icon} size={16} color={iconColor} />
      </View>
      <View className="flex-1 mr-2">
        <Text className="text-[13px] font-semibold" style={{ color: T.text }} numberOfLines={1}>
          {label}
        </Text>
        <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }} numberOfLines={1}>
          {formatDate(displayDate)} · {formatTime(displayDate)}
          {entry.reference ? ` · ${entry.reference}` : ''}
        </Text>
      </View>
      <View className="items-end ml-2">
        <Text className="text-[13px] font-bold" style={{ color: isDebit ? T.debit : T.credit }}>
          {isDebit ? '+' : '−'}
          {formatPKR(entry.amount)}
        </Text>
        <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }}>
          Bal {formatShort(entry.balanceAfter)}
        </Text>
      </View>
    </TouchableOpacity>
  )
}

function FilterPill({
  label,
  active,
  onPress,
}: {
  label: string
  active: boolean
  onPress: () => void
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.7}
      className="px-3.5 h-8 rounded-full items-center justify-center mr-2"
      style={{ backgroundColor: active ? T.primary : T.surfaceAlt }}
    >
      <Text className="text-[12px] font-bold" style={{ color: active ? '#FFF' : T.textSoft }}>
        {label}
      </Text>
    </TouchableOpacity>
  )
}

// ================================================================
// PAYMENT MODAL
// ================================================================
function PaymentModal({
  visible,
  supplierId,
  supplierName,
  currentBalance,
  onClose,
}: {
  visible: boolean
  supplierId: string
  supplierName: string
  currentBalance: number
  onClose: () => void
}) {
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<'cash' | 'bank' | 'cheque' | 'online' | 'other'>('cash')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [pay, { isLoading }] = useSupplierPaymentsMutation()

  const handleClose = () => {
    setAmount('')
    setMethod('cash')
    setReference('')
    setNotes('')
    onClose()
  }

  const handleSubmit = async () => {
    const amt = Number(amount)
    if (!amt || amt <= 0) {
      Alert.alert('Error', 'Amount must be greater than 0')
      return
    }
    try {
      await pay({
        supplierId,
        amount: amt,
        paymentMethod: method,
        method,
        reference,
        notes,
        description: notes,
      }).unwrap()
      Alert.alert('Success', 'Payment recorded')
      handleClose()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to record payment')
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-3xl" style={{ maxHeight: '90%' }}>
          <View className="items-center pt-3 pb-1">
            <View className="w-10 h-1 rounded-full bg-gray-300" />
          </View>
          <View className="flex-row items-center justify-between px-5 py-3 border-b border-gray-100">
            <TouchableOpacity
              onPress={handleClose}
              className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
            >
              <Ionicons name="close" size={18} color="#111827" />
            </TouchableOpacity>
            <Text className="text-[16px] font-bold" style={{ color: T.text }}>
              Pay Supplier
            </Text>
            <View className="w-9" />
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
            <View
              className="rounded-2xl p-4 mb-4"
              style={{
                backgroundColor: T.primarySoft,
                borderWidth: 1,
                borderColor: T.primaryBorder,
              }}
            >
              <Text className="text-[11px] font-bold uppercase" style={{ color: T.primary }}>
                {supplierName}
              </Text>
              <Text className="text-[11px] mt-1" style={{ color: T.textSoft }}>
                You owe
              </Text>
              <Text className="text-[22px] font-bold mt-0.5" style={{ color: T.text }}>
                {formatPKR(currentBalance)}
              </Text>
            </View>

            <Text
              className="text-[10px] font-bold uppercase mb-2 ml-1"
              style={{ color: T.textMuted }}
            >
              Amount (PKR)
            </Text>
            <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-2xl px-4 h-16 mb-4">
              <Text className="text-[15px] text-gray-400 mr-2">Rs</Text>
              <TextInput
                className="flex-1 text-[24px] font-bold py-0"
                style={{ color: T.text }}
                placeholder="0"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ''))}
              />
            </View>

            <Text
              className="text-[10px] font-bold uppercase mb-2 ml-1"
              style={{ color: T.textMuted }}
            >
              Method
            </Text>
            <View className="flex-row flex-wrap gap-2 mb-4">
              {(['cash', 'bank', 'cheque', 'online', 'other'] as const).map((m) => (
                <TouchableOpacity
                  key={m}
                  onPress={() => setMethod(m)}
                  activeOpacity={0.7}
                  className="px-3.5 h-9 rounded-full items-center justify-center"
                  style={{ backgroundColor: method === m ? T.primary : T.surfaceAlt }}
                >
                  <Text
                    className="text-[12px] font-bold capitalize"
                    style={{ color: method === m ? '#FFF' : T.textSoft }}
                  >
                    {m}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text
              className="text-[10px] font-bold uppercase mb-2 ml-1"
              style={{ color: T.textMuted }}
            >
              Reference
            </Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-[14px] mb-3"
              style={{ color: T.text }}
              placeholder="e.g. cheque #, txn id"
              placeholderTextColor="#9CA3AF"
              value={reference}
              onChangeText={setReference}
            />

            <Text
              className="text-[10px] font-bold uppercase mb-2 ml-1"
              style={{ color: T.textMuted }}
            >
              Notes
            </Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-[14px] mb-6"
              style={{ color: T.text }}
              placeholder="Optional"
              placeholderTextColor="#9CA3AF"
              value={notes}
              onChangeText={setNotes}
              multiline
            />

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isLoading}
              className="h-14 rounded-2xl items-center justify-center"
              style={{ backgroundColor: isLoading ? '#7DD3FC' : T.primary }}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text className="text-white text-[15px] font-bold">Pay Supplier</Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

// ================================================================
// ENTRY DETAIL SHEET
// ================================================================
function EntryDetailSheet({
  entry,
  onClose,
}: {
  entry: SupplierLedgerEntry | null
  onClose: () => void
}) {
  if (!entry) return null
  const meta = TX_META[entry.type as SupplierTxType] || TX_META.adjustment
  const isDebit = entry.direction === 'debit'
  const reversal = isReversalAdjustment(entry)

  const icon = reversal ? 'arrow-undo-outline' : meta.icon
  const iconColor = reversal ? '#F97316' : meta.color
  const iconBg = reversal ? '#FFF7ED' : meta.bg
  const label = ledgerLabel(entry)

  const displayDate = entryDisplayDate(entry)

  return (
    <Modal visible={!!entry} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-3xl" style={{ maxHeight: '80%' }}>
          <View className="items-center pt-3 pb-1">
            <View className="w-10 h-1 rounded-full bg-gray-300" />
          </View>
          <View className="flex-row items-center justify-between px-5 py-3 border-b border-gray-100">
            <TouchableOpacity
              onPress={onClose}
              className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
            >
              <Ionicons name="close" size={18} color="#111827" />
            </TouchableOpacity>
            <Text className="text-[16px] font-bold" style={{ color: T.text }}>
              Entry Detail
            </Text>
            <View className="w-9" />
          </View>
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
            <View className="items-center mb-6">
              <View
                className="w-16 h-16 rounded-2xl items-center justify-center mb-3"
                style={{ backgroundColor: iconBg }}
              >
                <Ionicons name={icon} size={28} color={iconColor} />
              </View>
              <Text className="text-[14px] font-bold" style={{ color: T.text }}>
                {label}
              </Text>
              <Text
                className="text-[30px] font-bold mt-2"
                style={{ color: isDebit ? T.debit : T.credit }}
              >
                {isDebit ? '+' : '−'}
                {formatPKR(entry.amount)}
              </Text>
              <Text className="text-[12px] mt-1" style={{ color: T.textSoft }}>
                {formatDate(displayDate)} · {formatTime(displayDate)}
              </Text>
            </View>

            <View className="bg-white rounded-2xl border border-gray-100 p-4">
              <Text className="text-[13px] font-bold mb-3" style={{ color: T.text }}>
                Details
              </Text>
              <View className="flex-row justify-between py-2 border-b border-gray-100">
                <Text className="text-[12px]" style={{ color: T.textSoft }}>
                  Direction
                </Text>
                <Text className="text-[12px] font-semibold" style={{ color: T.text }}>
                  {isDebit ? 'Debit (you owe)' : 'Credit (paid)'}
                </Text>
              </View>
              <View className="flex-row justify-between py-2 border-b border-gray-100">
                <Text className="text-[12px]" style={{ color: T.textSoft }}>
                  Balance After
                </Text>
                <Text className="text-[12px] font-semibold" style={{ color: T.text }}>
                  {formatPKR(entry.balanceAfter)}
                </Text>
              </View>
              {entry.reference ? (
                <View className="flex-row justify-between py-2 border-b border-gray-100">
                  <Text className="text-[12px]" style={{ color: T.textSoft }}>
                    Reference
                  </Text>
                  <Text className="text-[12px] font-semibold" style={{ color: T.text }}>
                    {entry.reference}
                  </Text>
                </View>
              ) : null}
              {entry.description ? (
                <View className="pt-3">
                  <Text
                    className="text-[10px] font-bold uppercase mb-2"
                    style={{ color: T.textMuted }}
                  >
                    Description
                  </Text>
                  <View className="bg-gray-50 rounded-xl p-3">
                    <Text className="text-[13px] leading-5" style={{ color: T.text }}>
                      {entry.description}
                    </Text>
                  </View>
                </View>
              ) : null}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

// ================================================================
// SUPPLIER DETAIL VIEW
// ================================================================
type DetailTab = 'ledger' | 'purchases' | 'payments' | 'returns'

function SupplierLedgerDetail({ supplierId, onBack }: { supplierId: string; onBack: () => void }) {
  const [tab, setTab] = useState<DetailTab>('ledger')
  const [typeFilter, setTypeFilter] = useState<SupplierTxType | 'all'>('all')
  const [rangeDays, setRangeDays] = useState<30 | 90 | 365 | 0>(30)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [selectedEntry, setSelectedEntry] = useState<SupplierLedgerEntry | null>(null)

  const dateRange = useMemo(() => {
    if (rangeDays === 0) return {}
    const to = new Date()
    const from = new Date()
    from.setDate(from.getDate() - rangeDays)
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return { from: fmt(from), to: fmt(to) }
  }, [rangeDays])

  const { data: supplierData } = useGetSupplierQuery(supplierId)
  const supplier = supplierData?.supplier

  const {
    data: ledgerData,
    isLoading: ledgerLoading,
    isFetching: ledgerFetching,
    refetch: refetchLedger,
  } = useGetSupplierLedgerQuery({
    supplierId,
    ...dateRange,
    type: typeFilter === 'all' ? undefined : typeFilter,
    page: 1,
    limit: 100,
  })

  const { data: summaryData, refetch: refetchSummary } = useGetSupplierLedgerSummaryQuery({
    supplierId,
    ...dateRange,
  })

  const { data: outstandingData, refetch: refetchOutstanding } =
    useGetSupplierOutstandingBalanceQuery({ supplierId })

  const { data: purchasesData, isLoading: purchasesLoading } = useGetSupplierPurchaseHistoryQuery(
    { supplierId, page: 1, limit: 100 },
    { skip: tab !== 'purchases' || !supplierId }
  )

  const {
    data: paymentsData,
    isLoading: paymentsLoading,
    refetch: refetchPayments,
  } = useGetSupplierPaymentHistoryQuery(
    { supplierId, page: 1, limit: 100 },
    { skip: tab !== 'payments' || !supplierId }
  )

  const { data: returnsData, isLoading: returnsLoading } = useGetSupplierReturnsQuery(
    { supplierId, page: 1, limit: 100 },
    { skip: tab !== 'returns' || !supplierId }
  )

  const [undoPayment] = useUndoSupplierPaymentMutation()

  // ✅ Summary API returns flat shape: { currentBalance, totalPurchases, ... }
  //    Do NOT read `summaryData?.summary` — that key doesn't exist.
  const summary = summaryData || undefined

  const entries = ledgerData?.entries || []
  const purchases = purchasesData?.purchases || purchasesData?.entries || []
  const payments = paymentsData?.payments || []
  const returns = returnsData?.returns || returnsData?.entries || []

  const handleRefresh = () => {
    refetchLedger()
    refetchSummary()
    refetchOutstanding()
    if (tab === 'payments') refetchPayments()
  }

  const handleUndoPayment = (paymentId: string) => {
    Alert.alert('Undo Payment', 'This will reverse the payment and restore the balance.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Undo',
        style: 'destructive',
        onPress: async () => {
          try {
            await undoPayment({ paymentId, supplierId }).unwrap()
            Alert.alert('Done', 'Payment reversed')
            handleRefresh()
          } catch (err: any) {
            Alert.alert('Error', err?.data?.message || 'Failed to undo payment')
          }
        },
      },
    ])
  }

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'left', 'right']}
      style={{ backgroundColor: T.bg }}
    >
      {/* HEADER */}
      <View
        style={{
          backgroundColor: T.surface,
          borderBottomWidth: 1,
          borderBottomColor: T.border,
        }}
      >
        <View className="flex-row items-center px-5 pt-4 pb-3">
          <TouchableOpacity
            onPress={onBack}
            className="w-10 h-10 rounded-full items-center justify-center"
            style={{ backgroundColor: T.surfaceAlt }}
          >
            <Ionicons name="arrow-back" size={22} color={T.text} />
          </TouchableOpacity>
          <View className="flex-1 ml-3">
            <Text className="text-[18px] font-bold" style={{ color: T.text }} numberOfLines={1}>
              {supplier?.name || 'Supplier'}
            </Text>
            <Text className="text-[11px] mt-0.5" style={{ color: T.textSoft }} numberOfLines={1}>
              {supplier?.company || supplier?.phone || 'Ledger'}
            </Text>
          </View>
        </View>

        {/* Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12, gap: 8 }}
        >
          {(
            [
              { key: 'ledger', label: 'Ledger' },
              { key: 'purchases', label: 'Purchases' },
              { key: 'payments', label: 'Payments' },
              { key: 'returns', label: 'Returns' },
            ] as { key: DetailTab; label: string }[]
          ).map((t) => (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTab(t.key)}
              activeOpacity={0.8}
              className="px-4 h-10 rounded-xl items-center justify-center"
              style={{ backgroundColor: tab === t.key ? T.primary : T.surfaceAlt }}
            >
              <Text
                className="text-[13px] font-bold"
                style={{ color: tab === t.key ? '#FFF' : T.textSoft }}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={ledgerFetching}
            onRefresh={handleRefresh}
            tintColor={T.primary}
          />
        }
      >
        {/* BALANCE HERO */}
        <View className="px-5 pt-4">
          <View className="rounded-3xl p-5" style={{ backgroundColor: T.primary }}>
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-[11px] font-bold uppercase" style={{ color: '#E0F2FE' }}>
                You Owe
              </Text>
              {outstandingData?.isOverCreditLimit ? (
                <View
                  className="px-2 py-1 rounded-full"
                  style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
                >
                  <Text className="text-[10px] font-bold" style={{ color: '#FFF' }}>
                    Over limit
                  </Text>
                </View>
              ) : null}
            </View>
            <Text className="text-[34px] font-bold" style={{ color: '#FFF' }}>
              {formatPKR(summary?.currentBalance ?? supplier?.currentBalance ?? 0)}
            </Text>
            <View
              className="flex-row mt-4 pt-4"
              style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)' }}
            >
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase" style={{ color: '#E0F2FE' }}>
                  Purchases
                </Text>
                <Text className="text-[14px] font-bold mt-1" style={{ color: '#FFF' }}>
                  {formatShort(summary?.totalPurchases ?? 0)}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase" style={{ color: '#E0F2FE' }}>
                  Payments
                </Text>
                <Text className="text-[14px] font-bold mt-1" style={{ color: '#FFF' }}>
                  {formatShort(summary?.totalPayments ?? 0)}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase" style={{ color: '#E0F2FE' }}>
                  Closing
                </Text>
                <Text className="text-[14px] font-bold mt-1" style={{ color: '#FFF' }}>
                  {formatShort(
                    summary?.closingBalance ??
                      summary?.currentBalance ??
                      supplier?.currentBalance ??
                      0
                  )}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* PAY SUPPLIER */}
        <View className="px-5 mt-4">
          <TouchableOpacity
            onPress={() => setPaymentOpen(true)}
            activeOpacity={0.85}
            className="h-14 rounded-2xl items-center justify-center flex-row gap-2"
            style={{ backgroundColor: T.credit }}
          >
            <Ionicons name="cash-outline" size={18} color="#FFF" />
            <Text className="text-[14px] font-bold text-white">Pay Supplier</Text>
          </TouchableOpacity>
        </View>

        {/* TAB CONTENT */}
        {tab === 'ledger' && (
          <>
            <View className="px-5 mt-5">
              <Text className="text-[10px] font-bold uppercase mb-2" style={{ color: T.textMuted }}>
                Period
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingRight: 20 }}
              >
                <FilterPill
                  label="30 days"
                  active={rangeDays === 30}
                  onPress={() => setRangeDays(30)}
                />
                <FilterPill
                  label="90 days"
                  active={rangeDays === 90}
                  onPress={() => setRangeDays(90)}
                />
                <FilterPill
                  label="1 year"
                  active={rangeDays === 365}
                  onPress={() => setRangeDays(365)}
                />
                <FilterPill label="All" active={rangeDays === 0} onPress={() => setRangeDays(0)} />
              </ScrollView>
            </View>

            <View className="px-5 mt-4">
              <Text className="text-[10px] font-bold uppercase mb-2" style={{ color: T.textMuted }}>
                Type
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingRight: 20 }}
              >
                <FilterPill
                  label="All"
                  active={typeFilter === 'all'}
                  onPress={() => setTypeFilter('all')}
                />
                <FilterPill
                  label="Purchases"
                  active={typeFilter === 'purchase'}
                  onPress={() => setTypeFilter('purchase')}
                />
                <FilterPill
                  label="Payments"
                  active={typeFilter === 'payment'}
                  onPress={() => setTypeFilter('payment')}
                />
                <FilterPill
                  label="Returns"
                  active={typeFilter === 'return'}
                  onPress={() => setTypeFilter('return')}
                />
                <FilterPill
                  label="Adjustments"
                  active={typeFilter === 'adjustment'}
                  onPress={() => setTypeFilter('adjustment')}
                />
              </ScrollView>
            </View>

            <View className="px-5 mt-5">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-[13px] font-bold uppercase" style={{ color: T.text }}>
                  Ledger Entries
                </Text>
                <Text className="text-[11px]" style={{ color: T.textMuted }}>
                  {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
                </Text>
              </View>

              {ledgerLoading ? (
                <View className="bg-white rounded-2xl border border-gray-100 py-16 items-center">
                  <ActivityIndicator color={T.primary} />
                </View>
              ) : entries.length === 0 ? (
                <View className="bg-white rounded-2xl border border-gray-100 py-12 items-center">
                  <Ionicons name="document-text-outline" size={28} color={T.textMuted} />
                  <Text className="text-[12px] mt-2" style={{ color: T.textMuted }}>
                    No entries in this period
                  </Text>
                </View>
              ) : (
                <View className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                  {entries.map((e) => (
                    <LedgerRow key={e._id} entry={e} onPress={() => setSelectedEntry(e)} />
                  ))}
                </View>
              )}
            </View>
          </>
        )}

        {tab === 'purchases' && (
          <View className="px-5 mt-5">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-[13px] font-bold uppercase" style={{ color: T.text }}>
                Purchase History
              </Text>
              <Text className="text-[11px]" style={{ color: T.textMuted }}>
                {purchases.length} {purchases.length === 1 ? 'purchase' : 'purchases'}
              </Text>
            </View>

            {purchasesLoading ? (
              <View className="bg-white rounded-2xl border border-gray-100 py-16 items-center">
                <ActivityIndicator color={T.primary} />
              </View>
            ) : purchases.length === 0 ? (
              <View className="bg-white rounded-2xl border border-gray-100 py-12 items-center">
                <Ionicons name="bag-add-outline" size={28} color={T.textMuted} />
                <Text className="text-[12px] mt-2" style={{ color: T.textMuted }}>
                  No purchases recorded
                </Text>
              </View>
            ) : (
              <View className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                {purchases.map((p: any) => {
                  const amount = Number(p.amount ?? 0)
                  const ref = p.reference || p.invoiceNumber
                  const dateStr = entryDisplayDate(p)
                  return (
                    <View
                      key={p._id}
                      className="flex-row items-center py-3 px-4 border-b border-gray-100"
                    >
                      <View
                        className="w-9 h-9 rounded-xl items-center justify-center mr-3"
                        style={{ backgroundColor: T.debitSoft }}
                      >
                        <Ionicons name="bag-add-outline" size={16} color={T.debit} />
                      </View>
                      <View className="flex-1 mr-2">
                        <Text className="text-[13px] font-semibold" style={{ color: T.text }}>
                          {formatPKR(amount)}
                        </Text>
                        <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }}>
                          {formatDate(dateStr)} · {formatTime(dateStr)}
                          {ref ? ` · ${ref}` : ''}
                        </Text>
                      </View>
                    </View>
                  )
                })}
              </View>
            )}
          </View>
        )}

        {tab === 'payments' && (
          <View className="px-5 mt-5">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-[13px] font-bold uppercase" style={{ color: T.text }}>
                Payment History
              </Text>
              <Text className="text-[11px]" style={{ color: T.textMuted }}>
                {payments.length} {payments.length === 1 ? 'entry' : 'entries'}
              </Text>
            </View>

            {paymentsLoading ? (
              <View className="bg-white rounded-2xl border border-gray-100 py-16 items-center">
                <ActivityIndicator color={T.primary} />
              </View>
            ) : payments.length === 0 ? (
              <View className="bg-white rounded-2xl border border-gray-100 py-12 items-center">
                <Ionicons name="cash-outline" size={28} color={T.textMuted} />
                <Text className="text-[12px] mt-2" style={{ color: T.textMuted }}>
                  No payments recorded
                </Text>
              </View>
            ) : (
              <View className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                {payments.map((p: any) => {
                  // Backend marks reversals as type='adjustment' with referenceId set.
                  const reversal = isReversalAdjustment(p)
                  const amount = Number(p.amount ?? 0)
                  const method = p.paymentMethod || p.method
                  const dateStr = entryDisplayDate(p)

                  return (
                    <View
                      key={p._id}
                      className="flex-row items-center py-3 px-4 border-b border-gray-100"
                    >
                      <View
                        className="w-9 h-9 rounded-xl items-center justify-center mr-3"
                        style={{
                          backgroundColor: reversal ? T.creditSoft : T.debitSoft,
                        }}
                      >
                        <Ionicons
                          name={reversal ? 'arrow-undo-outline' : 'cash-outline'}
                          size={16}
                          color={reversal ? T.credit : T.debit}
                        />
                      </View>
                      <View className="flex-1 mr-2">
                        <Text
                          className="text-[13px] font-semibold"
                          style={{ color: reversal ? T.credit : T.text }}
                        >
                          {reversal ? '+' : '−'}
                          {formatPKR(amount)}
                        </Text>
                        <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }}>
                          {reversal ? 'Reversal · ' : ''}
                          {formatDate(dateStr)} · {formatTime(dateStr)}
                          {method ? ` · ${method}` : ''}
                          {p.reference ? ` · ${p.reference}` : ''}
                        </Text>
                      </View>
                      {!reversal && (
                        <TouchableOpacity
                          onPress={() => handleUndoPayment(p._id)}
                          className="px-3 h-8 rounded-lg items-center justify-center"
                          style={{ backgroundColor: T.debitSoft }}
                        >
                          <Text className="text-[11px] font-bold" style={{ color: T.debit }}>
                            Undo
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )
                })}
              </View>
            )}
          </View>
        )}

        {tab === 'returns' && (
          <View className="px-5 mt-5">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-[13px] font-bold uppercase" style={{ color: T.text }}>
                Returns
              </Text>
              <Text className="text-[11px]" style={{ color: T.textMuted }}>
                {returns.length} {returns.length === 1 ? 'return' : 'returns'}
              </Text>
            </View>

            {returnsLoading ? (
              <View className="bg-white rounded-2xl border border-gray-100 py-16 items-center">
                <ActivityIndicator color={T.primary} />
              </View>
            ) : returns.length === 0 ? (
              <View className="bg-white rounded-2xl border border-gray-100 py-12 items-center">
                <Ionicons name="return-up-back-outline" size={28} color={T.textMuted} />
                <Text className="text-[12px] mt-2" style={{ color: T.textMuted }}>
                  No returns recorded
                </Text>
              </View>
            ) : (
              <View className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                {returns.map((r: any) => {
                  const amount = Number(r.amount ?? 0)
                  const ref = r.reference || r.returnNumber
                  const dateStr = entryDisplayDate(r)
                  return (
                    <View
                      key={r._id}
                      className="flex-row items-center py-3 px-4 border-b border-gray-100"
                    >
                      <View
                        className="w-9 h-9 rounded-xl items-center justify-center mr-3"
                        style={{ backgroundColor: T.creditSoft }}
                      >
                        <Ionicons name="return-up-back-outline" size={16} color={T.credit} />
                      </View>
                      <View className="flex-1 mr-2">
                        <Text className="text-[13px] font-semibold" style={{ color: T.text }}>
                          {formatPKR(amount)}
                        </Text>
                        <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }}>
                          {formatDate(dateStr)} · {formatTime(dateStr)}
                          {ref ? ` · ${ref}` : ''}
                        </Text>
                      </View>
                    </View>
                  )
                })}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <PaymentModal
        visible={paymentOpen}
        supplierId={supplierId}
        supplierName={supplier?.name || 'Supplier'}
        currentBalance={summary?.currentBalance ?? supplier?.currentBalance ?? 0}
        onClose={() => setPaymentOpen(false)}
      />
      <EntryDetailSheet entry={selectedEntry} onClose={() => setSelectedEntry(null)} />
    </SafeAreaView>
  )
}

// ================================================================
// MAIN SCREEN — Suppliers list, then detail
// ================================================================
export default function SupplierLedgerScreen() {
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const { data, isLoading, isFetching, refetch } = useGetSuppliersQuery({ limit: 200 })

  const suppliers: any[] = data?.suppliers || []

  const filtered = useMemo(() => {
    if (!search.trim()) return suppliers
    const q = search.toLowerCase()
    return suppliers.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.company?.toLowerCase().includes(q) ||
        s.phone?.toLowerCase().includes(q) ||
        s.email?.toLowerCase().includes(q)
    )
  }, [suppliers, search])

  const totalOwed = useMemo(
    () => suppliers.reduce((sum, s) => sum + Math.max(0, Number(s.currentBalance || 0)), 0),
    [suppliers]
  )

  if (selectedSupplierId) {
    return (
      <SupplierLedgerDetail
        supplierId={selectedSupplierId}
        onBack={() => setSelectedSupplierId(null)}
      />
    )
  }

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'left', 'right']}
      style={{ backgroundColor: T.bg }}
    >
      <View
        style={{
          backgroundColor: T.surface,
          borderBottomWidth: 1,
          borderBottomColor: T.border,
        }}
      >
        <View className="flex-row items-center justify-between px-5 pt-4 pb-3">
          <View>
            <Text className="text-[24px] font-bold" style={{ color: T.text }}>
              Supplier Ledger
            </Text>
            <Text className="text-[11px] mt-0.5" style={{ color: T.textSoft }}>
              {suppliers.length} total · {formatShort(totalOwed)} payable
            </Text>
          </View>
          <View
            className="w-11 h-11 rounded-2xl items-center justify-center"
            style={{
              backgroundColor: T.primarySoft,
              borderWidth: 1,
              borderColor: T.primaryBorder,
            }}
          >
            <Ionicons name="business-outline" size={22} color={T.primary} />
          </View>
        </View>

        <View className="px-5 pb-3">
          <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 h-11 gap-2">
            <Ionicons name="search-outline" size={16} color="#9CA3AF" />
            <TextInput
              className="flex-1 text-[13px] py-0"
              style={{ color: T.text }}
              placeholder="Search name, company, phone"
              placeholderTextColor="#9CA3AF"
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={T.primary} />
          <Text className="text-[12px] mt-3" style={{ color: T.textMuted }}>
            Loading suppliers…
          </Text>
        </View>
      ) : filtered.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View
            className="w-16 h-16 rounded-full items-center justify-center mb-3"
            style={{ backgroundColor: T.surfaceAlt }}
          >
            <Ionicons
              name={search ? 'search-outline' : 'business-outline'}
              size={28}
              color={T.textMuted}
            />
          </View>
          <Text className="text-[14px] font-bold" style={{ color: T.text }}>
            {search ? 'No matches' : 'No suppliers yet'}
          </Text>
          <Text className="text-[12px] mt-1 text-center" style={{ color: T.textSoft }}>
            {search ? 'Try a different search term' : 'Add a supplier to get started'}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: 40 }}
          refreshControl={
            <RefreshControl refreshing={isFetching} onRefresh={refetch} tintColor={T.primary} />
          }
        >
          <View className="mt-4 px-5">
            <Text className="text-[10px] font-bold uppercase mb-2" style={{ color: T.textMuted }}>
              {filtered.length} {filtered.length === 1 ? 'supplier' : 'suppliers'}
            </Text>
          </View>
          <View className="bg-white">
            {filtered.map((s) => (
              <SupplierRow key={s._id} supplier={s} onPress={() => setSelectedSupplierId(s._id)} />
            ))}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  )
}
