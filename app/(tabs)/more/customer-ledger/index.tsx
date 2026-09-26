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

// Customer + payment endpoints
import {
  useGetCustomersQuery,
  useGetCustomerQuery,
  useCustomerPaymentsMutation,
  useUndoCustomerPaymentMutation,
  useGetCustomerPaymentHistoryQuery,
} from '../../../../store/api/customerApi'

// Ledger endpoints
import {
  useGetCustomerLedgerQuery,
  useGetCustomerLedgerSummaryQuery,
  useGetCustomerOutstandingQuery,
  type LedgerEntry,
  type LedgerEntryType,
} from '../../../../store/api/customerLedgerApi'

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

  primary: '#7C3AED',
  primarySoft: '#F5F3FF',
  primaryBorder: '#DDD6FE',

  amber: '#F59E0B',
  amberSoft: '#FFFBEB',

  border: '#EEEEF2',
}

const TX_META: Record<
  LedgerEntryType,
  { label: string; icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }
> = {
  opening: { label: 'Opening', icon: 'flag-outline', color: '#6366F1', bg: '#EEF2FF' },
  sale: { label: 'Sale', icon: 'cart-outline', color: '#EF4444', bg: '#FEF2F2' },
  payment: { label: 'Payment', icon: 'cash-outline', color: '#10B981', bg: '#ECFDF5' },
  sale_return: {
    label: 'Sale Return',
    icon: 'return-down-back-outline',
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

// Detect a reversal adjustment (i.e. "undo payment" entries).
// These are adjustments where referenceId points back to a payment.
function isReversalAdjustment(entry: any): boolean {
  return entry?.type === 'adjustment' && entry?.referenceId != null
}

// Best-effort label for adjustment entries.
function ledgerLabel(entry: any): string {
  if (isReversalAdjustment(entry)) return 'Undo Payment'
  if (entry?.type === 'adjustment') return 'Adjustment'
  return TX_META[entry?.type as LedgerEntryType]?.label || 'Entry'
}

// ================================================================
// CUSTOMER LIST ROW
// ================================================================
function CustomerRow({ customer, onPress }: { customer: any; onPress: () => void }) {
  const balance = Number(customer.currentBalance || 0)
  const owesYou = balance > 0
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
          {(customer.name || '?').charAt(0).toUpperCase()}
        </Text>
      </View>
      <View className="flex-1 mr-2">
        <Text className="text-[14px] font-bold" style={{ color: T.text }} numberOfLines={1}>
          {customer.name || 'Unnamed'}
        </Text>
        <Text className="text-[11px] mt-0.5" style={{ color: T.textMuted }} numberOfLines={1}>
          {customer.phone || customer.email || '—'}
        </Text>
      </View>
      <View className="items-end">
        <Text className="text-[14px] font-bold" style={{ color: owesYou ? T.debit : T.credit }}>
          {formatShort(balance)}
        </Text>
        <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }}>
          {owesYou ? 'Owes you' : balance < 0 ? 'You owe' : 'Settled'}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={T.textMuted} style={{ marginLeft: 8 }} />
    </TouchableOpacity>
  )
}

