import React, { useMemo, useState } from 'react'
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
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'

import {
  useGetPurchaseReturnsQuery,
  useSearchPurchaseReturnsQuery,
  useGetPurchaseReturnQuery,
  useCreatePurchaseReturnMutation,
  useCancelPurchaseReturnMutation,
  useGetReturnsByPurchaseQuery,
} from '../../../../store/api/purchaseReturnApi'

import { useGetPurchasesQuery } from '../../../../store/api/purchaseApi'

// ---------- Types ----------
type ReturnStatus = 'completed' | 'cancelled'
type RefundMethod = 'credit_note' | 'cash'

type SupplierRef = {
  _id: string
  name: string
  phone?: string
  email?: string
  address?: string
  company?: string
}

type PurchaseRef = {
  _id: string
  invoiceNumber: string
  grandTotal?: number
  paidAmount?: number
  remainingAmount?: number
  createdAt?: string
}

type ReturnItem = {
  product: string
  name: string
  sku?: string
  quantity: number
  price: number
  subtotal: number
}

type PurchaseReturn = {
  _id: string
  returnNumber: string
  purchase: PurchaseRef | string
  invoiceNumber: string
  supplier: SupplierRef | string
  supplierName: string
  supplierPhone?: string
  items: ReturnItem[]
  totalReturnAmount: number
  creditAdjustment: number
  cashRefundReceived: number
  refundMethod: RefundMethod
  reason?: string
  notes?: string
  restock: boolean
  status: ReturnStatus
  createdAt: string
}

type ScreenMode = 'list' | 'details' | 'add'

// ✅ Selection is now EXPLICIT and independent of the qty value.
type DraftItemState = {
  selected: boolean
  quantity: string
}

// ---------- Helpers ----------
function formatPKR(amount: number): string {
  return `Rs ${Number(amount || 0).toLocaleString('en-PK', {
    maximumFractionDigits: 2,
  })}`
}

function formatDate(d?: string) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  })
}

function supplierNameOf(r: PurchaseReturn): string {
  if (!r.supplier) return r.supplierName || '—'
  if (typeof r.supplier === 'string') return r.supplierName || '—'
  return r.supplier.name || r.supplierName || '—'
}

function invoiceNumberOf(r: PurchaseReturn): string {
  if (!r.purchase) return r.invoiceNumber || '—'
  if (typeof r.purchase === 'string') return r.invoiceNumber || '—'
  return r.purchase.invoiceNumber || r.invoiceNumber || '—'
}

function num(v: string | number): number {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : 0
}

