// screens/PurchasesScreen.tsx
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
  useGetPurchasesQuery,
  useSearchPurchasesQuery,
  useGetPurchaseQuery,
  useCreatePurchaseMutation,
  useCancelPurchaseMutation,
} from '../../../store/api/purchaseApi'

import { useGetSuppliersQuery } from '../../../store/api/SuppliersApi'
import { useGetProductsQuery } from '../../../store/api/ProductsApi'

// ---------- Theme ----------
const THEME = {
  primary: '#6366F1',
  primaryDark: '#4F46E5',
  primarySoft: '#E0E7FF',
  primaryTint: '#EEF2FF',
}

// ---------- Types ----------
type PaymentStatus = 'paid' | 'unpaid' | 'partial'
type PurchaseType = 'cash' | 'credit' | 'partial'
type PurchaseStatus = 'completed' | 'cancelled'

type SupplierRef = {
  _id: string
  name: string
  phone?: string
  email?: string
  address?: string
  company?: string
}

type PurchaseItem = {
  product: string | { _id: string; name: string; sku?: string }
  name: string
  sku?: string
  quantity: number
  price: number
  discount: number
  subtotal: number
}

type Purchase = {
  _id: string
  invoiceNumber: string
  supplier: SupplierRef | string
  supplierName: string
  supplierPhone?: string
  items: PurchaseItem[]
  subtotal: number
  discount: number
  discountType: 'fixed' | 'percent'
  tax: number
  grandTotal: number
  paidAmount: number
  remainingAmount: number
  paymentMethod: string
  purchaseType: PurchaseType
  paymentStatus: PaymentStatus
  status: PurchaseStatus
  notes?: string
  createdAt: string
  updatedAt: string
}

type ScreenMode = 'list' | 'details' | 'add'

type DraftItem = {
  key: string
  product: string
  productName: string
  productSku: string
  quantity: string
  price: string
  discount: string
}

// ---------- Helpers ----------
function formatPKR(amount: number): string {
  return `Rs ${Number(amount || 0).toLocaleString('en-PK', {
    maximumFractionDigits: 2,
  })}`
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-PK', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  })
}

function getSupplierName(purchase: Purchase): string {
  if (!purchase.supplier) return purchase.supplierName || '—'
  if (typeof purchase.supplier === 'string') return purchase.supplierName || '—'
  return purchase.supplier.name || purchase.supplierName || '—'
}

function num(v: string | number): number {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : 0
}

// ---------- Badges ----------
function PaymentBadge({ status }: { status: PaymentStatus }) {
  const tone =
    status === 'paid'
      ? { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: '#10B981' }
      : status === 'partial'
        ? { bg: 'bg-amber-50', text: 'text-amber-700', dot: '#F59E0B' }
        : { bg: 'bg-rose-50', text: 'text-rose-700', dot: '#F43F5E' }

  const label = status === 'paid' ? 'Paid' : status === 'partial' ? 'Partial' : 'Unpaid'

  return (
    <View className={`flex-row items-center px-2 py-1 rounded-full ${tone.bg}`}>
      <View className="w-1.5 h-1.5 rounded-full mr-1.5" style={{ backgroundColor: tone.dot }} />
      <Text className={`text-[10px] font-bold ${tone.text}`}>{label}</Text>
    </View>
  )
}

