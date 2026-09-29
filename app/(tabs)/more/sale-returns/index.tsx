// screens/SaleReturnsScreen.tsx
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
  useGetSaleReturnsQuery,
  useSearchSaleReturnsQuery,
  useGetReturnsBySaleQuery,
  useGetSaleReturnQuery,
  useCreateSaleReturnMutation,
  useCancelSaleReturnMutation,
} from '../../../../store/api/saleReturnApi'

import { useGetSalesQuery } from '../../../../store/api/saleApi'

// ---------- Theme: Dark Slate ----------
const THEME = {
  primary: '#334155',
  primaryDark: '#1E293B',
  primaryMid: '#475569',
  primaryTint: '#F1F5F9',
  primarySoft: '#E2E8F0',
}

// ---------- Types ----------
type ReturnStatus = 'completed' | 'cancelled'
type RefundMethod = 'cash' | 'credit_note'

type CustomerRef = {
  _id: string
  name: string
  phone?: string
  email?: string
  address?: string
}

type SaleRef = {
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

type SaleReturn = {
  _id: string
  returnNumber: string
  sale: SaleRef | string
  invoiceNumber: string
  customer: CustomerRef | string | null
  customerName: string
  customerPhone?: string
  items: ReturnItem[]
  totalReturnAmount: number
  refundAmount: number
  creditAdjustment: number
  refundMethod: RefundMethod
  reason?: string
  notes?: string
  restock: boolean
  status: ReturnStatus
  performedBy?: { username?: string } | string
  createdAt: string
}

type ScreenMode = 'list' | 'details' | 'add'

type DraftItem = {
  key: string
  product: string
  name: string
  sku: string
  soldQuantity: number
  returnedQuantity: number
  availableToReturn: number
  price: number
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

function supplierNameOf(r: SaleReturn): string {
  if (!r.customer) return r.customerName || '—'
  if (typeof r.customer === 'string') return r.customerName || '—'
  return r.customer.name || r.customerName || '—'
}

function invoiceNumberOf(r: SaleReturn): string {
  if (!r.sale) return r.invoiceNumber || '—'
  if (typeof r.sale === 'string') return r.invoiceNumber || '—'
  return r.sale.invoiceNumber || r.invoiceNumber || '—'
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
function ReturnCard({ item, onPress }: { item: SaleReturn; onPress: () => void }) {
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
          <View
            className="w-11 h-11 rounded-xl items-center justify-center mr-3"
            style={{ backgroundColor: THEME.primaryTint }}
          >
            <Ionicons name="return-up-back-outline" size={22} color={THEME.primaryMid} />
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
        {item.refundAmount > 0 && (
          <Text className="text-[10px] text-emerald-600 font-semibold">
            Refund {formatPKR(item.refundAmount)}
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
              isActive ? 'bg-slate-800' : 'bg-white border border-gray-200'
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

function CreateReturnModal({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean
  onClose: () => void
  onCreated: () => void
}) {
  const [saleId, setSaleId] = useState<string | null>(null)
  const [salePickerOpen, setSalePickerOpen] = useState(false)

  const { data: salesData } = useGetSalesQuery(
    { status: 'completed', limit: 50 },
    { skip: !visible }
  )
  const sales = salesData?.sales || []

  const { data: returnableData, isFetching: loadingReturnable } = useGetReturnsBySaleQuery(
    saleId!,
    { skip: !saleId }
  )

  const [draftItems, setDraftItems] = useState<DraftItem[]>([])
  const [reason, setReason] = useState('')
  const [notes, setNotes] = useState('')
  const [refundMethod, setRefundMethod] = useState<RefundMethod>('cash')
  const [restock, setRestock] = useState(true)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [createReturn, { isLoading: submitting }] = useCreateSaleReturnMutation()

  // ---------- Merged list of returnable items + current draft qty ----------
  // NOTE: an entry is considered "picked" if it exists in draftItems,
  //       regardless of whether its quantity string is currently empty.
  const displayItems: DraftItem[] = useMemo(() => {
    const list = returnableData?.returnableItems || []
    return list.map((ri: any) => {
      const draft = draftItems.find((d) => d.product === ri.product)
      return {
        key: ri.product,
        product: ri.product,
        name: ri.name,
        sku: ri.sku || '',
        soldQuantity: ri.soldQuantity,
        returnedQuantity: ri.returnedQuantity,
        availableToReturn: ri.availableToReturn,
        price: ri.price,
        // Preserve whatever the user typed, including ''
        quantity: draft ? draft.quantity : '',
      }
    })
  }, [returnableData, draftItems])

  const resetForm = () => {
    setSaleId(null)
    setSalePickerOpen(false)
    setDraftItems([])
    setReason('')
    setNotes('')
    setRefundMethod('cash')
    setRestock(true)
    setErrors({})
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  // ---- Picked = present in draftItems with qty > 0 (for submit math) ----
  const selectedItems = displayItems.filter((it) => num(it.quantity) > 0)
  const totalReturnAmount = selectedItems.reduce((sum, it) => sum + num(it.quantity) * it.price, 0)

  // ---- "Picked" for UI = present in draftItems at all ----
  const isPicked = (productId: string) => draftItems.some((d) => d.product === productId)

  const toggleItem = (productId: string, max: number) => {
    setDraftItems((prev) => {
      const picked = prev.some((p) => p.product === productId)
      if (picked) {
        // Un-pick: remove entirely
        return prev.filter((p) => p.product !== productId)
      }
      // Pick: add with a sensible default (1, or max if max is 1)
      const initial = max >= 1 ? '1' : '0'
      return [...prev, { key: productId, product: productId, quantity: initial } as any]
    })
  }

  const setItemQty = (productId: string, qty: string) => {
    // Allow '' so the user can clear the field mid-typing
    const cleaned = qty.replace(/[^0-9]/g, '')
    setDraftItems((prev) => {
      const exists = prev.some((p) => p.product === productId)
      if (!exists) {
        // Shouldn't happen, but guard anyway
        return [...prev, { key: productId, product: productId, quantity: cleaned } as any]
      }
      return prev.map((p) => (p.product === productId ? { ...p, quantity: cleaned } : p))
    })
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!saleId) next.sale = 'Select a sale'
    if (selectedItems.length === 0) next.items = 'Select at least one item'

    displayItems.forEach((it, idx) => {
      if (!isPicked(it.product)) return
      const qty = num(it.quantity)
      if (qty <= 0) {
        next[`item-${idx}-qty`] = 'Qty required'
        return
      }
      if (qty > it.availableToReturn) next[`item-${idx}-qty`] = `Max ${it.availableToReturn}`
    })

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async () => {
    if (!validate() || !saleId) return

    try {
      await createReturn({
        saleId,
        items: selectedItems.map((it) => ({
          product: it.product,
          quantity: num(it.quantity),
        })),
        reason,
        notes,
        refundMethod,
        restock,
      }).unwrap()

      Alert.alert('Success', 'Sale return created')
      onCreated()
      handleClose()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to create return')
    }
  }

  const pickedSale = sales.find((s: any) => s._id === saleId)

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
            <Text className="text-[16px] font-bold text-gray-900">New Sale Return</Text>
            <View className="w-9" />
          </View>

          <KeyboardAwareScrollView
            enableOnAndroid
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          >
            <Text className="text-[12px] font-bold text-gray-500 uppercase tracking-wider mb-2">
              Sale *
            </Text>
            <TouchableOpacity
              className={`flex-row items-center justify-between bg-gray-50 border rounded-xl px-4 h-[52px] mb-1 ${
                errors.sale ? 'border-red-300' : 'border-gray-200'
              }`}
              onPress={() => setSalePickerOpen((s) => !s)}
            >
              <Text
                className={`text-[14px] ${pickedSale ? 'text-gray-900' : 'text-gray-400'}`}
                numberOfLines={1}
              >
                {pickedSale
                  ? `${pickedSale.invoiceNumber} · ${pickedSale.customerName || ''}`
                  : 'Select a sale'}
              </Text>
              <Ionicons
                name={salePickerOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color="#9CA3AF"
              />
            </TouchableOpacity>
            {errors.sale && <Text className="text-[11px] text-red-500 mb-2">{errors.sale}</Text>}

            {salePickerOpen && (
              <View className="bg-white border border-gray-200 rounded-xl mb-4 overflow-hidden">
                {sales.length === 0 ? (
                  <View className="px-4 py-3">
                    <Text className="text-[13px] text-gray-500">No completed sales found.</Text>
                  </View>
                ) : (
                  <ScrollView style={{ maxHeight: 240 }}>
                    {sales.map((s: any, i: number) => {
                      const sel = s._id === saleId
                      return (
                        <TouchableOpacity
                          key={s._id}
                          className={`px-4 py-3 ${
                            i !== sales.length - 1 ? 'border-b border-gray-100' : ''
                          } ${sel ? 'bg-slate-100' : ''}`}
                          onPress={() => {
                            setSaleId(s._id)
                            setSalePickerOpen(false)
                            setDraftItems([])
                            setErrors((prev) => {
                              const n = { ...prev }
                              delete n.sale
                              return n
                            })
                          }}
                        >
                          <Text
                            className={`text-[14px] ${
                              sel ? 'text-slate-800 font-semibold' : 'text-gray-900'
                            }`}
                          >
                            {s.invoiceNumber}
                          </Text>
                          <Text className="text-[11px] text-gray-500 mt-0.5">
                            {s.customerName || '—'} · {formatPKR(s.grandTotal)}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </ScrollView>
                )}
              </View>
            )}

            {saleId && (
              <>
                <Text className="text-[12px] font-bold text-gray-500 uppercase tracking-wider mb-2 mt-2">
                  Select Items *
                </Text>

                {loadingReturnable ? (
                  <View className="py-10 items-center">
                    <ActivityIndicator color={THEME.primaryMid} />
                    <Text className="text-[12px] text-gray-500 mt-2">
                      Loading returnable items…
                    </Text>
                  </View>
                ) : displayItems.length === 0 ? (
                  <View className="bg-gray-50 rounded-xl p-4">
                    <Text className="text-[13px] text-gray-500">
                      No returnable items on this sale.
                    </Text>
                  </View>
                ) : (
                  displayItems.map((it, idx) => {
                    const disabled = it.availableToReturn <= 0
                    const picked = isPicked(it.product)
                    return (
                      <View
                        key={it.key}
                        className={`bg-gray-50 rounded-2xl border border-gray-200 p-3 mb-2 ${
                          disabled ? 'opacity-50' : ''
                        }`}
                      >
                        <TouchableOpacity
                          className="flex-row items-center"
                          onPress={() => !disabled && toggleItem(it.product, it.availableToReturn)}
                          activeOpacity={0.7}
                          disabled={disabled}
                        >
                          <View
                            className={`w-6 h-6 rounded-md border-2 items-center justify-center mr-3 ${
                              picked ? 'bg-slate-800 border-slate-800' : 'border-gray-300 bg-white'
                            }`}
                          >
                            {picked && <Ionicons name="checkmark" size={14} color="#FFF" />}
                          </View>

                          <View className="flex-1">
                            <Text
                              className="text-[13px] font-semibold text-gray-900"
                              numberOfLines={1}
                            >
                              {it.name}
                            </Text>
                            <Text className="text-[11px] text-gray-500 mt-0.5">
                              Sold {it.soldQuantity} · Returned {it.returnedQuantity} · Available{' '}
                              {it.availableToReturn}
                            </Text>
                          </View>

                          <Text className="text-[12px] font-bold text-gray-900 ml-2">
                            {formatPKR(it.price)}
                          </Text>
                        </TouchableOpacity>

                        {picked && (
                          <View className="flex-row items-center mt-3">
                            <Text className="text-[11px] text-gray-500 mr-2">Return Qty</Text>
                            <TextInput
                              className={`w-20 bg-white border rounded-lg px-2.5 py-1.5 text-[13px] text-gray-900 ${
                                errors[`item-${idx}-qty`] ? 'border-red-300' : 'border-gray-200'
                              }`}
                              keyboardType="number-pad"
                              value={it.quantity}
                              onChangeText={(t) => setItemQty(it.product, t)}
                              placeholder="0"
                              placeholderTextColor="#9CA3AF"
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
                                  {formatPKR(num(it.quantity) * it.price)}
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

            {saleId && selectedItems.length > 0 && (
              <>
                <Text className="text-[12px] font-bold text-gray-500 uppercase tracking-wider mb-2 mt-4">
                  Refund Method
                </Text>
                <View className="flex-row gap-2 mb-4">
                  {(['cash', 'credit_note'] as const).map((m) => {
                    const active = refundMethod === m
                    return (
                      <TouchableOpacity
                        key={m}
                        onPress={() => setRefundMethod(m)}
                        className={`flex-1 h-11 rounded-xl items-center justify-center border ${
                          active ? 'bg-slate-800 border-slate-800' : 'bg-white border-gray-200'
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

            {saleId && selectedItems.length > 0 && (
              <TouchableOpacity
                className="flex-row items-center bg-gray-50 rounded-xl border border-gray-200 p-3 mb-4"
                onPress={() => setRestock((v) => !v)}
                activeOpacity={0.7}
              >
                <View
                  className={`w-6 h-6 rounded-md border-2 items-center justify-center mr-3 ${
                    restock ? 'bg-slate-800 border-slate-800' : 'border-gray-300 bg-white'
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

            {saleId && (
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

            {saleId && selectedItems.length > 0 && (
              <View className="bg-slate-100 rounded-2xl p-4 mb-4">
                <View className="flex-row justify-between mb-1">
                  <Text className="text-[12px] text-gray-600">Items selected</Text>
                  <Text className="text-[12px] font-semibold text-gray-900">
                    {selectedItems.length}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-[13px] font-bold text-gray-900">Total Return</Text>
                  <Text className="text-[14px] font-bold text-slate-800">
                    {formatPKR(totalReturnAmount)}
                  </Text>
                </View>
              </View>
            )}

            <TouchableOpacity
              className={`flex-row items-center justify-center h-14 rounded-[14px] gap-2 ${
                submitting || !saleId || selectedItems.length === 0
                  ? 'bg-slate-400'
                  : 'bg-slate-800'
              }`}
              onPress={handleSubmit}
              disabled={submitting || !saleId || selectedItems.length === 0}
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
export default function SaleReturnsScreen() {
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
  } = useGetSaleReturnsQuery({
    status: statusFilter !== 'all' ? statusFilter : undefined,
    refundMethod: refundFilter !== 'all' ? refundFilter : undefined,
    limit: 50,
  })

  const { data: searchData, isFetching: searching } = useSearchSaleReturnsQuery(query, {
    skip: query.trim().length === 0,
  })

  const returns: SaleReturn[] = useMemo(() => {
    if (query.trim()) return searchData?.returns || []
    return returnsData?.returns || []
  }, [query, searchData, returnsData])

  const { data: singleData } = useGetSaleReturnQuery(selectedId!, {
    skip: !selectedId,
  })

  const selectedReturn: SaleReturn | null = useMemo(() => {
    if (query.trim()) {
      return returns.find((r) => r._id === selectedId) ?? null
    }
    return singleData?.saleReturn ?? returns.find((r) => r._id === selectedId) ?? null
  }, [singleData, returns, selectedId, query])

  const [cancelReturn, { isLoading: cancelling }] = useCancelSaleReturnMutation()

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
              Stock will be re-deducted and the customer&apos;s balance will be restored. This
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
        <ActivityIndicator size="large" color={THEME.primaryMid} />
        <Text className="text-gray-500 mt-3 text-[13px]">Loading sale returns…</Text>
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
              <View
                className="w-20 h-20 rounded-2xl items-center justify-center mb-3"
                style={{ backgroundColor: THEME.primaryTint }}
              >
                <Ionicons name="return-up-back-outline" size={36} color={THEME.primaryMid} />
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

            {r.refundAmount > 0 && (
              <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[13px] text-gray-600">Cash Refund Amount</Text>
                  <Text className="text-[15px] font-bold text-emerald-600">
                    {formatPKR(r.refundAmount)}
                  </Text>
                </View>
              </View>
            )}

            <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
              <Text className="text-[13px] font-bold text-gray-900 mb-3">Reference</Text>
              <InfoRow icon="document-text-outline" label="Invoice #" value={invoiceNumberOf(r)} />
              <InfoRow icon="person-outline" label="Customer" value={supplierNameOf(r)} />
              <InfoRow icon="phone-portrait-outline" label="Phone" value={r.customerPhone || '—'} />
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
    { key: 'cash', label: 'Cash Refund' },
    { key: 'credit_note', label: 'Credit Note' },
  ]

  const totalRefunded = returns
    .filter((r) => r.status === 'completed')
    .reduce((sum, r) => sum + (r.refundAmount || 0), 0)

  return (
    <>
      <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
        <View className="px-5 pt-4 pb-3 bg-white">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-1">
              <Text className="text-[24px] font-bold text-gray-900">Sale Returns</Text>
              <View className="flex-row items-center mt-1">
                <Text className="text-[12px] text-gray-500">{returns.length} total</Text>
                {totalRefunded > 0 && (
                  <>
                    <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
                    <View className="flex-row items-center bg-slate-100 px-2 py-0.5 rounded-full">
                      <Ionicons name="return-up-back" size={10} color={THEME.primaryMid} />
                      <Text className="text-[11px] font-semibold text-slate-700 ml-1">
                        {formatPKR(totalRefunded)} refunded
                      </Text>
                    </View>
                  </>
                )}
              </View>
            </View>

            <TouchableOpacity
              className="flex-row items-center bg-slate-800 pl-3 pr-4 h-11 rounded-full"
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
              placeholder="Search by return, invoice, customer"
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

        <FlatList<SaleReturn>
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
              <Text className="text-[14px] font-semibold text-gray-900">No sale returns</Text>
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