// ---------- Pills ----------
function StatusPill({ status }: { status: ReturnStatus }) {
  const tone =
    status === 'completed'
      ? { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Completed' }
      : { bg: 'bg-rose-50', text: 'text-rose-700', label: 'Cancelled' }
  return (
    <View className={`px-2 py-1 rounded-full ${tone.bg}`}>
      <Text className={`text-[10px] font-bold ${tone.text}`}>{tone.label}</Text>
    </View>
  )
}

function RefundPill({ method }: { method: RefundMethod }) {
  const tone =
    method === 'cash'
      ? { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Cash Refund' }
      : { bg: 'bg-blue-50', text: 'text-blue-700', label: 'Credit Note' }
  return (
    <View className={`px-2 py-1 rounded-full ${tone.bg}`}>
      <Text className={`text-[10px] font-bold ${tone.text}`}>{tone.label}</Text>
    </View>
  )
}

// ---------- Return Card ----------
function ReturnCard({ item, onPress }: { item: PurchaseReturn; onPress: () => void }) {
  const isCancelled = item.status === 'cancelled'
  return (
    <TouchableOpacity
      className={`bg-white rounded-2xl border p-3 mb-2 ${
        isCancelled ? 'border-rose-100 opacity-70' : 'border-gray-100'
      }`}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View className="flex-row items-start justify-between mb-2">
        <View className="flex-row items-center flex-1">
          <View className="w-11 h-11 rounded-xl items-center justify-center mr-3 bg-orange-50">
            <Ionicons name="return-up-back-outline" size={22} color="#F97316" />
          </View>
          <View className="flex-1">
            <Text className="text-[14px] font-semibold text-gray-900" numberOfLines={1}>
              {item.returnNumber}
            </Text>
            <Text className="text-[11px] text-gray-500 mt-0.5" numberOfLines={1}>
              {supplierNameOf(item)} · {formatDate(item.createdAt)}
            </Text>
            <Text className="text-[10px] text-gray-400 mt-0.5">
              Invoice: {invoiceNumberOf(item)}
            </Text>
          </View>
        </View>
        <View className="items-end">
          <Text className="text-[15px] font-bold text-gray-900">
            {formatPKR(item.totalReturnAmount)}
          </Text>
          <Text className="text-[11px] text-gray-400 mt-0.5">
            {item.items?.length || 0} item{item.items?.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-2 flex-wrap">
        <StatusPill status={item.status} />
        <RefundPill method={item.refundMethod} />
        {item.creditAdjustment > 0 && (
          <Text className="text-[10px] text-gray-500">
            Credit {formatPKR(item.creditAdjustment)}
          </Text>
        )}
        {item.cashRefundReceived > 0 && (
          <Text className="text-[10px] text-emerald-600 font-semibold">
            Cash {formatPKR(item.cashRefundReceived)}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  )
}

// ---------- Search Bar ----------
function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search…',
}: {
  value: string
  onChangeText: (v: string) => void
  placeholder?: string
}) {
  return (
    <View className="flex-row items-center bg-white border border-gray-200 rounded-xl px-[14px] h-[48px] gap-[10px]">
      <Ionicons name="search-outline" size={18} color="#9CA3AF" />
      <TextInput
        className="flex-1 text-[15px] text-gray-900 py-0"
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        value={value}
        onChangeText={onChangeText}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {value.length > 0 && (
        <TouchableOpacity onPress={() => onChangeText('')}>
          <Ionicons name="close-circle" size={18} color="#9CA3AF" />
        </TouchableOpacity>
      )}
    </View>
  )
}

// ---------- Filter Chips ----------
function FilterChips({
  options,
  value,
  onChange,
  allLabel,
}: {
  options: { key: string; label: string }[]
  value: string
  onChange: (k: string) => void
  allLabel: string
}) {
  const all = [{ key: 'all', label: allLabel }, ...options]
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingRight: 8 }}
    >
      {all.map((opt) => {
        const isActive = opt.key === value
        return (
          <TouchableOpacity
            key={opt.key}
            onPress={() => onChange(opt.key)}
            activeOpacity={0.7}
            className={`px-3.5 h-9 rounded-full mr-2 items-center justify-center ${
              isActive ? 'bg-orange-500' : 'bg-white border border-gray-200'
            }`}
          >
            <Text
              className={`text-[12px] font-semibold ${isActive ? 'text-white' : 'text-gray-700'}`}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        )
      })}
    </ScrollView>
  )
}