function StatusBadge({ status }: { status: PurchaseStatus }) {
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

// ---------- Purchase Card ----------
function PurchaseCard({ purchase, onPress }: { purchase: Purchase; onPress: () => void }) {
  const isCancelled = purchase.status === 'cancelled'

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
          <View className="w-11 h-11 rounded-xl items-center justify-center mr-3 bg-indigo-50">
            <Ionicons name="cart-outline" size={22} color={THEME.primary} />
          </View>
          <View className="flex-1">
            <Text className="text-[14px] font-semibold text-gray-900" numberOfLines={1}>
              {purchase.invoiceNumber}
            </Text>
            <Text className="text-[11px] text-gray-500 mt-0.5" numberOfLines={1}>
              {getSupplierName(purchase)} · {formatDate(purchase.createdAt)}
            </Text>
          </View>
        </View>

        <View className="items-end">
          <Text className="text-[15px] font-bold text-gray-900">
            {formatPKR(purchase.grandTotal)}
          </Text>
          <Text className="text-[11px] text-gray-400 mt-0.5">
            {purchase.items?.length || 0} item
            {purchase.items?.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-2">
        <PaymentBadge status={purchase.paymentStatus} />
        {isCancelled && <StatusBadge status="cancelled" />}
        {purchase.remainingAmount > 0 && !isCancelled && (
          <Text className="text-[11px] text-rose-600 font-semibold">
            Invoice due {formatPKR(purchase.remainingAmount)}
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
              isActive ? 'bg-indigo-500' : 'bg-white border border-gray-200'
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
// CREATE PURCHASE FORM (Modal)  (unchanged)
// ================================================================
function CreatePurchaseModal({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean
  onClose: () => void
  onCreated: () => void
}) {
  const [createPurchase, { isLoading: submitting }] = useCreatePurchaseMutation()

  const { data: suppliersData, isLoading: loadingSuppliers } = useGetSuppliersQuery(
    { limit: 200 },
    { skip: !visible }
  )
  const { data: productsData, isLoading: loadingProducts } = useGetProductsQuery(undefined, {
    skip: !visible,
  })

  const suppliers = suppliersData?.suppliers || suppliersData || []
  const products = productsData?.products || productsData || []

  const [keyCounter, setKeyCounter] = useState(0)
  const nextKey = () => {
    const next = keyCounter + 1
    setKeyCounter(next)
    return `k-${next}`
  }

  const [supplierId, setSupplierId] = useState('')
  const [supplierOpen, setSupplierOpen] = useState(false)

  const [items, setItems] = useState<DraftItem[]>(() => [
    {
      key: 'k-1',
      product: '',
      productName: '',
      productSku: '',
      quantity: '1',
      price: '',
      discount: '0',
    },
  ])

  const [pickerFor, setPickerFor] = useState<string | null>(null)
  const [productQuery, setProductQuery] = useState('')

  const [discount, setDiscount] = useState('0')
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed')
  const [tax, setTax] = useState('0')
  const [paidAmount, setPaidAmount] = useState('0')
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'bank' | 'cheque' | 'other'>(
    'cash'
  )
  const [notes, setNotes] = useState('')

  const [errors, setErrors] = useState<Record<string, string>>({})

  const lineSubtotals = items.map((it) => {
    const qty = num(it.quantity)
    const price = num(it.price)
    const disc = num(it.discount)
    return Math.max(0, qty * price - disc)
  })

  const subtotal = lineSubtotals.reduce((s, v) => s + v, 0)
  const discountAmount =
    discountType === 'percent' ? (subtotal * num(discount)) / 100 : num(discount)
  const grandTotal = Math.max(0, subtotal - discountAmount + num(tax))
  const remainingAmount = Math.max(0, grandTotal - num(paidAmount))

  const resetForm = () => {
    setSupplierId('')
    setSupplierOpen(false)
    setItems([
      {
        key: `k-${Date.now()}`,
        product: '',
        productName: '',
        productSku: '',
        quantity: '1',
        price: '',
        discount: '0',
      },
    ])
    setPickerFor(null)
    setProductQuery('')
    setDiscount('0')
    setDiscountType('fixed')
    setTax('0')
    setPaidAmount('0')
    setPaymentMethod('cash')
    setNotes('')
    setErrors({})
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const addItem = () => {
    const newKey = nextKey()
    setItems((prev) => [
      ...prev,
      {
        key: newKey,
        product: '',
        productName: '',
        productSku: '',
        quantity: '1',
        price: '',
        discount: '0',
      },
    ])
  }

  const removeItem = (key: string) => {
    setItems((prev) => (prev.length === 1 ? prev : prev.filter((i) => i.key !== key)))
  }

  const updateItem = (key: string, patch: Partial<DraftItem>) => {
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, ...patch } : i)))
  }

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase()
    if (!q) return products
    return products.filter(
      (p: any) =>
        p.name?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q)
    )
  }, [products, productQuery])

  const validate = () => {
    const next: Record<string, string> = {}
    if (!supplierId) next.supplier = 'Supplier is required'

    items.forEach((it, idx) => {
      if (!it.product) next[`item-${idx}-product`] = 'Pick a product'
      if (num(it.quantity) <= 0) next[`item-${idx}-quantity`] = 'Qty > 0'
      if (num(it.price) < 0 || it.price === '') next[`item-${idx}-price`] = 'Price required'
    })

    if (num(paidAmount) < 0) next.paid = 'Cannot be negative'
    if (num(paidAmount) > grandTotal) next.paid = 'Exceeds grand total'

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    const payload = {
      supplier: supplierId,
      items: items.map((it) => ({
        product: it.product,
        quantity: num(it.quantity),
        price: num(it.price),
        discount: num(it.discount),
      })),
      discount: num(discount),
      discountType,
      tax: num(tax),
      paidAmount: num(paidAmount),
      paymentMethod,
      notes,
    }

    try {
      await createPurchase(payload).unwrap()
      Alert.alert('Success', 'Purchase created successfully')
      onCreated()
      handleClose()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to create purchase')
    }
  }

  const selectedSupplier = suppliers.find((s: any) => s._id === supplierId)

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
            <Text className="text-[16px] font-bold text-gray-900">New Purchase</Text>
            <View className="w-9" />
          </View>

          <KeyboardAwareScrollView
            enableOnAndroid
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          >
            <Text className="text-[12px] font-bold text-gray-500 uppercase tracking-wider mb-2">
              Supplier *
            </Text>
            <TouchableOpacity
              className={`flex-row items-center justify-between bg-gray-50 border rounded-xl px-4 h-[52px] mb-1 ${
                errors.supplier ? 'border-red-300' : 'border-gray-200'
              }`}
              onPress={() => setSupplierOpen((s) => !s)}
              disabled={loadingSuppliers}
            >
              <Text
                className={`text-[14px] ${selectedSupplier ? 'text-gray-900' : 'text-gray-400'}`}
              >
                {loadingSuppliers
                  ? 'Loading suppliers…'
                  : selectedSupplier?.name || 'Select a supplier'}
              </Text>
              {loadingSuppliers ? (
                <ActivityIndicator size="small" color="#9CA3AF" />
              ) : (
                <Ionicons
                  name={supplierOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color="#9CA3AF"
                />
              )}
            </TouchableOpacity>
            {errors.supplier ? (
              <Text className="text-[11px] text-red-500 mb-3">{errors.supplier}</Text>
            ) : (
              <View className="mb-3" />
            )}

            {supplierOpen && (
              <View className="bg-white border border-gray-200 rounded-xl mb-4 overflow-hidden">
                {suppliers.length === 0 ? (
                  <View className="px-4 py-3">
                    <Text className="text-[13px] text-gray-500">
                      No suppliers yet. Create one first.
                    </Text>
                  </View>
                ) : (
                  <ScrollView style={{ maxHeight: 220 }}>
                    {suppliers.map((s: any, i: number) => {
                      const isSel = s._id === supplierId
                      return (
                        <TouchableOpacity
                          key={s._id}
                          className={`px-4 py-3 ${
                            i !== suppliers.length - 1 ? 'border-b border-gray-100' : ''
                          } ${isSel ? 'bg-indigo-50' : ''}`}
                          onPress={() => {
                            setSupplierId(s._id)
                            setSupplierOpen(false)
                            setErrors((prev) => {
                              const n = { ...prev }
                              delete n.supplier
                              return n
                            })
                          }}
                        >
                          <Text
                            className={`text-[14px] ${
                              isSel ? 'text-indigo-600 font-semibold' : 'text-gray-900'
                            }`}
                          >
                            {s.name}
                          </Text>
                          {s.phone ? (
                            <Text className="text-[11px] text-gray-500 mt-0.5">{s.phone}</Text>
                          ) : null}
                        </TouchableOpacity>
                      )
                    })}
                  </ScrollView>
                )}
              </View>
            )}

            <View className="flex-row items-center justify-between mb-2 mt-2">
              <Text className="text-[12px] font-bold text-gray-500 uppercase tracking-wider">
                Items *
              </Text>
              <TouchableOpacity onPress={addItem} className="flex-row items-center">
                <Ionicons name="add-circle-outline" size={18} color={THEME.primary} />
                <Text className="text-indigo-600 text-[12px] font-bold ml-1">Add Item</Text>
              </TouchableOpacity>
            </View>

            {items.map((it, idx) => (
              <View key={it.key} className="bg-gray-50 rounded-2xl border border-gray-200 p-3 mb-3">
                <TouchableOpacity
                  className={`flex-row items-center justify-between bg-white border rounded-xl px-3 h-[46px] mb-2 ${
                    errors[`item-${idx}-product`] ? 'border-red-300' : 'border-gray-200'
                  }`}
                  onPress={() => {
                    setPickerFor(it.key)
                    setProductQuery('')
                  }}
                >
                  <Text
                    className={`text-[13px] flex-1 ${
                      it.productName ? 'text-gray-900' : 'text-gray-400'
                    }`}
                    numberOfLines={1}
                  >
                    {it.productName || 'Select product'}
                  </Text>
                  {it.productName ? (
                    <Text className="text-[10px] text-gray-400 ml-2">{it.productSku}</Text>
                  ) : (
                    <Ionicons name="chevron-down" size={16} color="#9CA3AF" />
                  )}
                </TouchableOpacity>

                <View className="flex-row gap-2">
                  <View className="flex-1">
                    <Text className="text-[10px] text-gray-500 mb-1 ml-1">Qty</Text>
                    <TextInput
                      className={`bg-white border rounded-lg px-2.5 py-2 text-[13px] text-gray-900 ${
                        errors[`item-${idx}-quantity`] ? 'border-red-300' : 'border-gray-200'
                      }`}
                      placeholder="1"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="number-pad"
                      value={it.quantity}
                      onChangeText={(t) =>
                        updateItem(it.key, { quantity: t.replace(/[^0-9]/g, '') })
                      }
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[10px] text-gray-500 mb-1 ml-1">Price (Rs)</Text>
                    <TextInput
                      className={`bg-white border rounded-lg px-2.5 py-2 text-[13px] text-gray-900 ${
                        errors[`item-${idx}-price`] ? 'border-red-300' : 'border-gray-200'
                      }`}
                      placeholder="0"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="decimal-pad"
                      value={it.price}
                      onChangeText={(t) => updateItem(it.key, { price: t.replace(/[^0-9.]/g, '') })}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[10px] text-gray-500 mb-1 ml-1">Discount</Text>
                    <TextInput
                      className="bg-white border border-gray-200 rounded-lg px-2.5 py-2 text-[13px] text-gray-900"
                      placeholder="0"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="decimal-pad"
                      value={it.discount}
                      onChangeText={(t) =>
                        updateItem(it.key, { discount: t.replace(/[^0-9.]/g, '') })
                      }
                    />
                  </View>
                </View>

                <View className="flex-row items-center justify-between mt-2.5">
                  <Text className="text-[11px] text-gray-500">
                    Subtotal:{' '}
                    <Text className="font-bold text-gray-900">{formatPKR(lineSubtotals[idx])}</Text>
                  </Text>
                  {items.length > 1 && (
                    <TouchableOpacity
                      onPress={() => removeItem(it.key)}
                      className="flex-row items-center"
                    >
                      <Ionicons name="trash-outline" size={14} color="#F43F5E" />
                      <Text className="text-rose-500 text-[11px] font-semibold ml-1">Remove</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}

            <View className="flex-row gap-2 mb-3">
              <View className="flex-1">
                <Text className="text-[10px] text-gray-500 mb-1 ml-1">Discount</Text>
                <View className="flex-row">
                  <TextInput
                    className="flex-1 bg-gray-50 border border-gray-200 rounded-l-xl px-3 py-2.5 text-[13px] text-gray-900"
                    placeholder="0"
                    placeholderTextColor="#9CA3AF"
                    keyboardType="decimal-pad"
                    value={discount}
                    onChangeText={(t) => setDiscount(t.replace(/[^0-9.]/g, ''))}
                  />
                  <TouchableOpacity
                    className={`w-12 items-center justify-center border-t border-b border-r rounded-r-xl ${
                      discountType === 'percent'
                        ? 'bg-indigo-500 border-indigo-500'
                        : 'bg-white border-gray-200'
                    }`}
                    onPress={() => setDiscountType((v) => (v === 'fixed' ? 'percent' : 'fixed'))}
                  >
                    <Text
                      className={`text-[12px] font-bold ${
                        discountType === 'percent' ? 'text-white' : 'text-gray-600'
                      }`}
                    >
                      {discountType === 'percent' ? '%' : 'Rs'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View className="flex-1">
                <Text className="text-[10px] text-gray-500 mb-1 ml-1">Tax (Rs)</Text>
                <TextInput
                  className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-[13px] text-gray-900"
                  placeholder="0"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="decimal-pad"
                  value={tax}
                  onChangeText={(t) => setTax(t.replace(/[^0-9.]/g, ''))}
                />
              </View>
            </View>

            <Text className="text-[10px] text-gray-500 mb-1 ml-1">Payment Method</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, paddingBottom: 4 }}
              className="mb-3"
            >
              {(['cash', 'card', 'bank', 'cheque', 'other'] as const).map((m) => {
                const active = paymentMethod === m
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setPaymentMethod(m)}
                    className={`px-3.5 h-9 rounded-full items-center justify-center ${
                      active ? 'bg-indigo-500' : 'bg-white border border-gray-200'
                    }`}
                  >
                    <Text
                      className={`text-[12px] font-semibold capitalize ${
                        active ? 'text-white' : 'text-gray-700'
                      }`}
                    >
                      {m}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </ScrollView>

            <Text className="text-[10px] text-gray-500 mb-1 ml-1">Paid Amount (Rs)</Text>
            <View className="flex-row mb-1">
              <TextInput
                className={`flex-1 bg-gray-50 border rounded-l-xl px-3 py-2.5 text-[13px] text-gray-900 ${
                  errors.paid ? 'border-red-300' : 'border-gray-200'
                }`}
                placeholder="0"
                placeholderTextColor="#9CA3AF"
                keyboardType="decimal-pad"
                value={paidAmount}
                onChangeText={(t) => setPaidAmount(t.replace(/[^0-9.]/g, ''))}
              />
              <TouchableOpacity
                className="w-20 items-center justify-center bg-indigo-50 border-t border-b border-r border-indigo-200 rounded-r-xl"
                onPress={() => setPaidAmount(String(grandTotal))}
              >
                <Text className="text-indigo-700 text-[11px] font-bold">Pay All</Text>
              </TouchableOpacity>
            </View>
            {errors.paid ? (
              <Text className="text-[11px] text-red-500 mb-3">{errors.paid}</Text>
            ) : (
              <View className="mb-3" />
            )}

            <Text className="text-[10px] text-gray-500 mb-1 ml-1">Notes</Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-[13px] text-gray-900 mb-4"
              placeholder="Optional"
              placeholderTextColor="#9CA3AF"
              value={notes}
              onChangeText={setNotes}
              multiline
            />

            <View className="bg-indigo-50 rounded-2xl p-4 mb-4">
              <View className="flex-row justify-between mb-1.5">
                <Text className="text-[12px] text-gray-600">Subtotal</Text>
                <Text className="text-[12px] font-semibold text-gray-900">
                  {formatPKR(subtotal)}
                </Text>
              </View>
              <View className="flex-row justify-between mb-1.5">
                <Text className="text-[12px] text-gray-600">
                  Discount {discountType === 'percent' ? `(${discount}%)` : ''}
                </Text>
                <Text className="text-[12px] font-semibold text-rose-600">
                  − {formatPKR(discountAmount)}
                </Text>
              </View>
              <View className="flex-row justify-between mb-1.5">
                <Text className="text-[12px] text-gray-600">Tax</Text>
                <Text className="text-[12px] font-semibold text-gray-900">
                  + {formatPKR(num(tax))}
                </Text>
              </View>
              <View className="h-[1px] bg-indigo-200 my-2" />
              <View className="flex-row justify-between mb-1.5">
                <Text className="text-[13px] font-bold text-gray-900">Grand Total</Text>
                <Text className="text-[14px] font-bold text-indigo-700">
                  {formatPKR(grandTotal)}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-[12px] text-gray-600">Remaining</Text>
                <Text
                  className={`text-[12px] font-semibold ${
                    remainingAmount > 0 ? 'text-rose-600' : 'text-gray-900'
                  }`}
                >
                  {formatPKR(remainingAmount)}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              className={`flex-row items-center justify-center h-14 rounded-[14px] gap-2 ${
                submitting ? 'bg-indigo-300' : 'bg-indigo-500'
              }`}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text className="text-white text-base font-semibold">Create Purchase</Text>
                  <Ionicons name="checkmark-outline" size={18} color="#FFFFFF" />
                </>
              )}
            </TouchableOpacity>
          </KeyboardAwareScrollView>
        </View>
      </View>

      <Modal
        visible={pickerFor !== null}
        animationType="slide"
        transparent
        onRequestClose={() => setPickerFor(null)}
      >
        <View className="flex-1 bg-black/40 justify-end">
          <View className="bg-white rounded-t-3xl" style={{ maxHeight: '85%' }}>
            <View className="items-center pt-3 pb-1">
              <View className="w-10 h-1 rounded-full bg-gray-300" />
            </View>
            <View className="flex-row items-center justify-between px-5 py-3 border-b border-gray-100">
              <Text className="text-[15px] font-bold text-gray-900">Select Product</Text>
              <TouchableOpacity
                onPress={() => setPickerFor(null)}
                className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center"
              >
                <Ionicons name="close" size={18} color="#111827" />
              </TouchableOpacity>
            </View>

            <View className="px-5 pt-3">
              <View className="flex-row items-center bg-gray-100 rounded-xl px-3.5 h-11 gap-2">
                <Ionicons name="search-outline" size={17} color="#9CA3AF" />
                <TextInput
                  className="flex-1 text-[14px] text-gray-900 py-0"
                  placeholder="Search products"
                  placeholderTextColor="#9CA3AF"
                  value={productQuery}
                  onChangeText={setProductQuery}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
              {loadingProducts ? (
                <View className="py-10 items-center">
                  <ActivityIndicator color={THEME.primary} />
                </View>
              ) : filteredProducts.length === 0 ? (
                <View className="py-10 items-center">
                  <Ionicons name="cube-outline" size={28} color="#9CA3AF" />
                  <Text className="text-[13px] text-gray-500 mt-2">No products found</Text>
                </View>
              ) : (
                filteredProducts.map((p: any) => (
                  <TouchableOpacity
                    key={p._id}
                    className="flex-row items-center justify-between py-3 border-b border-gray-100"
                    onPress={() => {
                      if (!pickerFor) return
                      updateItem(pickerFor, {
                        product: p._id,
                        productName: p.name,
                        productSku: p.sku || '',
                        price:
                          p.purchasePrice !== undefined && p.purchasePrice !== null
                            ? String(p.purchasePrice)
                            : '',
                      })
                      setErrors((prev) => {
                        const next = { ...prev }
                        Object.keys(next).forEach((k) => {
                          if (k.startsWith('item-') && k.endsWith('-product')) delete next[k]
                        })
                        return next
                      })
                      setPickerFor(null)
                    }}
                  >
                    <View className="flex-1 mr-2">
                      <Text className="text-[13px] font-semibold text-gray-900" numberOfLines={1}>
                        {p.name}
                      </Text>
                      <Text className="text-[11px] text-gray-500 mt-0.5">
                        {p.sku}
                        {p.category?.name ? ` · ${p.category.name}` : ''}
                      </Text>
                    </View>
                    <Text className="text-[12px] font-semibold text-indigo-600">
                      {p.purchasePrice !== undefined ? formatPKR(p.purchasePrice) : '—'}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Modal>
  )
}

// ---------- Main Screen ----------
export default function PurchasesScreen() {
  const [mode, setMode] = useState<ScreenMode>('list')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | PurchaseStatus>('all')

  // Cancel modal state
  const [cancelModal, setCancelModal] = useState<{
    open: boolean
    id: string
    invoice: string
  }>({ open: false, id: '', invoice: '' })
  const [cancelReason, setCancelReason] = useState('')

  const {
    data: purchasesData,
    isLoading,
    isFetching,
    refetch,
  } = useGetPurchasesQuery({
    paymentStatus: paymentFilter !== 'all' ? paymentFilter : undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    limit: 50,
  })

  const { data: searchData, isFetching: searching } = useSearchPurchasesQuery(query, {
    skip: query.trim().length === 0,
  })

  const purchases: Purchase[] = useMemo(() => {
    if (query.trim()) {
      return searchData?.purchases || []
    }
    return purchasesData?.purchases || []
  }, [query, searchData, purchasesData])

  const { data: singleData } = useGetPurchaseQuery(selectedId!, {
    skip: !selectedId,
  })

  const selectedPurchase: Purchase | null = useMemo(() => {
    if (query.trim()) {
      return purchases.find((p) => p._id === selectedId) ?? null
    }
    return singleData?.purchase ?? purchases.find((p) => p._id === selectedId) ?? null
  }, [singleData, purchases, selectedId, query])

  const [cancelPurchase, { isLoading: cancelling }] = useCancelPurchaseMutation()

  // ---- Cancel handlers ----
  const promptCancel = (id: string, invoiceNumber: string) => {
    setCancelReason('')
    setCancelModal({ open: true, id, invoice: invoiceNumber })
  }

  const confirmCancel = async () => {
    const { id } = cancelModal
    if (!id) return
    try {
      await cancelPurchase({ id, reason: cancelReason || '' }).unwrap()
      setCancelModal({ open: false, id: '', invoice: '' })
      setCancelReason('')
      Alert.alert('Success', 'Purchase cancelled')
      refetch()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to cancel purchase')
    }
  }

  const closeCancelModal = () => {
    setCancelModal({ open: false, id: '', invoice: '' })
    setCancelReason('')
  }

  // ---- Cancel Modal (shared between views) ----
  const cancelModalEl = (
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
              <Text className="text-[16px] font-bold text-gray-900">Cancel Purchase</Text>
              <Text className="text-[11px] text-gray-500 mt-0.5" numberOfLines={1}>
                {cancelModal.invoice}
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
            placeholder="e.g. Duplicate entry, wrong supplier"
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
              <Text className="text-gray-700 text-[14px] font-semibold">Keep Purchase</Text>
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
                  <Text className="text-white text-[14px] font-bold">Cancel Purchase</Text>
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
        <ActivityIndicator size="large" color={THEME.primary} />
        <Text className="text-gray-500 mt-3 text-[13px]">Loading purchases…</Text>
      </SafeAreaView>
    )
  }

  // ================================================================
  // DETAILS — wrap in fragment so the cancel modal renders here too
  // ================================================================
  if (mode === 'details' && selectedPurchase) {
    const p = selectedPurchase
    const isCancelled = p.status === 'cancelled'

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
            <Text className="text-[16px] font-bold text-gray-900">Purchase</Text>
            <View className="w-10" />
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
            <View className="items-center mb-6">
              <View className="w-20 h-20 rounded-2xl bg-indigo-50 items-center justify-center mb-3">
                <Ionicons name="cart-outline" size={36} color={THEME.primary} />
              </View>
              <Text className="text-[20px] font-bold text-gray-900 text-center">
                {p.invoiceNumber}
              </Text>
              <Text className="text-[12px] text-gray-500 mt-1">{formatDate(p.createdAt)}</Text>
              <View className="flex-row items-center mt-2 gap-2">
                <PaymentBadge status={p.paymentStatus} />
                {isCancelled && <StatusBadge status="cancelled" />}
              </View>
            </View>

            <View className="flex-row gap-3 mb-4">
              <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-4">
                <Text className="text-[11px] font-medium text-gray-500 mb-1">Grand Total</Text>
                <Text className="text-[18px] font-bold text-gray-900">
                  {formatPKR(p.grandTotal)}
                </Text>
              </View>
              <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-4">
                <Text className="text-[11px] font-medium text-gray-500 mb-1">Remaining</Text>
                <Text
                  className={`text-[18px] font-bold ${
                    p.remainingAmount > 0 ? 'text-rose-600' : 'text-gray-900'
                  }`}
                >
                  {formatPKR(p.remainingAmount)}
                </Text>
              </View>
            </View>

            <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
              <Text className="text-[13px] font-bold text-gray-900 mb-3">Supplier</Text>
              <InfoRow icon="person-outline" label="Name" value={getSupplierName(p)} />
              <InfoRow icon="call-outline" label="Phone" value={p.supplierPhone || '—'} />
              {typeof p.supplier !== 'string' && p.supplier?.email ? (
                <InfoRow icon="mail-outline" label="Email" value={p.supplier.email} />
              ) : null}
              {typeof p.supplier !== 'string' && p.supplier?.company ? (
                <InfoRow icon="business-outline" label="Company" value={p.supplier.company} />
              ) : null}
              {typeof p.supplier !== 'string' && p.supplier?.address ? (
                <InfoRow
                  icon="location-outline"
                  label="Address"
                  value={p.supplier.address}
                  isLast
                />
              ) : null}
            </View>

            <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
              <Text className="text-[13px] font-bold text-gray-900 mb-3">
                Items ({p.items.length})
              </Text>
              {p.items.map((it, idx) => (
                <View
                  key={idx}
                  className={`py-3 ${idx !== p.items.length - 1 ? 'border-b border-gray-100' : ''}`}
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
                  <View className="flex-row items-center">
                    <Text className="text-[11px] text-gray-500">
                      {it.quantity} × {formatPKR(it.price)}
                    </Text>
                    {it.discount > 0 && (
                      <Text className="text-[11px] text-rose-500 ml-2">
                        -{formatPKR(it.discount)}
                      </Text>
                    )}
                    {it.sku ? (
                      <Text className="text-[11px] text-gray-400 ml-2">{it.sku}</Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>

            <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
              <Text className="text-[13px] font-bold text-gray-900 mb-3">Summary</Text>
              <InfoRow icon="receipt-outline" label="Subtotal" value={formatPKR(p.subtotal)} />
              <InfoRow
                icon="pricetag-outline"
                label={`Discount ${p.discountType === 'percent' ? '(%)' : ''}`}
                value={`-${formatPKR(p.discount)}`}
              />
              <InfoRow icon="calculator-outline" label="Tax" value={formatPKR(p.tax)} />
              <InfoRow icon="cash-outline" label="Paid" value={formatPKR(p.paidAmount)} />
              <InfoRow
                icon="wallet-outline"
                label="Remaining"
                value={formatPKR(p.remainingAmount)}
                isLast
              />
            </View>

            {p.notes ? (
              <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
                <Text className="text-[13px] font-bold text-gray-900 mb-2">Notes</Text>
                <Text className="text-[13px] text-gray-600 leading-5">{p.notes}</Text>
              </View>
            ) : null}

            {!isCancelled && (
              <TouchableOpacity
                className={`flex-row items-center justify-center h-14 rounded-[14px] gap-2 mt-2 border ${
                  cancelling ? 'bg-rose-100 border-rose-200' : 'bg-rose-50 border-rose-100'
                }`}
                onPress={() => promptCancel(p._id, p.invoiceNumber)}
                disabled={cancelling}
              >
                {cancelling ? (
                  <ActivityIndicator size="small" color="#F43F5E" />
                ) : (
                  <>
                    <Ionicons name="close-circle-outline" size={18} color="#F43F5E" />
                    <Text className="text-rose-600 text-base font-semibold">Cancel Purchase</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </ScrollView>
        </SafeAreaView>
        {cancelModalEl}
      </>
    )
  }

  // ================================================================
  // LIST
  // ================================================================
  const paymentOptions: { key: PaymentStatus; label: string }[] = [
    { key: 'paid', label: 'Paid' },
    { key: 'partial', label: 'Partial' },
    { key: 'unpaid', label: 'Unpaid' },
  ]

  const statusOptions: { key: PurchaseStatus; label: string }[] = [
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ]

  const totalDue = purchases
    .filter((p) => p.status === 'completed')
    .reduce((sum, p) => sum + (p.remainingAmount || 0), 0)

  return (
    <>
      <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
        <View className="px-5 pt-4 pb-3 bg-white">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-1">
              <Text className="text-[24px] font-bold text-gray-900">Purchases</Text>
              <View className="flex-row items-center mt-1">
                <Text className="text-[12px] text-gray-500">{purchases.length} total</Text>
                {totalDue > 0 && (
                  <>
                    <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
                    <View className="flex-row items-center bg-rose-50 px-2 py-0.5 rounded-full">
                      <Ionicons name="alert-circle" size={10} color="#F43F5E" />
                      <Text className="text-[11px] font-semibold text-rose-700 ml-1">
                        {formatPKR(totalDue)} due
                      </Text>
                    </View>
                  </>
                )}
              </View>
            </View>

            <TouchableOpacity
              className="flex-row items-center bg-indigo-500 pl-3 pr-4 h-11 rounded-full"
              onPress={() => setMode('add')}
            >
              <View className="w-7 h-7 rounded-full bg-white/20 items-center justify-center mr-2">
                <Ionicons name="add" size={18} color="#FFFFFF" />
              </View>
              <Text className="text-white text-[13px] font-bold">New Purchase</Text>
            </TouchableOpacity>
          </View>

          <View className="mb-3">
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="Search by invoice, supplier, phone"
            />
          </View>

          <View className="mb-2">
            <FilterChips
              options={paymentOptions}
              value={paymentFilter}
              onChange={(v) => setPaymentFilter(v as any)}
              allLabel="All Payments"
            />
          </View>

          <FilterChips
            options={statusOptions}
            value={statusFilter}
            onChange={(v) => setStatusFilter(v as any)}
            allLabel="All Status"
          />
        </View>

        <View className="flex-row items-center justify-between px-5 pt-4 pb-2">
          <Text className="text-[12px] text-gray-500">
            {purchases.length} result{purchases.length !== 1 ? 's' : ''}
          </Text>
        </View>

        <FlatList<Purchase>
          data={purchases}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
          refreshControl={
            <RefreshControl refreshing={isFetching || searching} onRefresh={refetch} />
          }
          renderItem={({ item }) => (
            <PurchaseCard
              purchase={item}
              onPress={() => {
                setSelectedId(item._id)
                setMode('details')
              }}
            />
          )}
          ListEmptyComponent={
            <View className="items-center justify-center py-16">
              <View className="w-14 h-14 rounded-2xl bg-gray-100 items-center justify-center mb-3">
                <Ionicons name="cart-outline" size={24} color="#9CA3AF" />
              </View>
              <Text className="text-[14px] font-semibold text-gray-900">No purchases found</Text>
              <Text className="text-[12px] text-gray-500 mt-1">
                Try a different search or filter
              </Text>
            </View>
          }
        />

        <CreatePurchaseModal
          visible={mode === 'add'}
          onClose={() => setMode('list')}
          onCreated={() => {
            refetch()
          }}
        />
      </SafeAreaView>
      {cancelModalEl}
    </>
  )
}
