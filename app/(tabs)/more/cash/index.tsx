// screens/CashManagementScreen.tsx
import React, { useMemo, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'

import {
  useGetCashSessionsQuery,
  useGetCurrentCashSessionQuery,
  useGetCashBalanceQuery,
  useGetCashTransactionsQuery,
  useGetCashSummaryQuery,
  useSearchCashTransactionsQuery,
  useGetCashTransactionQuery,
  useGetTransactionsBySessionQuery,
  useOpenCashSessionMutation,
  useReconcileCashSessionMutation,
  useCreateCashAdjustmentMutation,
  useForceDeleteCashSessionMutation,
} from '../../../../store/api/cashApi'

// ---------- Theme ----------
const THEME = {
  hero: '#2E1065',
  heroSoft: '#4C1D95',
  accent: '#DDD6FE',
  primary: '#7C3AED',
  primaryLight: '#C4B5FD',
  tint: '#F5F3FF',
  tintBorder: '#DDD6FE',
  textOnHero: '#DDD6FE',
  danger: '#E11D48',
}

// ---------- Types ----------
type SessionStatus = 'open' | 'closed'

type CashSession = {
  _id: string
  sessionNumber: string
  sessionDate: string
  openingCash: number
  expectedCash: number
  actualCash: number | null
  difference: number | null
  status: SessionStatus
  notes?: string
  closedAt?: string | null
  totalCashSales?: number
  totalCustomerPayments?: number
  totalSupplierPayments?: number
  totalExpenses?: number
  totalRefunds?: number
  totalAdjustmentsIn?: number
  totalAdjustmentsOut?: number
  createdAt: string
}

type CashTransactionType =
  | 'opening'
  | 'closing'
  | 'sale'
  | 'customer_payment'
  | 'supplier_payment'
  | 'expense'
  | 'refund'
  | 'adjustment_in'
  | 'adjustment_out'

type CashTransaction = {
  _id: string
  type: CashTransactionType
  direction: 'in' | 'out'
  amount: number
  balanceAfter: number
  session?: { sessionNumber?: string; sessionDate?: string; status?: string } | string
  reference?: string
  description?: string
  transactionDate: string
  performedBy?: { username?: string; email?: string } | string
}

type ScreenMode = 'home' | 'sessionDetail'

// ---------- Module-level stable empties ----------
// These prevent `?? []` from creating a new reference on every render,
// which would defeat memoization downstream.
const EMPTY_SESSIONS: CashSession[] = []
const EMPTY_TRANSACTIONS: CashTransaction[] = []

// ---------- Helpers ----------
function formatPKR(amount: number): string {
  return `Rs ${Number(amount || 0).toLocaleString('en-PK', {
    maximumFractionDigits: 2,
  })}`
}

function formatDate(d?: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  })
}