// ---------- Info Row ----------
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
// CREATE RETURN MODAL  (fixed selection state)
// ================================================================
function CreateReturnModal({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean
  onClose: () => void
  onCreated: () => void
}) {
  const [purchaseId, setPurchaseId] = useState<string | null>(null)
  const [purchasePickerOpen, setPurchasePickerOpen] = useState(false)

  const { data: purchasesData } = useGetPurchasesQuery(
    { status: 'completed', limit: 50 },
    { skip: !visible }
  )
  const purchases = purchasesData?.purchases || []

  const { data: returnableData, isFetching: loadingReturnable } = useGetReturnsByPurchaseQuery(
    purchaseId!,
    { skip: !purchaseId }
  )

  const [itemEdits, setItemEdits] = useState<Record<string, DraftItemState>>({})
  const [reason, setReason] = useState('')
  const [notes, setNotes] = useState('')
  const [refundMethod, setRefundMethod] = useState<RefundMethod>('credit_note')
  const [restock, setRestock] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [createReturn, { isLoading: submitting }] = useCreatePurchaseReturnMutation()

  const draftItems = useMemo(() => {
    const list = returnableData?.returnableItems || []
    return list.map((ri: any) => {
      const edit = itemEdits[ri.product]
      // Selection is EXPLICIT — independent of the qty value.
      const selected = !!edit?.selected
      // Qty is preserved even when unselected so re-checking restores it.
      const quantity = edit?.quantity ?? ''
      const qtyNum = num(quantity)
      return {
        key: ri.product,
        product: ri.product,
        name: ri.name,
        sku: ri.sku || '',
        purchasedQty: ri.purchasedQuantity,
        returnedQty: ri.returnedQuantity,
        availableToReturn: ri.availableToReturn,
        price: ri.price,
        quantity,
        selected,
        lineTotal: qtyNum * ri.price,
      }
    })
  }, [returnableData, itemEdits])

  const resetForm = () => {
    setPurchaseId(null)
    setPurchasePickerOpen(false)
    setItemEdits({})
    setReason('')
    setNotes('')
    setRefundMethod('credit_note')
    setRestock(false)
    setErrors({})
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const selectedItems = draftItems.filter((it) => it.selected)
  const totalReturnAmount = selectedItems.reduce((sum, it) => sum + it.lineTotal, 0)

  const toggleItem = (productId: string) => {
    setItemEdits((prev) => {
      const prevEdit = prev[productId]
      const wasSelected = !!prevEdit?.selected
      // On first check, seed qty with '1' if empty. On uncheck, keep the qty.
      const quantity = prevEdit?.quantity ?? ''
      return {
        ...prev,
        [productId]: {
          selected: !wasSelected,
          quantity: !wasSelected && quantity === '' ? '1' : quantity,
        },
      }
    })
    // Clear any qty error for this row since the user is interacting again.
    setErrors((prev) => {
      const next = { ...prev }
      Object.keys(next)
        .filter((k) => k.startsWith(`item-${productId}-`))
        .forEach((k) => delete next[k])
      return next
    })
  }

  const setItemQty = (productId: string, qty: string) => {
    const cleaned = qty.replace(/[^0-9]/g, '')
    setItemEdits((prev) => {
      const prevEdit = prev[productId]
      return {
        ...prev,
        [productId]: {
          // Typing in the qty field implies intent to include the row.
          selected: prevEdit?.selected ?? true,
          quantity: cleaned,
        },
      }
    })
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!purchaseId) next.purchase = 'Select a purchase'
    if (selectedItems.length === 0) next.items = 'Select at least one item'

    draftItems.forEach((it, idx) => {
      if (!it.selected) return
      const qty = num(it.quantity)
      if (qty <= 0) next[`item-${idx}-qty`] = 'Qty > 0'
      else if (qty > it.availableToReturn) next[`item-${idx}-qty`] = `Max ${it.availableToReturn}`
    })

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async () => {
    if (!validate() || !purchaseId) return

    try {
      await createReturn({
        purchaseId,
        items: selectedItems.map((it) => ({
          product: it.product,
          quantity: num(it.quantity),
        })),
        reason,
        notes,
        refundMethod,
        restock,
      }).unwrap()

      Alert.alert('Success', 'Purchase return created')
      onCreated()
      handleClose()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to create return')
    }
  }

  const pickedPurchase = purchases.find((p: any) => p._id === purchaseId)

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View className="flex-1 bg-black/40 justify-end">
        <View className="bg-white rounded-t-3xl" style={{ maxHeight: '95%' }}>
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
            <Text className="text-[16px] font-bold text-gray-900">New Purchase Return</Text>
            <View className="w-9" />
          </View>

          <KeyboardAwareScrollView
            enableOnAndroid
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          >
            <Text className="text-[12px] font-bold text-gray-500 uppercase tracking-wider mb-2">
              Purchase *
            </Text>
            <TouchableOpacity
              className={`flex-row items-center justify-between bg-gray-50 border rounded-xl px-4 h-[52px] mb-1 ${
                errors.purchase ? 'border-red-300' : 'border-gray-200'
              }`}
              onPress={() => setPurchasePickerOpen((s) => !s)}
            >
              <Text
                className={`text-[14px] ${pickedPurchase ? 'text-gray-900' : 'text-gray-400'}`}
                numberOfLines={1}
              >
                {pickedPurchase
                  ? `${pickedPurchase.invoiceNumber} · ${pickedPurchase.supplierName || ''}`
                  : 'Select a purchase'}
              </Text>
              <Ionicons
                name={purchasePickerOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color="#9CA3AF"
              />
            </TouchableOpacity>
            {errors.purchase && (
              <Text className="text-[11px] text-red-500 mb-2">{errors.purchase}</Text>
            )}

            {purchasePickerOpen && (
              <View className="bg-white border border-gray-200 rounded-xl mb-4 overflow-hidden">
                {purchases.length === 0 ? (
                  <View className="px-4 py-3">
                    <Text className="text-[13px] text-gray-500">No completed purchases found.</Text>
                  </View>
                ) : (
                  <ScrollView style={{ maxHeight: 240 }}>
                    {purchases.map((p: any, i: number) => {
                      const sel = p._id === purchaseId
                      return (
                        <TouchableOpacity
                          key={p._id}
                          className={`px-4 py-3 ${
                            i !== purchases.length - 1 ? 'border-b border-gray-100' : ''
                          } ${sel ? 'bg-orange-50' : ''}`}
                          onPress={() => {
                            setPurchaseId(p._id)
                            setPurchasePickerOpen(false)
                            setItemEdits({})
                            setErrors((prev) => {
                              const n = { ...prev }
                              delete n.purchase
                              return n
                            })
                          }}
                        >
                          <Text
                            className={`text-[14px] ${
                              sel ? 'text-orange-600 font-semibold' : 'text-gray-900'
                            }`}
                          >
                            {p.invoiceNumber}
                          </Text>
                          <Text className="text-[11px] text-gray-500 mt-0.5">
                            {p.supplierName || '—'} · {formatPKR(p.grandTotal)}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </ScrollView>
                )}
              </View>
            )}

            {purchaseId && (
              <>
                <Text className="text-[12px] font-bold text-gray-500 uppercase tracking-wider mb-2 mt-2">
                  Select Items *
                </Text>

                {loadingReturnable ? (
                  <View className="py-10 items-center">
                    <ActivityIndicator color="#F97316" />
                    <Text className="text-[12px] text-gray-500 mt-2">
                      Loading returnable items…
                    </Text>
                  </View>
                ) : draftItems.length === 0 ? (
                  <View className="bg-gray-50 rounded-xl p-4">
                    <Text className="text-[13px] text-gray-500">
                      No returnable items on this purchase.
                    </Text>
                  </View>
                ) : (
                  draftItems.map((it, idx) => {
                    const disabled = it.availableToReturn <= 0
                    return (
                      <View
                        key={it.key}
                        className={`bg-gray-50 rounded-2xl border border-gray-200 p-3 mb-2 ${
                          disabled ? 'opacity-50' : ''
                        }`}
                      >
                        <TouchableOpacity
                          className="flex-row items-center"
                          onPress={() => !disabled && toggleItem(it.product)}
                          activeOpacity={0.7}
                          disabled={disabled}
                        >
                          <View
                            className={`w-6 h-6 rounded-md border-2 items-center justify-center mr-3 ${
                              it.selected
                                ? 'bg-orange-500 border-orange-500'
                                : 'border-gray-300 bg-white'
                            }`}
                          >
                            {it.selected && <Ionicons name="checkmark" size={14} color="#FFF" />}
                          </View>

                          <View className="flex-1">
                            <Text
                              className="text-[13px] font-semibold text-gray-900"
                              numberOfLines={1}
                            >
                              {it.name}
                            </Text>
                            <Text className="text-[11px] text-gray-500 mt-0.5">
                              Bought {it.purchasedQty} · Already returned {it.returnedQty} ·
                              Available {it.availableToReturn}
                            </Text>
                          </View>

                          <Text className="text-[12px] font-bold text-gray-900 ml-2">
                            {formatPKR(it.price)}
                          </Text>
                        </TouchableOpacity>

                        {it.selected && (
                          <View className="flex-row items-center mt-3">
                            <Text className="text-[11px] text-gray-500 mr-2">Return Qty</Text>
                            <TextInput
                              className={`w-20 bg-white border rounded-lg px-2.5 py-1.5 text-[13px] text-gray-900 ${
                                errors[`item-${idx}-qty`] ? 'border-red-300' : 'border-gray-200'
                              }`}
                              keyboardType="number-pad"
                              value={it.quantity}
                              onChangeText={(t) => setItemQty(it.product, t)}
                            />
                            {errors[`item-${idx}-qty`] && (
                              <Text className="text-[11px] text-red-500 ml-2">
                                {errors[`item-${idx}-qty`]}
                              </Text>
                            )}
                            <View className="flex-1 items-end">
                              <Text className="text-[11px] text-gray-500">
                                Line:{' '}
                                <Text className="font-bold text-gray-900">
                                  {formatPKR(it.lineTotal)}
                                </Text>
                              </Text>
                            </View>
                          </View>
                        )}
                      </View>
                    )
                  })
                )}
              </>
            )}

            {purchaseId && selectedItems.length > 0 && (
              <>
                <Text className="text-[12px] font-bold text-gray-500 uppercase tracking-wider mb-2 mt-4">
                  Refund Method
                </Text>
                <View className="flex-row gap-2 mb-4">
                  {(['credit_note', 'cash'] as const).map((m) => {
                    const active = refundMethod === m
                    return (
                      <TouchableOpacity
                        key={m}
                        onPress={() => setRefundMethod(m)}
                        className={`flex-1 h-11 rounded-xl items-center justify-center border ${
                          active ? 'bg-orange-500 border-orange-500' : 'bg-white border-gray-200'
                        }`}
                      >
                        <Text
                          className={`text-[12px] font-bold ${
                            active ? 'text-white' : 'text-gray-700'
                          }`}
                        >
                          {m === 'credit_note' ? 'Credit Note' : 'Cash Refund'}
                        </Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>
              </>
            )}

            {purchaseId && selectedItems.length > 0 && (
              <TouchableOpacity
                className="flex-row items-center bg-gray-50 rounded-xl border border-gray-200 p-3 mb-4"
                onPress={() => setRestock((v) => !v)}
                activeOpacity={0.7}
              >
                <View
                  className={`w-6 h-6 rounded-md border-2 items-center justify-center mr-3 ${
                    restock ? 'bg-orange-500 border-orange-500' : 'border-gray-300 bg-white'
                  }`}
                >
                  {restock && <Ionicons name="checkmark" size={14} color="#FFF" />}
                </View>
                <View className="flex-1">
                  <Text className="text-[13px] font-semibold text-gray-900">Restock items</Text>
                  <Text className="text-[11px] text-gray-500 mt-0.5">
                    Enable if goods went back into inventory
                  </Text>
                </View>
              </TouchableOpacity>
            )}

            {purchaseId && (
              <>
                <Text className="text-[10px] text-gray-500 mb-1 ml-1">Reason</Text>
                <TextInput
                  className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-[13px] text-gray-900 mb-3"
                  placeholder="e.g. damaged, wrong item"
                  placeholderTextColor="#9CA3AF"
                  value={reason}
                  onChangeText={setReason}
                />

                <Text className="text-[10px] text-gray-500 mb-1 ml-1">Notes</Text>
                <TextInput
                  className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-[13px] text-gray-900 mb-4"
                  placeholder="Optional"
                  placeholderTextColor="#9CA3AF"
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                />
              </>
            )}

            {purchaseId && selectedItems.length > 0 && (
              <View className="bg-orange-50 rounded-2xl p-4 mb-4">
                <View className="flex-row justify-between mb-1">
                  <Text className="text-[12px] text-gray-600">Items selected</Text>
                  <Text className="text-[12px] font-semibold text-gray-900">
                    {selectedItems.length}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-[13px] font-bold text-gray-900">Total Return</Text>
                  <Text className="text-[14px] font-bold text-orange-600">
                    {formatPKR(totalReturnAmount)}
                  </Text>
                </View>
              </View>
            )}

            <TouchableOpacity
              className={`flex-row items-center justify-center h-14 rounded-[14px] gap-2 ${
                submitting || !purchaseId || selectedItems.length === 0
                  ? 'bg-orange-300'
                  : 'bg-orange-500'
              }`}
              onPress={handleSubmit}
              disabled={submitting || !purchaseId || selectedItems.length === 0}
            >
              {submitting ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Text className="text-white text-base font-semibold">Create Return</Text>
                  <Ionicons name="checkmark-outline" size={18} color="#FFFFFF" />
                </>
              )}
            </TouchableOpacity>
          </KeyboardAwareScrollView>
        </View>
      </View>
    </Modal>
  )
}

// ================================================================
// MAIN SCREEN
// ================================================================
export default function PurchaseReturnsScreen() {
  const [mode, setMode] = useState<ScreenMode>('list')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ReturnStatus>('all')
  const [refundFilter, setRefundFilter] = useState<'all' | RefundMethod>('all')

  // Cancel-return modal state
  const [cancelModal, setCancelModal] = useState<{
    open: boolean
    id: string
    returnNumber: string
  }>({ open: false, id: '', returnNumber: '' })
  const [cancelReason, setCancelReason] = useState('')

  const {
    data: returnsData,
    isLoading,
    isFetching,
    refetch,
  } = useGetPurchaseReturnsQuery({
    status: statusFilter !== 'all' ? statusFilter : undefined,
    refundMethod: refundFilter !== 'all' ? refundFilter : undefined,
    limit: 50,
  })

  const { data: searchData, isFetching: searching } = useSearchPurchaseReturnsQuery(query, {
    skip: query.trim().length === 0,
  })

  const returns: PurchaseReturn[] = useMemo(() => {
    if (query.trim()) return searchData?.returns || []
    return returnsData?.returns || []
  }, [query, searchData, returnsData])

  const { data: singleData } = useGetPurchaseReturnQuery(selectedId!, {
    skip: !selectedId,
  })

  const selectedReturn: PurchaseReturn | null = useMemo(() => {
    if (query.trim()) {
      return returns.find((r) => r._id === selectedId) ?? null
    }
    return singleData?.purchaseReturn ?? returns.find((r) => r._id === selectedId) ?? null
  }, [singleData, returns, selectedId, query])

  const [cancelReturn, { isLoading: cancelling }] = useCancelPurchaseReturnMutation()

  // ---------- Cancel handlers ----------
  const promptCancel = (id: string, returnNumber: string) => {
    setCancelReason('')
    setCancelModal({ open: true, id, returnNumber })
  }

  const confirmCancel = async () => {
    const { id } = cancelModal
    if (!id) return
    try {
      await cancelReturn({ id, reason: cancelReason || '' }).unwrap()
      setCancelModal({ open: false, id: '', returnNumber: '' })
      setCancelReason('')
      Alert.alert('Success', 'Return cancelled')
      refetch()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to cancel return')
    }
  }

  const closeCancelModal = () => {
    setCancelModal({ open: false, id: '', returnNumber: '' })
    setCancelReason('')
  }

  // ---------- Cancel Return Modal (shared between views) ----------
  const cancelReturnModal = (
    <Modal
      visible={cancelModal.open}
      animationType="slide"
      transparent
      onRequestClose={closeCancelModal}
    >
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-3xl p-5" style={{ maxHeight: '80%' }}>
          <View className="items-center pb-3">
            <View className="w-10 h-1 rounded-full bg-gray-300" />
          </View>

          <View className="flex-row items-center mb-4">
            <View className="w-10 h-10 rounded-full bg-rose-50 items-center justify-center mr-3">
              <Ionicons name="close-circle-outline" size={20} color="#F43F5E" />
            </View>
            <View className="flex-1">
              <Text className="text-[16px] font-bold text-gray-900">Cancel Return</Text>
              <Text className="text-[11px] text-gray-500 mt-0.5" numberOfLines={1}>
                {cancelModal.returnNumber}
              </Text>
            </View>
            <TouchableOpacity
              onPress={closeCancelModal}
              className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
            >
              <Ionicons name="close" size={18} color="#111827" />
            </TouchableOpacity>
          </View>

          <Text className="text-[12px] font-semibold text-gray-700 mb-2">Reason (optional)</Text>
          <TextInput
            className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[14px] text-gray-900 mb-2"
            placeholder="e.g. Duplicate return, wrong entry"
            placeholderTextColor="#9CA3AF"
            value={cancelReason}
            onChangeText={setCancelReason}
            multiline
            numberOfLines={3}
            style={{ minHeight: 80, textAlignVertical: 'top' }}
          />

          <View className="bg-rose-50 border border-rose-100 rounded-xl px-4 py-3 mb-4 mt-3">
            <Text className="text-[12px] text-rose-700">
              Stock will be re-deducted and the supplier&apos;s balance will be restored. This
              action cannot be undone.
            </Text>
          </View>

          <View className="flex-row gap-3">
            <TouchableOpacity
              className="flex-1 items-center justify-center rounded-2xl bg-gray-100 py-4"
              onPress={closeCancelModal}
              disabled={cancelling}
            >
              <Text className="text-gray-700 text-[14px] font-semibold">Keep Return</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className={`flex-[2] flex-row items-center justify-center rounded-2xl gap-2 py-4 ${
                cancelling ? 'bg-rose-300' : 'bg-rose-500'
              }`}
              onPress={confirmCancel}
              disabled={cancelling}
            >
              {cancelling ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="close-circle" size={18} color="#FFFFFF" />
                  <Text className="text-white text-[14px] font-bold">Cancel Return</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#F97316" />
        <Text className="text-gray-500 mt-3 text-[13px]">Loading purchase returns…</Text>
      </SafeAreaView>
    )
  }

  // ================================================================
  // DETAILS
  // ================================================================
  if (mode === 'details' && selectedReturn) {
    const r = selectedReturn
    const isCancelled = r.status === 'cancelled'

    return (
      <>
        <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
          <View className="flex-row items-center justify-between px-5 py-3 bg-white border-b border-gray-100">
            <TouchableOpacity
              className="w-10 h-10 rounded-full items-center justify-center bg-gray-100"
              onPress={() => {
                setMode('list')
                setSelectedId(null)
              }}
            >
              <Ionicons name="arrow-back" size={22} color="#111827" />
            </TouchableOpacity>
            <Text className="text-[16px] font-bold text-gray-900">Return Details</Text>
            <View className="w-10" />
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
            <View className="items-center mb-6">
              <View className="w-20 h-20 rounded-2xl bg-orange-50 items-center justify-center mb-3">
                <Ionicons name="return-up-back-outline" size={36} color="#F97316" />
              </View>
              <Text className="text-[20px] font-bold text-gray-900 text-center">
                {r.returnNumber}
              </Text>
              <Text className="text-[12px] text-gray-500 mt-1">{formatDate(r.createdAt)}</Text>
              <View className="flex-row items-center gap-2 mt-2">
                <StatusPill status={r.status} />
                <RefundPill method={r.refundMethod} />
              </View>
            </View>

            <View className="flex-row gap-3 mb-4">
              <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-4">
                <Text className="text-[11px] font-medium text-gray-500 mb-1">Total Return</Text>
                <Text className="text-[18px] font-bold text-gray-900">
                  {formatPKR(r.totalReturnAmount)}
                </Text>
              </View>
              <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-4">
                <Text className="text-[11px] font-medium text-gray-500 mb-1">Credit Applied</Text>
                <Text className="text-[18px] font-bold text-blue-600">
                  {formatPKR(r.creditAdjustment)}
                </Text>
              </View>
            </View>

            {r.cashRefundReceived > 0 && (
              <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[13px] text-gray-600">Cash Refund Received</Text>
                  <Text className="text-[15px] font-bold text-emerald-600">
                    {formatPKR(r.cashRefundReceived)}
                  </Text>
                </View>
              </View>
            )}

            <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
              <Text className="text-[13px] font-bold text-gray-900 mb-3">Reference</Text>
              <InfoRow icon="document-text-outline" label="Invoice #" value={invoiceNumberOf(r)} />
              <InfoRow icon="person-outline" label="Supplier" value={supplierNameOf(r)} />
              <InfoRow icon="phone-portrait-outline" label="Phone" value={r.supplierPhone || '—'} />
              <InfoRow
                icon="cube-outline"
                label="Restocked"
                value={r.restock ? 'Yes' : 'No'}
                isLast
              />
            </View>

            <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
              <Text className="text-[13px] font-bold text-gray-900 mb-3">
                Items ({r.items.length})
              </Text>
              {r.items.map((it, idx) => (
                <View
                  key={idx}
                  className={`py-3 ${idx !== r.items.length - 1 ? 'border-b border-gray-100' : ''}`}
                >
                  <View className="flex-row items-center justify-between mb-1">
                    <Text
                      className="text-[13px] font-semibold text-gray-900 flex-1"
                      numberOfLines={1}
                    >
                      {it.name}
                    </Text>
                    <Text className="text-[13px] font-bold text-gray-900 ml-2">
                      {formatPKR(it.subtotal)}
                    </Text>
                  </View>
                  <Text className="text-[11px] text-gray-500">
                    {it.quantity} × {formatPKR(it.price)}
                    {it.sku ? `  ·  ${it.sku}` : ''}
                  </Text>
                </View>
              ))}
            </View>

            {(r.reason || r.notes) && (
              <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
                <Text className="text-[13px] font-bold text-gray-900 mb-2">
                  {r.reason ? 'Reason' : 'Notes'}
                </Text>
                {r.reason ? (
                  <Text className="text-[13px] text-gray-700 leading-5 mb-2">{r.reason}</Text>
                ) : null}
                {r.notes ? (
                  <Text className="text-[13px] text-gray-600 leading-5">{r.notes}</Text>
                ) : null}
              </View>
            )}

            {!isCancelled && (
              <TouchableOpacity
                className={`flex-row items-center justify-center h-14 rounded-[14px] gap-2 mt-2 border ${
                  cancelling ? 'bg-rose-100 border-rose-200' : 'bg-rose-50 border-rose-100'
                }`}
                onPress={() => promptCancel(r._id, r.returnNumber)}
                disabled={cancelling}
              >
                {cancelling ? (
                  <ActivityIndicator size="small" color="#F43F5E" />
                ) : (
                  <>
                    <Ionicons name="close-circle-outline" size={18} color="#F43F5E" />
                    <Text className="text-rose-600 text-base font-semibold">Cancel Return</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </ScrollView>
        </SafeAreaView>
        {cancelReturnModal}
      </>
    )
  }

  // ================================================================
  // LIST
  // ================================================================
  const statusOptions: { key: ReturnStatus; label: string }[] = [
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ]

  const refundOptions: { key: RefundMethod; label: string }[] = [
    { key: 'credit_note', label: 'Credit Note' },
    { key: 'cash', label: 'Cash Refund' },
  ]

  const totalReturned = returns
    .filter((r) => r.status === 'completed')
    .reduce((sum, r) => sum + (r.totalReturnAmount || 0), 0)

  return (
    <>
      <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
        <View className="px-5 pt-4 pb-3 bg-white">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-1">
              <Text className="text-[24px] font-bold text-gray-900">Purchase Returns</Text>
              <View className="flex-row items-center mt-1">
                <Text className="text-[12px] text-gray-500">{returns.length} total</Text>
                {totalReturned > 0 && (
                  <>
                    <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
                    <View className="flex-row items-center bg-orange-50 px-2 py-0.5 rounded-full">
                      <Ionicons name="return-up-back" size={10} color="#F97316" />
                      <Text className="text-[11px] font-semibold text-orange-700 ml-1">
                        {formatPKR(totalReturned)} returned
                      </Text>
                    </View>
                  </>
                )}
              </View>
            </View>

            <TouchableOpacity
              className="flex-row items-center bg-orange-500 pl-3 pr-4 h-11 rounded-full"
              onPress={() => setMode('add')}
            >
              <View className="w-7 h-7 rounded-full bg-white/20 items-center justify-center mr-2">
                <Ionicons name="add" size={18} color="#FFFFFF" />
              </View>
              <Text className="text-white text-[13px] font-bold">New Return</Text>
            </TouchableOpacity>
          </View>

          <View className="mb-3">
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="Search by return, invoice, supplier"
            />
          </View>

          <View className="mb-2">
            <FilterChips
              options={statusOptions}
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as any)}
              allLabel="All Status"
            />
          </View>

          <FilterChips
            options={refundOptions}
            value={refundFilter}
            onChange={(v) => setRefundFilter(v as any)}
            allLabel="All Refund Types"
          />
        </View>

        <View className="flex-row items-center justify-between px-5 pt-4 pb-2">
          <Text className="text-[12px] text-gray-500">
            {returns.length} result{returns.length !== 1 ? 's' : ''}
          </Text>
        </View>

        <FlatList<PurchaseReturn>
          data={returns}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
          refreshControl={
            <RefreshControl refreshing={isFetching || searching} onRefresh={refetch} />
          }
          renderItem={({ item }) => (
            <ReturnCard
              item={item}
              onPress={() => {
                setSelectedId(item._id)
                setMode('details')
              }}
            />
          )}
          ListEmptyComponent={
            <View className="items-center justify-center py-16">
              <View className="w-14 h-14 rounded-2xl bg-gray-100 items-center justify-center mb-3">
                <Ionicons name="return-up-back-outline" size={24} color="#9CA3AF" />
              </View>
              <Text className="text-[14px] font-semibold text-gray-900">No purchase returns</Text>
              <Text className="text-[12px] text-gray-500 mt-1">
                Returns you record will show up here
              </Text>
            </View>
          }
        />

        <CreateReturnModal
          visible={mode === 'add'}
          onClose={() => setMode('list')}
          onCreated={() => refetch()}
        />
      </SafeAreaView>
      {cancelReturnModal}
    </>
  )
}