// ================================================================
// LEDGER ROW
// ================================================================
function LedgerRow({ entry, onPress }: { entry: LedgerEntry; onPress: () => void }) {
  const meta = TX_META[entry.type] || TX_META.adjustment
  const isDebit = entry.direction === 'debit'
  const reversal = isReversalAdjustment(entry)

  // Use a distinct icon + color when the entry is a reversal
  const icon = reversal ? 'arrow-undo-outline' : meta.icon
  const iconColor = reversal ? '#F97316' : meta.color
  const iconBg = reversal ? '#FFF7ED' : meta.bg
  const label = ledgerLabel(entry)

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
          {formatDate(entry.transactionDate)} · {formatTime(entry.transactionDate)}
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
  customerId,
  customerName,
  currentBalance,
  onClose,
}: {
  visible: boolean
  customerId: string
  customerName: string
  currentBalance: number
  onClose: () => void
}) {
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<'cash' | 'bank' | 'cheque' | 'online' | 'other'>('cash')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [pay, { isLoading }] = useCustomerPaymentsMutation()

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
      await pay({ customerId, amount: amt, method, reference, notes }).unwrap()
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
              Record Payment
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
                {customerName}
              </Text>
              <Text className="text-[11px] mt-1" style={{ color: T.textSoft }}>
                Current balance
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
              style={{ backgroundColor: isLoading ? '#C4B5FD' : T.primary }}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text className="text-white text-[15px] font-bold">Record Payment</Text>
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
function EntryDetailSheet({ entry, onClose }: { entry: LedgerEntry | null; onClose: () => void }) {
  if (!entry) return null
  const meta = TX_META[entry.type] || TX_META.adjustment
  const isDebit = entry.direction === 'debit'
  const reversal = isReversalAdjustment(entry)

  const icon = reversal ? 'arrow-undo-outline' : meta.icon
  const iconColor = reversal ? '#F97316' : meta.color
  const iconBg = reversal ? '#FFF7ED' : meta.bg
  const label = ledgerLabel(entry)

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
                {formatDate(entry.transactionDate)} · {formatTime(entry.transactionDate)}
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
                  {isDebit ? 'Debit (owes)' : 'Credit (paid)'}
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
// LEDGER DETAIL VIEW
// ================================================================
function CustomerLedgerDetail({ customerId, onBack }: { customerId: string; onBack: () => void }) {
  const [tab, setTab] = useState<'ledger' | 'payments'>('ledger')
  const [typeFilter, setTypeFilter] = useState<LedgerEntryType | 'all'>('all')
  const [rangeDays, setRangeDays] = useState<30 | 90 | 365 | 0>(30)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [selectedEntry, setSelectedEntry] = useState<LedgerEntry | null>(null)

  const dateRange = useMemo(() => {
    if (rangeDays === 0) return {}
    const to = new Date()
    const from = new Date()
    from.setDate(from.getDate() - rangeDays)
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return { from: fmt(from), to: fmt(to) }
  }, [rangeDays])

  const { data: customerData } = useGetCustomerQuery(customerId)
  const customer = customerData?.customer

  const {
    data: ledgerData,
    isLoading: ledgerLoading,
    isFetching: ledgerFetching,
    refetch: refetchLedger,
  } = useGetCustomerLedgerQuery({
    customerId,
    ...dateRange,
    type: typeFilter === 'all' ? undefined : typeFilter,
    page: 1,
    limit: 100,
  })

  const { data: summaryData, refetch: refetchSummary } = useGetCustomerLedgerSummaryQuery({
    customerId,
    ...dateRange,
  })

  const { data: outstandingData, refetch: refetchOutstanding } = useGetCustomerOutstandingQuery({
    customerId,
  })

  const {
    data: paymentsData,
    isLoading: paymentsLoading,
    refetch: refetchPayments,
  } = useGetCustomerPaymentHistoryQuery(
    { customerId, page: 1, limit: 100 },
    { skip: tab !== 'payments' || !customerId }
  )

  const [undoPayment] = useUndoCustomerPaymentMutation()

  const summary = summaryData?.summary
  const entries = ledgerData?.entries || []
  const payments = paymentsData?.payments || []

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
            await undoPayment({ paymentId, customerId }).unwrap()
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
              {customer?.name || 'Customer'}
            </Text>
            <Text className="text-[11px] mt-0.5" style={{ color: T.textSoft }} numberOfLines={1}>
              {customer?.phone ? customer.phone : 'Ledger'}
            </Text>
          </View>
        </View>

        <View className="flex-row px-5 pb-3 gap-2">
          <TouchableOpacity
            onPress={() => setTab('ledger')}
            activeOpacity={0.8}
            className="flex-1 h-10 rounded-xl items-center justify-center"
            style={{ backgroundColor: tab === 'ledger' ? T.primary : T.surfaceAlt }}
          >
            <Text
              className="text-[13px] font-bold"
              style={{ color: tab === 'ledger' ? '#FFF' : T.textSoft }}
            >
              Ledger
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab('payments')}
            activeOpacity={0.8}
            className="flex-1 h-10 rounded-xl items-center justify-center"
            style={{ backgroundColor: tab === 'payments' ? T.primary : T.surfaceAlt }}
          >
            <Text
              className="text-[13px] font-bold"
              style={{ color: tab === 'payments' ? '#FFF' : T.textSoft }}
            >
              Payments
            </Text>
          </TouchableOpacity>
        </View>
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
              <Text className="text-[11px] font-bold uppercase" style={{ color: '#EDE9FE' }}>
                Current Balance
              </Text>
              {outstandingData?.overdueAmount ? (
                <View
                  className="px-2 py-1 rounded-full"
                  style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
                >
                  <Text className="text-[10px] font-bold" style={{ color: '#FFF' }}>
                    Overdue {formatShort(outstandingData.overdueAmount)}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text className="text-[34px] font-bold" style={{ color: '#FFF' }}>
              {formatPKR(summary?.currentBalance ?? customer?.currentBalance ?? 0)}
            </Text>
            <View
              className="flex-row mt-4 pt-4"
              style={{ borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)' }}
            >
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase" style={{ color: '#EDE9FE' }}>
                  Sales
                </Text>
                <Text className="text-[14px] font-bold mt-1" style={{ color: '#FFF' }}>
                  {formatShort(summary?.totalSales || 0)}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase" style={{ color: '#EDE9FE' }}>
                  Payments
                </Text>
                <Text className="text-[14px] font-bold mt-1" style={{ color: '#FFF' }}>
                  {formatShort(summary?.totalPayments || 0)}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase" style={{ color: '#EDE9FE' }}>
                  Closing
                </Text>
                <Text className="text-[14px] font-bold mt-1" style={{ color: '#FFF' }}>
                  {formatShort(summary?.closingBalance || 0)}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* RECORD PAYMENT */}
        <View className="px-5 mt-4">
          <TouchableOpacity
            onPress={() => setPaymentOpen(true)}
            activeOpacity={0.85}
            className="h-14 rounded-2xl items-center justify-center flex-row gap-2"
            style={{ backgroundColor: T.credit }}
          >
            <Ionicons name="cash-outline" size={18} color="#FFF" />
            <Text className="text-[14px] font-bold text-white">Record Payment</Text>
          </TouchableOpacity>
        </View>

        {tab === 'ledger' ? (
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
                  label="Sales"
                  active={typeFilter === 'sale'}
                  onPress={() => setTypeFilter('sale')}
                />
                <FilterPill
                  label="Payments"
                  active={typeFilter === 'payment'}
                  onPress={() => setTypeFilter('payment')}
                />
                <FilterPill
                  label="Returns"
                  active={typeFilter === 'sale_return'}
                  onPress={() => setTypeFilter('sale_return')}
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
        ) : (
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
                  // Handle both new (normalized) and old shapes.
                  const reversal = p.type === 'adjustment' || p.direction === 'debit'
                  const amount = Number(p.amount ?? p.credit ?? p.debit ?? 0)
                  const method = p.paymentMethod || p.method
                  const dateStr = p.paymentDate || p.transactionDate || p.createdAt

                  return (
                    <View
                      key={p._id}
                      className="flex-row items-center py-3 px-4 border-b border-gray-100"
                    >
                      <View
                        className="w-9 h-9 rounded-xl items-center justify-center mr-3"
                        style={{
                          backgroundColor: reversal ? T.debitSoft : T.creditSoft,
                        }}
                      >
                        <Ionicons
                          name={reversal ? 'arrow-undo-outline' : 'cash-outline'}
                          size={16}
                          color={reversal ? T.debit : T.credit}
                        />
                      </View>
                      <View className="flex-1 mr-2">
                        <Text
                          className="text-[13px] font-semibold"
                          style={{ color: reversal ? T.debit : T.text }}
                        >
                          {reversal ? '+' : '−'}
                          {formatPKR(amount)}
                        </Text>
                        <Text className="text-[10px] mt-0.5" style={{ color: T.textMuted }}>
                          {reversal ? 'Reversal · ' : ''}
                          {formatDate(dateStr)}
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
      </ScrollView>

      <PaymentModal
        visible={paymentOpen}
        customerId={customerId}
        customerName={customer?.name || 'Customer'}
        currentBalance={summary?.currentBalance ?? customer?.currentBalance ?? 0}
        onClose={() => setPaymentOpen(false)}
      />
      <EntryDetailSheet entry={selectedEntry} onClose={() => setSelectedEntry(null)} />
    </SafeAreaView>
  )
}

// ================================================================
// MAIN SCREEN — Customers list, then detail
// ================================================================
export default function CustomerLedgerScreen() {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const { data, isLoading, isFetching, refetch } = useGetCustomersQuery({ limit: 200 })

  const customers: any[] = data?.customers || []

  const filtered = useMemo(() => {
    if (!search.trim()) return customers
    const q = search.toLowerCase()
    return customers.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        c.phone?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q)
    )
  }, [customers, search])

  const totalOutstanding = useMemo(
    () => customers.reduce((sum, c) => sum + Math.max(0, Number(c.currentBalance || 0)), 0),
    [customers]
  )

  if (selectedCustomerId) {
    return (
      <CustomerLedgerDetail
        customerId={selectedCustomerId}
        onBack={() => setSelectedCustomerId(null)}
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
              Customer Ledger
            </Text>
            <Text className="text-[11px] mt-0.5" style={{ color: T.textSoft }}>
              {customers.length} total · {formatShort(totalOutstanding)} outstanding
            </Text>
          </View>
          <View
            className="w-11 h-11 rounded-2xl items-center justify-center"
            style={{ backgroundColor: T.primarySoft, borderWidth: 1, borderColor: T.primaryBorder }}
          >
            <Ionicons name="people-outline" size={22} color={T.primary} />
          </View>
        </View>

        <View className="px-5 pb-3">
          <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-xl px-3.5 h-11 gap-2">
            <Ionicons name="search-outline" size={16} color="#9CA3AF" />
            <TextInput
              className="flex-1 text-[13px] py-0"
              style={{ color: T.text }}
              placeholder="Search name, phone, email"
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
            Loading customers…
          </Text>
        </View>
      ) : filtered.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View
            className="w-16 h-16 rounded-full items-center justify-center mb-3"
            style={{ backgroundColor: T.surfaceAlt }}
          >
            <Ionicons
              name={search ? 'search-outline' : 'people-outline'}
              size={28}
              color={T.textMuted}
            />
          </View>
          <Text className="text-[14px] font-bold" style={{ color: T.text }}>
            {search ? 'No matches' : 'No customers yet'}
          </Text>
          <Text className="text-[12px] mt-1 text-center" style={{ color: T.textSoft }}>
            {search ? 'Try a different search term' : 'Add a customer to get started'}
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
              {filtered.length} {filtered.length === 1 ? 'customer' : 'customers'}
            </Text>
          </View>
          <View className="bg-white">
            {filtered.map((c) => (
              <CustomerRow key={c._id} customer={c} onPress={() => setSelectedCustomerId(c._id)} />
            ))}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  )
}