function formatTime(d?: string | null) {
  if (!d) return ''
  return new Date(d).toLocaleTimeString('en-PK', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getUsername(user: any): string {
  if (!user) return '—'
  if (typeof user === 'string') return '—'
  return user.username || user.email || '—'
}

// ---------- Transaction meta ----------
const TX_META: Record<
  CashTransactionType,
  { label: string; icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }
> = {
  opening: { label: 'Opening', icon: 'play-circle-outline', color: '#0EA5E9', bg: 'bg-sky-50' },
  closing: { label: 'Closing', icon: 'stop-circle-outline', color: '#6366F1', bg: 'bg-indigo-50' },
  sale: { label: 'Sale', icon: 'cart-outline', color: '#10B981', bg: 'bg-emerald-50' },
  customer_payment: {
    label: 'Customer Payment',
    icon: 'cash-outline',
    color: '#14B8A6',
    bg: 'bg-teal-50',
  },
  supplier_payment: {
    label: 'Supplier Payment',
    icon: 'card-outline',
    color: '#F59E0B',
    bg: 'bg-amber-50',
  },
  expense: { label: 'Expense', icon: 'receipt-outline', color: '#F43F5E', bg: 'bg-rose-50' },
  refund: {
    label: 'Refund',
    icon: 'return-down-back-outline',
    color: '#F97316',
    bg: 'bg-orange-50',
  },
  adjustment_in: {
    label: 'Adjustment In',
    icon: 'add-circle-outline',
    color: '#A3E635',
    bg: 'bg-lime-50',
  },
  adjustment_out: {
    label: 'Adjustment Out',
    icon: 'remove-circle-outline',
    color: '#F43F5E',
    bg: 'bg-rose-50',
  },
}

// ================================================================
// INFO ROW
// ================================================================
function InfoRow({
  icon,
  label,
  value,
  isLast,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value: string
  isLast?: boolean
}) {
  return (
    <View
      className={`flex-row items-center justify-between py-3 ${
        isLast ? '' : 'border-b border-gray-100'
      }`}
    >
      <View className="flex-row items-center">
        <Ionicons name={icon} size={16} color="#9CA3AF" />
        <Text className="text-[13px] text-gray-500 ml-2">{label}</Text>
      </View>
      <Text className="text-[13px] font-semibold text-gray-900">{value}</Text>
    </View>
  )
}

// ================================================================
// TRANSACTION DETAIL SHEET
// ================================================================
function TransactionDetailSheet({ txId, onClose }: { txId: string | null; onClose: () => void }) {
  const { data, isLoading } = useGetCashTransactionQuery(txId!, { skip: !txId })
  const tx: CashTransaction | undefined = data?.transaction

  return (
    <Modal visible={!!txId} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-3xl" style={{ maxHeight: '85%' }}>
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
            <Text className="text-[16px] font-bold text-gray-900">Transaction Detail</Text>
            <View className="w-9" />
          </View>

          {isLoading || !tx ? (
            <View className="py-16 items-center">
              <ActivityIndicator color={THEME.primary} />
            </View>
          ) : (
            <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
              {(() => {
                const meta = TX_META[tx.type]
                return (
                  <>
                    <View className="items-center mb-6">
                      <View
                        className={`w-16 h-16 rounded-2xl items-center justify-center mb-3 ${meta.bg}`}
                      >
                        <Ionicons name={meta.icon} size={28} color={meta.color} />
                      </View>
                      <Text className="text-[14px] font-bold text-gray-900">{meta.label}</Text>
                      <Text
                        className={`text-[32px] font-bold mt-2 ${
                          tx.direction === 'in' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.direction === 'in' ? '+' : '−'}
                        {formatPKR(tx.amount)}
                      </Text>
                      <Text className="text-[12px] text-gray-500 mt-1">
                        {formatDate(tx.transactionDate)} · {formatTime(tx.transactionDate)}
                      </Text>
                    </View>

                    <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
                      <Text className="text-[13px] font-bold text-gray-900 mb-3">Details</Text>

                      <InfoRow
                        icon="swap-vertical-outline"
                        label="Direction"
                        value={tx.direction === 'in' ? 'Cash In' : 'Cash Out'}
                      />
                      <InfoRow
                        icon="wallet-outline"
                        label="Balance After"
                        value={formatPKR(tx.balanceAfter)}
                      />
                      {tx.reference ? (
                        <InfoRow
                          icon="document-text-outline"
                          label="Reference"
                          value={tx.reference}
                        />
                      ) : null}
                      {tx.session && typeof tx.session === 'object' && tx.session.sessionNumber ? (
                        <InfoRow
                          icon="time-outline"
                          label="Session"
                          value={tx.session.sessionNumber}
                        />
                      ) : null}
                      {tx.performedBy ? (
                        <InfoRow
                          icon="person-outline"
                          label="Performed By"
                          value={getUsername(tx.performedBy)}
                        />
                      ) : null}

                      {tx.description ? (
                        <View className="pt-3">
                          <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                            Description
                          </Text>
                          <View className="bg-gray-50 rounded-xl p-3">
                            <Text className="text-[13px] text-gray-700 leading-5">
                              {tx.description}
                            </Text>
                          </View>
                        </View>
                      ) : null}
                    </View>
                  </>
                )
              })()}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  )
}

// ================================================================
// OPEN SESSION MODAL
// ================================================================
function OpenSessionModal({
  visible,
  onClose,
  lastCash,
}: {
  visible: boolean
  onClose: () => void
  lastCash: number
}) {
  const [openingCash, setOpeningCash] = useState('')
  const [notes, setNotes] = useState('')
  const [openSession, { isLoading }] = useOpenCashSessionMutation()

  const handleClose = () => {
    setOpeningCash('')
    setNotes('')
    onClose()
  }

  const handleSubmit = async () => {
    const amount = openingCash.trim() === '' ? undefined : Number(openingCash)
    if (amount !== undefined && (Number.isNaN(amount) || amount < 0)) {
      Alert.alert('Error', 'Opening cash must be 0 or more')
      return
    }
    try {
      await openSession({ openingCash: amount, notes }).unwrap()
      Alert.alert('Success', 'Cash session opened')
      handleClose()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to open session')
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
            <Text className="text-[16px] font-bold text-gray-900">Open Cash Session</Text>
            <View className="w-9" />
          </View>

          <KeyboardAwareScrollView
            enableOnAndroid
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          >
            {lastCash > 0 && (
              <View className="rounded-2xl p-4 mb-4" style={{ backgroundColor: THEME.tint }}>
                <Text
                  className="text-[11px] font-bold uppercase tracking-wider mb-1"
                  style={{ color: THEME.primary }}
                >
                  Previous session closed at
                </Text>
                <Text className="text-[20px] font-bold text-gray-900">{formatPKR(lastCash)}</Text>
                <Text className="text-[11px] text-gray-500 mt-1">
                  Leave blank to open with this amount
                </Text>
              </View>
            )}

            <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1">
              Opening Cash (PKR)
            </Text>
            <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-2xl px-4 h-14 mb-4">
              <Text className="text-[15px] text-gray-400 mr-2">Rs</Text>
              <TextInput
                className="flex-1 text-[18px] font-bold text-gray-900 py-0"
                placeholder={lastCash > 0 ? String(lastCash) : '0'}
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
                value={openingCash}
                onChangeText={(t) => setOpeningCash(t.replace(/[^0-9.]/g, ''))}
              />
            </View>

            <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1">
              Notes
            </Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-[14px] text-gray-900 mb-6"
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
              style={{ backgroundColor: isLoading ? THEME.primaryLight : THEME.primary }}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text className="text-white text-[15px] font-bold">Open Session</Text>
              )}
            </TouchableOpacity>
          </KeyboardAwareScrollView>
        </View>
      </View>
    </Modal>
  )
}

// ================================================================
// CLOSE SESSION MODAL
// ================================================================
// NOTE: The parent passes a `key` that changes with the session ID,
// so this component remounts whenever a different session is opened.
// That means useState's lazy initializer can seed `actualCash` from
// props without needing a useEffect to sync state.
// ================================================================
function CloseSessionModal({
  visible,
  session,
  onClose,
}: {
  visible: boolean
  session: CashSession | null
  onClose: () => void
}) {
  const [actualCash, setActualCash] = useState(() =>
    session ? String(session.expectedCash ?? 0) : ''
  )
  const [notes, setNotes] = useState('')
  const [reconcile, { isLoading }] = useReconcileCashSessionMutation()

  if (!session) return null

  const actualNum = Number(actualCash) || 0
  const diff = actualNum - session.expectedCash

  const handleSubmit = async () => {
    if (actualCash.trim() === '') {
      Alert.alert('Error', 'Enter the actual cash count')
      return
    }
    try {
      await reconcile({ id: session._id, actualCash: actualNum, notes }).unwrap()
      Alert.alert(
        'Session Closed',
        diff === 0
          ? 'Balanced ✔'
          : diff > 0
            ? `Over by ${formatPKR(diff)}`
            : `Short by ${formatPKR(Math.abs(diff))}`
      )
      onClose()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to close session')
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-3xl" style={{ maxHeight: '90%' }}>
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
            <Text className="text-[16px] font-bold text-gray-900">Close Session</Text>
            <View className="w-9" />
          </View>

          <KeyboardAwareScrollView
            enableOnAndroid
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          >
            <View className="rounded-2xl p-4 mb-4" style={{ backgroundColor: THEME.hero }}>
              <Text
                className="text-[11px] font-bold uppercase tracking-wider mb-1"
                style={{ color: THEME.textOnHero }}
              >
                Expected in drawer
              </Text>
              <Text className="text-[26px] font-bold" style={{ color: THEME.accent }}>
                {formatPKR(session.expectedCash)}
              </Text>
              <Text className="text-[11px] mt-1" style={{ color: THEME.textOnHero }}>
                Session {session.sessionNumber}
              </Text>
            </View>

            <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1">
              Actual Cash Counted (PKR)
            </Text>
            <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-2xl px-4 h-14 mb-4">
              <Text className="text-[15px] text-gray-400 mr-2">Rs</Text>
              <TextInput
                className="flex-1 text-[18px] font-bold text-gray-900 py-0"
                placeholder="0"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
                value={actualCash}
                onChangeText={(t) => setActualCash(t.replace(/[^0-9.]/g, ''))}
              />
            </View>

            {actualCash.trim() !== '' && (
              <View
                className={`rounded-xl p-3 mb-4 flex-row items-center justify-between ${
                  diff === 0 ? 'bg-emerald-50' : diff > 0 ? 'bg-sky-50' : 'bg-rose-50'
                }`}
              >
                <Text
                  className={`text-[12px] font-bold ${
                    diff === 0 ? 'text-emerald-700' : diff > 0 ? 'text-sky-700' : 'text-rose-700'
                  }`}
                >
                  {diff === 0 ? 'Balanced' : diff > 0 ? 'Over' : 'Short'}
                </Text>
                <Text
                  className={`text-[15px] font-bold ${
                    diff === 0 ? 'text-emerald-700' : diff > 0 ? 'text-sky-700' : 'text-rose-700'
                  }`}
                >
                  {diff === 0 ? '' : diff > 0 ? '+' : '−'}
                  {formatPKR(Math.abs(diff))}
                </Text>
              </View>
            )}

            <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1">
              Notes
            </Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-[14px] text-gray-900 mb-6"
              placeholder="Reason for any difference"
              placeholderTextColor="#9CA3AF"
              value={notes}
              onChangeText={setNotes}
              multiline
            />

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isLoading}
              className="h-14 rounded-2xl items-center justify-center"
              style={{ backgroundColor: isLoading ? THEME.primaryLight : THEME.primary }}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text className="text-white text-[15px] font-bold">Close Session</Text>
              )}
            </TouchableOpacity>
          </KeyboardAwareScrollView>
        </View>
      </View>
    </Modal>
  )
}

// ================================================================
// ADJUSTMENT MODAL
// ================================================================
function AdjustmentModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [direction, setDirection] = useState<'in' | 'out'>('in')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [reference, setReference] = useState('')
  const [createAdjustment, { isLoading }] = useCreateCashAdjustmentMutation()

  const handleClose = () => {
    setDirection('in')
    setAmount('')
    setReason('')
    setReference('')
    onClose()
  }

  const handleSubmit = async () => {
    const amt = Number(amount)
    if (!amt || amt <= 0) {
      Alert.alert('Error', 'Amount must be greater than 0')
      return
    }
    try {
      await createAdjustment({ direction, amount: amt, reason, reference }).unwrap()
      Alert.alert('Success', 'Adjustment recorded')
      handleClose()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to record adjustment')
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
            <Text className="text-[16px] font-bold text-gray-900">Cash Adjustment</Text>
            <View className="w-9" />
          </View>

          <KeyboardAwareScrollView
            enableOnAndroid
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          >
            <View className="flex-row bg-gray-100 rounded-2xl p-1 mb-4">
              {(['in', 'out'] as const).map((d) => {
                const active = direction === d
                return (
                  <TouchableOpacity
                    key={d}
                    onPress={() => setDirection(d)}
                    className="flex-1 h-11 rounded-xl items-center justify-center"
                    style={
                      active ? { backgroundColor: d === 'in' ? '#EDE9FE' : '#FFE4E6' } : undefined
                    }
                  >
                    <View className="flex-row items-center gap-1.5">
                      <Ionicons
                        name={d === 'in' ? 'arrow-down-outline' : 'arrow-up-outline'}
                        size={16}
                        color={d === 'in' ? THEME.primary : '#E11D48'}
                      />
                      <Text
                        className="text-[13px] font-bold"
                        style={{
                          color: active ? (d === 'in' ? THEME.primary : '#E11D48') : '#4B5563',
                        }}
                      >
                        {d === 'in' ? 'Cash In' : 'Cash Out'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )
              })}
            </View>

            <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1">
              Amount (PKR)
            </Text>
            <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-2xl px-4 h-16 mb-4">
              <Text className="text-[15px] text-gray-400 mr-2">Rs</Text>
              <TextInput
                className="flex-1 text-[24px] font-bold text-gray-900 py-0"
                placeholder="0"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={(t) => setAmount(t.replace(/[^0-9.]/g, ''))}
              />
            </View>

            <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1">
              Reason
            </Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-[14px] text-gray-900 mb-3"
              placeholder="e.g. Owner top-up, till correction"
              placeholderTextColor="#9CA3AF"
              value={reason}
              onChangeText={setReason}
            />

            <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1">
              Reference (optional)
            </Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-[14px] text-gray-900 mb-6"
              placeholder="e.g. receipt #"
              placeholderTextColor="#9CA3AF"
              value={reference}
              onChangeText={setReference}
            />

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isLoading}
              className="h-14 rounded-2xl items-center justify-center"
              style={{
                backgroundColor: isLoading
                  ? THEME.primaryLight
                  : direction === 'in'
                    ? THEME.primary
                    : '#E11D48',
              }}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text className="text-white text-[15px] font-bold">
                  {direction === 'in' ? 'Add Cash' : 'Remove Cash'}
                </Text>
              )}
            </TouchableOpacity>
          </KeyboardAwareScrollView>
        </View>
      </View>
    </Modal>
  )
}

// ================================================================
// SESSION DETAIL VIEW
// ================================================================
function SessionDetailView({
  sessionId,
  sessionStub,
  onBack,
  onDeleted,
}: {
  sessionId: string
  sessionStub: CashSession
  onBack: () => void
  onDeleted: () => void
}) {
  const {
    data: sessionDetailData,
    isFetching: loadingDetail,
    refetch: refetchDetail,
  } = useGetTransactionsBySessionQuery(sessionId)
  const { data: sessionSingleData } = useGetCashSessionsQuery({ limit: 30 })

  const [forceDelete, { isLoading: deleting }] = useForceDeleteCashSessionMutation()

  const liveSession =
    sessionSingleData?.sessions?.find((x: CashSession) => x._id === sessionId) || sessionStub

  const sessionTx: CashTransaction[] = sessionDetailData?.transactions || []
  const s = liveSession
  const txCount = sessionTx.length

  const canDelete = s.status !== 'open'

  const handleDelete = () => {
    Alert.alert(
      'Delete Session Permanently',
      `Session ${s.sessionNumber} and all ${txCount} of its transactions will be permanently deleted.\n\nThis cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Everything',
          style: 'destructive',
          onPress: performDelete,
        },
      ]
    )
  }

  const performDelete = async () => {
    try {
      const res: any = await forceDelete(sessionId).unwrap()
      Alert.alert(
        'Deleted',
        `Session and ${res?.deletedTransactions ?? txCount} transactions removed`
      )
      onDeleted()
    } catch (err: any) {
      Alert.alert('Cannot delete', err?.data?.message || 'Failed to delete session')
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
      <View className="flex-row items-center justify-between px-5 py-3 bg-white border-b border-gray-100">
        <TouchableOpacity
          className="w-10 h-10 rounded-full items-center justify-center bg-gray-100"
          onPress={onBack}
        >
          <Ionicons name="arrow-back" size={22} color="#111827" />
        </TouchableOpacity>
        <Text className="text-[16px] font-bold text-gray-900">Session Detail</Text>
        <View className="w-10" />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={loadingDetail}
            onRefresh={refetchDetail}
            tintColor={THEME.primary}
          />
        }
      >
        {/* Header */}
        <View className="rounded-3xl p-5 mb-4" style={{ backgroundColor: THEME.hero }}>
          <View className="flex-row items-center justify-between mb-3">
            <Text
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: THEME.textOnHero }}
            >
              {s.sessionNumber}
            </Text>
            <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: THEME.heroSoft }}>
              <Text
                className="text-[10px] font-bold uppercase tracking-wider"
                style={{ color: THEME.accent }}
              >
                {s.status}
              </Text>
            </View>
          </View>
          <Text className="text-[11px] mb-1" style={{ color: THEME.textOnHero }}>
            Actual cash at close
          </Text>
          <Text className="text-[28px] font-bold" style={{ color: THEME.accent }}>
            {formatPKR(s.actualCash ?? s.expectedCash)}
          </Text>
          <View className="flex-row items-center mt-3 gap-4">
            <View>
              <Text
                className="text-[10px] font-bold uppercase tracking-wider"
                style={{ color: THEME.textOnHero }}
              >
                Opened
              </Text>
              <Text className="text-[12px] text-white mt-0.5">{formatTime(s.createdAt)}</Text>
            </View>
            {s.closedAt ? (
              <View>
                <Text
                  className="text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: THEME.textOnHero }}
                >
                  Closed
                </Text>
                <Text className="text-[12px] text-white mt-0.5">{formatTime(s.closedAt)}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Numbers grid */}
        <View className="flex-row gap-3 mb-4">
          <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-4">
            <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
              Opening
            </Text>
            <Text className="text-[16px] font-bold text-gray-900">{formatPKR(s.openingCash)}</Text>
          </View>
          <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-4">
            <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">
              Expected
            </Text>
            <Text className="text-[16px] font-bold text-gray-900">{formatPKR(s.expectedCash)}</Text>
          </View>
        </View>

        {s.difference !== null && s.difference !== undefined && (
          <View
            className={`rounded-2xl p-4 mb-4 ${
              s.difference === 0 ? 'bg-emerald-50' : s.difference > 0 ? 'bg-sky-50' : 'bg-rose-50'
            }`}
          >
            <View className="flex-row items-center justify-between">
              <Text
                className={`text-[13px] font-bold ${
                  s.difference === 0
                    ? 'text-emerald-700'
                    : s.difference > 0
                      ? 'text-sky-700'
                      : 'text-rose-700'
                }`}
              >
                {s.difference === 0 ? 'Balanced' : s.difference > 0 ? 'Over by' : 'Short by'}
              </Text>
              <Text
                className={`text-[16px] font-bold ${
                  s.difference === 0
                    ? 'text-emerald-700'
                    : s.difference > 0
                      ? 'text-sky-700'
                      : 'text-rose-700'
                }`}
              >
                {s.difference === 0 ? '' : formatPKR(Math.abs(s.difference))}
              </Text>
            </View>
          </View>
        )}

        {/* Summary by type */}
        <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
          <Text className="text-[13px] font-bold text-gray-900 mb-3">Summary</Text>
          {[
            { label: 'Cash Sales', value: s.totalCashSales || 0, sign: '+' },
            { label: 'Customer Payments', value: s.totalCustomerPayments || 0, sign: '+' },
            { label: 'Supplier Payments', value: s.totalSupplierPayments || 0, sign: '−' },
            { label: 'Expenses', value: s.totalExpenses || 0, sign: '−' },
            { label: 'Refunds', value: s.totalRefunds || 0, sign: '−' },
            { label: 'Adjustments In', value: s.totalAdjustmentsIn || 0, sign: '+' },
            { label: 'Adjustments Out', value: s.totalAdjustmentsOut || 0, sign: '−' },
          ].map((row, i, arr) => (
            <View
              key={row.label}
              className={`flex-row items-center justify-between py-2.5 ${
                i !== arr.length - 1 ? 'border-b border-gray-100' : ''
              }`}
            >
              <Text className="text-[13px] text-gray-600">{row.label}</Text>
              <Text
                className={`text-[13px] font-bold ${
                  row.value === 0
                    ? 'text-gray-400'
                    : row.sign === '+'
                      ? 'text-emerald-600'
                      : 'text-rose-600'
                }`}
              >
                {row.value === 0 ? '—' : `${row.sign} ${formatPKR(row.value)}`}
              </Text>
            </View>
          ))}
        </View>

        {s.notes ? (
          <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
            <Text className="text-[13px] font-bold text-gray-900 mb-2">Notes</Text>
            <Text className="text-[13px] text-gray-600 leading-5">{s.notes}</Text>
          </View>
        ) : null}

        {/* Transactions in this session */}
        <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
          <Text className="text-[13px] font-bold text-gray-900 mb-3">
            Transactions ({sessionTx.length})
          </Text>
          {loadingDetail && sessionTx.length === 0 ? (
            <View className="py-6 items-center">
              <ActivityIndicator color={THEME.primary} />
            </View>
          ) : sessionTx.length === 0 ? (
            <Text className="text-[12px] text-gray-400 py-4 text-center">
              No transactions on this session
            </Text>
          ) : (
            sessionTx.map((t, i) => {
              const meta = TX_META[t.type]
              return (
                <View
                  key={t._id}
                  className={`flex-row items-center py-2.5 ${
                    i !== sessionTx.length - 1 ? 'border-b border-gray-100' : ''
                  }`}
                >
                  <View
                    className={`w-8 h-8 rounded-lg items-center justify-center mr-3 ${meta.bg}`}
                  >
                    <Ionicons name={meta.icon} size={14} color={meta.color} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[12px] font-semibold text-gray-900">{meta.label}</Text>
                    {t.description ? (
                      <Text className="text-[10px] text-gray-500 mt-0.5" numberOfLines={1}>
                        {t.description}
                      </Text>
                    ) : null}
                  </View>
                  <Text
                    className={`text-[12px] font-bold ${
                      t.direction === 'in' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {t.direction === 'in' ? '+' : '−'}
                    {formatPKR(t.amount)}
                  </Text>
                </View>
              )
            })
          )}
        </View>

        {/* ---------------- DELETE SECTION ---------------- */}
        {canDelete ? (
          <>
            <View className="bg-rose-50 border border-rose-100 rounded-2xl p-4 mb-3 flex-row items-start gap-3">
              <Ionicons name="warning-outline" size={18} color="#E11D48" style={{ marginTop: 1 }} />
              <View className="flex-1">
                <Text className="text-[13px] font-bold text-rose-700 mb-1">Danger zone</Text>
                <Text className="text-[12px] text-rose-600 leading-5">
                  Deleting this session will permanently remove it and all {txCount} of its
                  transactions. This cannot be undone.
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={handleDelete}
              disabled={deleting}
              className={`flex-row items-center justify-center h-14 rounded-[14px] gap-2 border ${
                deleting ? 'bg-rose-100 border-rose-200' : 'bg-white border-rose-200'
              }`}
            >
              {deleting ? (
                <ActivityIndicator size="small" color="#F43F5E" />
              ) : (
                <>
                  <Ionicons name="trash-outline" size={18} color="#E11D48" />
                  <Text className="text-rose-600 text-base font-semibold">
                    Delete Session & All Transactions
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <View className="bg-gray-50 border border-gray-200 rounded-[14px] p-4 flex-row items-start gap-3">
            <Ionicons
              name="information-circle-outline"
              size={18}
              color="#9CA3AF"
              style={{ marginTop: 1 }}
            />
            <View className="flex-1">
              <Text className="text-[13px] font-bold text-gray-600 mb-1">Cannot delete</Text>
              <Text className="text-[12px] text-gray-500 leading-5">
                Close this session before deleting it.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

// ================================================================
// MAIN SCREEN
// ================================================================
export default function CashManagementScreen() {
  const [mode, setMode] = useState<ScreenMode>('home')
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null)
  const [openModal, setOpenModal] = useState(false)
  const [closeModal, setCloseModal] = useState(false)
  const [adjustModal, setAdjustModal] = useState(false)
  const [txDetailId, setTxDetailId] = useState<string | null>(null)
  const [txSearch, setTxSearch] = useState('')

  // ---------- Queries ----------
  const {
    data: balanceData,
    isLoading: loadingBalance,
    refetch: refetchBalance,
  } = useGetCashBalanceQuery(undefined)

  const { data: currentData, refetch: refetchCurrent } = useGetCurrentCashSessionQuery(undefined)

  const {
    data: sessionsData,
    isLoading: loadingSessions,
    isFetching: fetchingSessions,
    refetch: refetchSessions,
  } = useGetCashSessionsQuery({ limit: 30 })

  const {
    data: txData,
    isFetching: fetchingTx,
    refetch: refetchTx,
  } = useGetCashTransactionsQuery({ limit: 30 })

  const { data: summaryData } = useGetCashSummaryQuery({})

  const { data: searchData, isFetching: searchingTx } = useSearchCashTransactionsQuery(txSearch, {
    skip: txSearch.trim().length < 2,
  })

  const currentSession: CashSession | null = currentData?.session ?? null

  // Stable references — use module-level EMPTY_* constants instead of
  // `?? []` so downstream useMemo deps don't change on every render.
  const sessions: CashSession[] = sessionsData?.sessions ?? EMPTY_SESSIONS
  const liveTransactions: CashTransaction[] = txData?.transactions ?? EMPTY_TRANSACTIONS

  const transactions: CashTransaction[] =
    txSearch.trim().length >= 2
      ? (searchData?.transactions ?? EMPTY_TRANSACTIONS)
      : liveTransactions

  const currentBalance = balanceData?.currentBalance ?? 0

  const summary = summaryData || { totalIn: 0, totalOut: 0, net: 0, count: 0 }

  const lastClosedCash = useMemo(() => {
    const lastClosed = sessions.find((s) => s.status === 'closed')
    if (!lastClosed) return 0
    return lastClosed.actualCash ?? lastClosed.expectedCash ?? 0
  }, [sessions])

  const handlePullRefresh = () => {
    refetchBalance()
    refetchCurrent()
    refetchSessions()
    refetchTx()
  }

  if (loadingBalance || loadingSessions) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center">
        <ActivityIndicator size="large" color={THEME.primary} />
        <Text className="text-gray-500 mt-3 text-[13px]">Loading cash…</Text>
      </SafeAreaView>
    )
  }

  // ================================================================
  // SESSION DETAIL
  // ================================================================
  if (mode === 'sessionDetail' && selectedSessionId) {
    const stub = sessions.find((x) => x._id === selectedSessionId)
    if (!stub) {
      setMode('home')
      setSelectedSessionId(null)
      return null
    }
    return (
      <SessionDetailView
        sessionId={selectedSessionId}
        sessionStub={stub}
        onBack={() => {
          setMode('home')
          setSelectedSessionId(null)
        }}
        onDeleted={() => {
          setMode('home')
          setSelectedSessionId(null)
        }}
      />
    )
  }

  // ================================================================
  // HOME
  // ================================================================
  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={fetchingSessions || fetchingTx}
            onRefresh={handlePullRefresh}
            tintColor={THEME.primary}
          />
        }
      >
        {/* ---------- HERO ---------- */}
        <View className="px-5 pt-5 pb-4">
          <View className="rounded-3xl p-6" style={{ backgroundColor: THEME.hero }}>
            <View className="flex-row items-center justify-between mb-5">
              <View className="flex-row items-center gap-2">
                <View
                  className="w-9 h-9 rounded-xl items-center justify-center"
                  style={{ backgroundColor: THEME.heroSoft }}
                >
                  <Ionicons name="wallet-outline" size={18} color={THEME.accent} />
                </View>
                <View>
                  <Text
                    className="text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: THEME.textOnHero }}
                  >
                    Cash in Hand
                  </Text>
                  <Text className="text-[11px]" style={{ color: THEME.textOnHero }}>
                    Live balance
                  </Text>
                </View>
              </View>

              {currentSession ? (
                <View
                  className="flex-row items-center px-2.5 py-1 rounded-full"
                  style={{ backgroundColor: THEME.heroSoft }}
                >
                  <View
                    className="w-1.5 h-1.5 rounded-full mr-1.5"
                    style={{ backgroundColor: THEME.accent }}
                  />
                  <Text
                    className="text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: THEME.accent }}
                  >
                    Session Open
                  </Text>
                </View>
              ) : (
                <View
                  className="px-2.5 py-1 rounded-full"
                  style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                >
                  <Text className="text-white/60 text-[10px] font-bold uppercase tracking-wider">
                    No Session
                  </Text>
                </View>
              )}
            </View>

            <Text
              className="text-[11px] font-bold uppercase tracking-wider mb-1"
              style={{ color: THEME.textOnHero }}
            >
              Current Balance
            </Text>
            <Text className="text-[38px] font-bold" style={{ color: THEME.accent }}>
              {formatPKR(currentBalance)}
            </Text>

            {currentSession ? (
              <View className="flex-row items-center mt-4 gap-4">
                <View>
                  <Text
                    className="text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: THEME.textOnHero }}
                  >
                    Session
                  </Text>
                  <Text className="text-white text-[12px] font-semibold mt-0.5">
                    {currentSession.sessionNumber}
                  </Text>
                </View>
                <View>
                  <Text
                    className="text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: THEME.textOnHero }}
                  >
                    Opened
                  </Text>
                  <Text className="text-white text-[12px] font-semibold mt-0.5">
                    {formatTime(currentSession.createdAt)}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text
                    className="text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: THEME.textOnHero }}
                  >
                    Expected
                  </Text>
                  <Text className="text-white text-[12px] font-semibold mt-0.5">
                    {formatPKR(currentSession.expectedCash)}
                  </Text>
                </View>
              </View>
            ) : (
              <Text className="text-[12px] mt-4" style={{ color: THEME.textOnHero }}>
                Open a session to start tracking cash for this shift.
              </Text>
            )}
          </View>
        </View>

        {/* ---------- CASH FLOW ---------- */}
        {summary.count > 0 && (
          <>
            <View className="px-5 mb-2">
              <Text className="text-[13px] font-bold text-gray-900 uppercase tracking-wider">
                Cash Flow
              </Text>
            </View>
            <View className="px-5 flex-row gap-3 mb-5">
              <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-3">
                <View className="flex-row items-center mb-1">
                  <Ionicons name="arrow-down-circle-outline" size={14} color="#10B981" />
                  <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-1.5">
                    In
                  </Text>
                </View>
                <Text className="text-[15px] font-bold text-emerald-600">
                  {formatPKR(summary.totalIn)}
                </Text>
              </View>
              <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-3">
                <View className="flex-row items-center mb-1">
                  <Ionicons name="arrow-up-circle-outline" size={14} color="#F43F5E" />
                  <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-1.5">
                    Out
                  </Text>
                </View>
                <Text className="text-[15px] font-bold text-rose-600">
                  {formatPKR(summary.totalOut)}
                </Text>
              </View>
              <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-3">
                <View className="flex-row items-center mb-1">
                  <Ionicons name="analytics-outline" size={14} color={THEME.primary} />
                  <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-1.5">
                    Net
                  </Text>
                </View>
                <Text
                  className={`text-[15px] font-bold ${
                    summary.net >= 0 ? 'text-gray-900' : 'text-rose-600'
                  }`}
                >
                  {summary.net >= 0 ? '+' : ''}
                  {formatPKR(summary.net)}
                </Text>
              </View>
            </View>
          </>
        )}

        {/* ---------- PRIMARY ACTIONS ---------- */}
        <View className="px-5 flex-row gap-3 mb-5">
          {currentSession ? (
            <>
              <TouchableOpacity
                className="flex-1 h-14 rounded-2xl items-center justify-center"
                style={{ backgroundColor: THEME.primary }}
                onPress={() => setCloseModal(true)}
              >
                <View className="flex-row items-center gap-1.5">
                  <Ionicons name="lock-closed-outline" size={16} color="#FFF" />
                  <Text className="text-white text-[13px] font-bold">Close Session</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 h-14 rounded-2xl items-center justify-center border-2"
                style={{ borderColor: THEME.primary, backgroundColor: '#FFF' }}
                onPress={() => setAdjustModal(true)}
              >
                <View className="flex-row items-center gap-1.5">
                  <Ionicons name="swap-vertical-outline" size={16} color={THEME.primary} />
                  <Text className="text-[13px] font-bold" style={{ color: THEME.primary }}>
                    Adjust Cash
                  </Text>
                </View>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              className="flex-1 h-14 rounded-2xl items-center justify-center"
              style={{ backgroundColor: THEME.primary }}
              onPress={() => setOpenModal(true)}
            >
              <View className="flex-row items-center gap-1.5">
                <Ionicons name="play-circle-outline" size={18} color="#FFF" />
                <Text className="text-white text-[15px] font-bold">Open Session</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* ---------- RECENT ACTIVITY ---------- */}
        <View className="px-5 mb-2 flex-row items-center justify-between">
          <Text className="text-[13px] font-bold text-gray-900 uppercase tracking-wider">
            Recent Activity
          </Text>
          <Text className="text-[11px] text-gray-400">
            {transactions.length} entr{transactions.length === 1 ? 'y' : 'ies'}
          </Text>
        </View>

        <View className="px-5 mb-3">
          <View className="flex-row items-center bg-white border border-gray-200 rounded-xl px-3.5 h-11 gap-2">
            <Ionicons name="search-outline" size={16} color="#9CA3AF" />
            <TextInput
              className="flex-1 text-[13px] text-gray-900 py-0"
              placeholder="Search transactions (ref, note)"
              placeholderTextColor="#9CA3AF"
              value={txSearch}
              onChangeText={setTxSearch}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {txSearch.length > 0 && (
              <TouchableOpacity onPress={() => setTxSearch('')}>
                <Ionicons name="close-circle" size={16} color="#9CA3AF" />
              </TouchableOpacity>
            )}
            {searchingTx ? <ActivityIndicator size="small" color={THEME.primary} /> : null}
          </View>
        </View>

        <View className="px-5">
          {transactions.length === 0 ? (
            <View className="bg-white rounded-2xl border border-gray-100 items-center py-10">
              <Ionicons
                name={txSearch.trim() ? 'search-outline' : 'receipt-outline'}
                size={28}
                color="#9CA3AF"
              />
              <Text className="text-[12px] text-gray-400 mt-2">
                {txSearch.trim() ? 'No matches found' : 'No cash activity yet'}
              </Text>
            </View>
          ) : (
            <View className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
              {transactions.slice(0, txSearch.trim() ? 20 : 12).map((t, i, arr) => {
                const meta = TX_META[t.type]
                return (
                  <TouchableOpacity
                    key={t._id}
                    activeOpacity={0.7}
                    onPress={() => setTxDetailId(t._id)}
                    className={`flex-row items-center px-4 py-3 ${
                      i !== arr.length - 1 ? 'border-b border-gray-100' : ''
                    }`}
                  >
                    <View
                      className={`w-9 h-9 rounded-xl items-center justify-center mr-3 ${meta.bg}`}
                    >
                      <Ionicons name={meta.icon} size={16} color={meta.color} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[13px] font-semibold text-gray-900">{meta.label}</Text>
                      <View className="flex-row items-center mt-0.5">
                        <Text className="text-[10px] text-gray-500">
                          {formatDate(t.transactionDate)} · {formatTime(t.transactionDate)}
                        </Text>
                        {t.description ? (
                          <>
                            <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
                            <Text className="text-[10px] text-gray-500 flex-1" numberOfLines={1}>
                              {t.description}
                            </Text>
                          </>
                        ) : null}
                      </View>
                    </View>
                    <View className="items-end ml-2">
                      <Text
                        className={`text-[13px] font-bold ${
                          t.direction === 'in' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {t.direction === 'in' ? '+' : '−'}
                        {formatPKR(t.amount)}
                      </Text>
                      <Text className="text-[10px] text-gray-400 mt-0.5">
                        {formatPKR(t.balanceAfter)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )
              })}
            </View>
          )}
        </View>

        {/* ---------- SESSIONS ---------- */}
        <View className="px-5 mt-6 mb-2 flex-row items-center justify-between">
          <Text className="text-[13px] font-bold text-gray-900 uppercase tracking-wider">
            Sessions
          </Text>
          <Text className="text-[11px] text-gray-400">{sessions.length} total</Text>
        </View>

        <View className="px-5">
          {sessions.length === 0 ? (
            <View className="bg-white rounded-2xl border border-gray-100 items-center py-10">
              <Ionicons name="time-outline" size={28} color="#9CA3AF" />
              <Text className="text-[12px] text-gray-400 mt-2">No sessions recorded yet</Text>
            </View>
          ) : (
            sessions.slice(0, 8).map((s) => {
              const isOpen = s.status === 'open'
              const hasDiff =
                s.difference !== null && s.difference !== undefined && s.difference !== 0
              const diffPositive = (s.difference || 0) > 0
              return (
                <TouchableOpacity
                  key={s._id}
                  className="bg-white rounded-2xl border border-gray-100 p-4 mb-2"
                  activeOpacity={0.7}
                  onPress={() => {
                    setSelectedSessionId(s._id)
                    setMode('sessionDetail')
                  }}
                >
                  <View className="flex-row items-center justify-between mb-2">
                    <View className="flex-row items-center gap-2">
                      <View
                        className="w-2 h-2 rounded-full"
                        style={{
                          backgroundColor: isOpen ? THEME.primary : '#9CA3AF',
                        }}
                      />
                      <Text className="text-[13px] font-bold text-gray-900">{s.sessionNumber}</Text>
                    </View>
                    {isOpen ? (
                      <View
                        className="px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: THEME.tint }}
                      >
                        <Text
                          className="text-[10px] font-bold uppercase tracking-wider"
                          style={{ color: THEME.primary }}
                        >
                          Open
                        </Text>
                      </View>
                    ) : (
                      <Text className="text-[11px] text-gray-400">
                        {formatDate(s.closedAt || s.createdAt)}
                      </Text>
                    )}
                  </View>

                  <View className="flex-row items-center justify-between">
                    <View>
                      <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        {isOpen ? 'Expected' : 'Actual'}
                      </Text>
                      <Text className="text-[15px] font-bold text-gray-900 mt-0.5">
                        {formatPKR(s.actualCash ?? s.expectedCash)}
                      </Text>
                    </View>

                    {hasDiff && (
                      <View
                        className={`px-2 py-1 rounded-full ${
                          diffPositive ? 'bg-sky-50' : 'bg-rose-50'
                        }`}
                      >
                        <Text
                          className={`text-[10px] font-bold ${
                            diffPositive ? 'text-sky-700' : 'text-rose-700'
                          }`}
                        >
                          {diffPositive ? 'Over' : 'Short'} {formatPKR(Math.abs(s.difference || 0))}
                        </Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              )
            })
          )}
        </View>
      </ScrollView>

      {/* Modals */}
      <OpenSessionModal
        visible={openModal}
        onClose={() => setOpenModal(false)}
        lastCash={lastClosedCash}
      />
      {/*
        Keyed by session ID so it remounts when a different session opens.
        This lets the useState lazy initializer seed the input from props
        without needing a useEffect to sync state.
      */}
      <CloseSessionModal
        key={currentSession?._id || 'no-session'}
        visible={closeModal}
        session={currentSession}
        onClose={() => setCloseModal(false)}
      />
      <AdjustmentModal visible={adjustModal} onClose={() => setAdjustModal(false)} />
      <TransactionDetailSheet txId={txDetailId} onClose={() => setTxDetailId(null)} />
    </SafeAreaView>
  )
}
