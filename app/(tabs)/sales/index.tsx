// screens/SalesScreen.tsx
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
  useGetSalesQuery,
  useSearchSalesQuery,
  useGetSaleQuery,
  useCreateSaleMutation,
  useCancelSaleMutation,
} from '../../../store/api/saleApi'

import { useGetCustomersQuery } from '../../../store/api/customerApi'
import { useGetProductsQuery } from '../../../store/api/ProductsApi'

// ---------- Types ----------
type PaymentStatus = 'paid' | 'unpaid' | 'partial'
type SaleType = 'cash' | 'credit' | 'partial'
type SaleStatus = 'completed' | 'cancelled' | 'returned'

type CustomerRef = {
  _id: string
  name: string
  phone?: string
  email?: string
  address?: string
  currentBalance?: number
}

type SaleItem = {
  product: string | { _id: string; name: string; sku?: string }
  name: string
  sku?: string
  quantity: number
  costPrice: number
  price: number
  discount: number
  subtotal: number
  profit: number
  profitMargin?: number
}

type Sale = {
  _id: string
  invoiceNumber: string
  customer: CustomerRef | string | null
  customerName: string
  customerPhone?: string
  items: SaleItem[]
  subtotal: number
  totalCost: number
  totalProfit: number
  profitMargin: number
  discount: number
  discountType: 'fixed' | 'percent'
  tax: number
  grandTotal: number
  paidAmount: number
  remainingAmount: number
  paymentMethod: string
  saleType: SaleType
  paymentStatus: PaymentStatus
  status: SaleStatus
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
  costPrice: number
  defaultPrice: number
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

function formatTime(dateStr?: string): string {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleTimeString('en-PK', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getCustomerName(sale: Sale): string {
  if (!sale.customer) return sale.customerName || 'Walk-in Customer'
  if (typeof sale.customer === 'string') return sale.customerName || 'Walk-in Customer'
  return sale.customer.name || sale.customerName || 'Walk-in Customer'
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

function StatusBadge({ status }: { status: SaleStatus }) {
  const map = {
    completed: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      label: 'Completed',
    },
    cancelled: {
      bg: 'bg-rose-50',
      text: 'text-rose-700',
      label: 'Cancelled',
    },
    returned: {
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      label: 'Returned',
    },
  } as const
  const tone = map[status]
  return (
    <View className={`px-2 py-1 rounded-full ${tone.bg}`}>
      <Text className={`text-[10px] font-bold ${tone.text}`}>{tone.label}</Text>
    </View>
  )
}

// ---------- Sale Card ----------
function SaleCard({ sale, onPress }: { sale: Sale; onPress: () => void }) {
  const isCancelled = sale.status === 'cancelled'
  const isReturned = sale.status === 'returned'

  return (
    <TouchableOpacity
      className={`bg-white rounded-2xl border p-3 mb-2 ${
        isCancelled || isReturned ? 'border-rose-100 opacity-75' : 'border-gray-100'
      }`}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View className="flex-row items-start justify-between mb-2">
        <View className="flex-row items-center flex-1">
          <View className="w-11 h-11 rounded-xl items-center justify-center mr-3 bg-violet-50">
            <Ionicons name="receipt-outline" size={22} color="#8B5CF6" />
          </View>
          <View className="flex-1">
            <Text className="text-[14px] font-semibold text-gray-900" numberOfLines={1}>
              {sale.invoiceNumber}
            </Text>
            <Text className="text-[11px] text-gray-500 mt-0.5" numberOfLines={1}>
              {getCustomerName(sale)} · {formatDate(sale.createdAt)}
            </Text>
          </View>
        </View>

        <View className="items-end">
          <Text className="text-[15px] font-bold text-gray-900">{formatPKR(sale.grandTotal)}</Text>
          <Text className="text-[11px] text-gray-400 mt-0.5">
            {sale.items?.length || 0} item{sale.items?.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      <View className="flex-row items-center gap-2 flex-wrap">
        <PaymentBadge status={sale.paymentStatus} />
        {(isCancelled || isReturned) && <StatusBadge status={sale.status} />}
        {sale.remainingAmount > 0 && !isCancelled && (
          <Text className="text-[11px] text-rose-600 font-semibold">
            Invoice due {formatPKR(sale.remainingAmount)}
          </Text>
        )}
        {sale.status === 'completed' && sale.totalProfit > 0 && (
          <View className="flex-row items-center bg-emerald-50 px-2 py-0.5 rounded-full">
            <Ionicons name="trending-up" size={10} color="#10B981" />
            <Text className="text-[10px] font-bold text-emerald-700 ml-1">
              +{formatPKR(sale.totalProfit)}
            </Text>
          </View>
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
              isActive ? 'bg-violet-500' : 'bg-white border border-gray-200'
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
  highlight,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value: string
  isLast?: boolean
  highlight?: 'positive' | 'negative'
}) {
  const valueColor =
    highlight === 'positive'
      ? 'text-emerald-600'
      : highlight === 'negative'
        ? 'text-rose-600'
        : 'text-gray-900'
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
      <Text className={`text-[13px] font-semibold ${valueColor}`}>{value}</Text>
    </View>
  )
}

// ================================================================
// CREATE SALE MODAL  (unchanged — same as before)
// ================================================================
function CreateSaleModal({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean
  onClose: () => void
  onCreated: () => void
}) {
  const [createSale, { isLoading: submitting }] = useCreateSaleMutation()

  const { data: customersData, isLoading: loadingCustomers } = useGetCustomersQuery(
    { limit: 200 },
    { skip: !visible }
  )
  const { data: productsData, isLoading: loadingProducts } = useGetProductsQuery(undefined, {
    skip: !visible,
  })

  const customers = customersData?.customers || customersData || []
  const products = productsData?.products || productsData || []

  const [customerId, setCustomerId] = useState('')
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false)

  const [keyCounter, setKeyCounter] = useState(0)
  const nextKey = () => {
    const n = keyCounter + 1
    setKeyCounter(n)
    return `k-${n}`
  }

  const [items, setItems] = useState<DraftItem[]>(() => [
    {
      key: 'k-1',
      product: '',
      productName: '',
      productSku: '',
      costPrice: 0,
      defaultPrice: 0,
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
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'bank' | 'credit' | 'other'>(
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

  const estimatedProfit = items.reduce((s, it, idx) => {
    const qty = num(it.quantity)
    const lineCost = qty * it.costPrice
    const ratio = subtotal > 0 ? (subtotal - discountAmount) / subtotal : 1
    const discountedSub = lineSubtotals[idx] * ratio
    return s + (discountedSub - lineCost)
  }, 0)

  const resetForm = () => {
    setCustomerId('')
    setCustomerPickerOpen(false)
    setItems([
      {
        key: `k-${Date.now()}`,
        product: '',
        productName: '',
        productSku: '',
        costPrice: 0,
        defaultPrice: 0,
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
        costPrice: 0,
        defaultPrice: 0,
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

    items.forEach((it, idx) => {
      if (!it.product) next[`item-${idx}-product`] = 'Pick a product'
      if (num(it.quantity) <= 0) next[`item-${idx}-quantity`] = 'Qty > 0'
      if (num(it.price) < 0 || it.price === '') next[`item-${idx}-price`] = 'Price required'
    })

    const isCredit = num(paidAmount) < grandTotal
    if (isCredit && !customerId) {
      next.customer = 'Credit/partial sales require a customer'
    }

    if (num(paidAmount) < 0) next.paid = 'Cannot be negative'
    if (num(paidAmount) > grandTotal) next.paid = 'Exceeds grand total'

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    const payload = {
      customer: customerId || undefined,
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
      await createSale(payload).unwrap()
      Alert.alert('Success', 'Sale created successfully')
      onCreated()
      handleClose()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to create sale')
    }
  }

  const selectedCustomer = customers.find((c: any) => c._id === customerId)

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
            <Text className="text-[16px] font-bold text-gray-900">New Sale</Text>
            <View className="w-9" />
          </View>

          <KeyboardAwareScrollView
            enableOnAndroid
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          >
            <Text className="text-[12px] font-bold text-gray-500 uppercase tracking-wider mb-2">
              Customer
            </Text>
            <TouchableOpacity
              className={`flex-row items-center justify-between bg-gray-50 border rounded-xl px-4 h-[52px] mb-1 ${
                errors.customer ? 'border-red-300' : 'border-gray-200'
              }`}
              onPress={() => setCustomerPickerOpen((s) => !s)}
              disabled={loadingCustomers}
            >
              <Text
                className={`text-[14px] ${selectedCustomer ? 'text-gray-900' : 'text-gray-400'}`}
                numberOfLines={1}
              >
                {loadingCustomers
                  ? 'Loading customers…'
                  : selectedCustomer?.name || 'Walk-in Customer'}
              </Text>
              <Ionicons
                name={customerPickerOpen ? 'chevron-up' : 'chevron-down'}
                size={18}
                color="#9CA3AF"
              />
            </TouchableOpacity>
            {errors.customer ? (
              <Text className="text-[11px] text-red-500 mb-3">{errors.customer}</Text>
            ) : (
              <View className="mb-3" />
            )}

            {customerPickerOpen && (
              <View className="bg-white border border-gray-200 rounded-xl mb-4 overflow-hidden">
                <TouchableOpacity
                  className={`px-4 py-3 border-b border-gray-100 ${
                    !customerId ? 'bg-violet-50' : ''
                  }`}
                  onPress={() => {
                    setCustomerId('')
                    setCustomerPickerOpen(false)
                    setErrors((p) => {
                      const n = { ...p }
                      delete n.customer
                      return n
                    })
                  }}
                >
                  <Text className="text-[14px] text-gray-900">Walk-in Customer</Text>
                  <Text className="text-[11px] text-gray-500 mt-0.5">No account · Cash only</Text>
                </TouchableOpacity>

                {customers.map((c: any) => {
                  const isSel = c._id === customerId
                  const bal = Number(c.currentBalance || 0)
                  return (
                    <TouchableOpacity
                      key={c._id}
                      className={`px-4 py-3 border-b border-gray-100 ${
                        isSel ? 'bg-violet-50' : ''
                      }`}
                      onPress={() => {
                        setCustomerId(c._id)
                        setCustomerPickerOpen(false)
                        setErrors((p) => {
                          const n = { ...p }
                          delete n.customer
                          return n
                        })
                      }}
                    >
                      <View className="flex-row items-center justify-between">
                        <Text
                          className={`text-[14px] flex-1 ${
                            isSel ? 'text-violet-600 font-semibold' : 'text-gray-900'
                          }`}
                          numberOfLines={1}
                        >
                          {c.name}
                        </Text>
                        {bal !== 0 && (
                          <Text
                            className={`text-[11px] font-semibold ml-2 ${
                              bal > 0 ? 'text-rose-600' : 'text-emerald-600'
                            }`}
                          >
                            {bal > 0 ? 'Due ' : 'Adv '}
                            {formatPKR(Math.abs(bal))}
                          </Text>
                        )}
                      </View>
                      {c.phone ? (
                        <Text className="text-[11px] text-gray-500 mt-0.5">{c.phone}</Text>
                      ) : null}
                    </TouchableOpacity>
                  )
                })}
              </View>
            )}

            <View className="flex-row items-center justify-between mb-2 mt-2">
              <Text className="text-[12px] font-bold text-gray-500 uppercase tracking-wider">
                Items *
              </Text>
              <TouchableOpacity onPress={addItem} className="flex-row items-center">
                <Ionicons name="add-circle-outline" size={18} color="#8B5CF6" />
                <Text className="text-violet-600 text-[12px] font-bold ml-1">Add Item</Text>
              </TouchableOpacity>
            </View>

            {items.map((it, idx) => {
              const sellingBelowCost = it.product && num(it.price) < it.costPrice
              return (
                <View
                  key={it.key}
                  className="bg-gray-50 rounded-2xl border border-gray-200 p-3 mb-3"
                >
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
                      <View className="flex-row items-center gap-2">
                        <Text className="text-[10px] text-gray-400">
                          Stock: {it.productSku || '—'}
                        </Text>
                      </View>
                    ) : (
                      <Ionicons name="chevron-down" size={16} color="#9CA3AF" />
                    )}
                  </TouchableOpacity>

                  {it.product ? (
                    <View className="flex-row items-center mb-2">
                      <View className="flex-row items-center bg-blue-50 px-2 py-0.5 rounded-full">
                        <Ionicons name="cube-outline" size={10} color="#3B82F6" />
                        <Text className="text-[10px] font-bold text-blue-700 ml-1">
                          Cost {formatPKR(it.costPrice)}
                        </Text>
                      </View>
                      {sellingBelowCost ? (
                        <View className="flex-row items-center bg-rose-50 px-2 py-0.5 rounded-full ml-2">
                          <Ionicons name="alert-circle" size={10} color="#F43F5E" />
                          <Text className="text-[10px] font-bold text-rose-700 ml-1">
                            Below cost
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  ) : null}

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
                        onChangeText={(t) =>
                          updateItem(it.key, { price: t.replace(/[^0-9.]/g, '') })
                        }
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
                      <Text className="font-bold text-gray-900">
                        {formatPKR(lineSubtotals[idx])}
                      </Text>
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
              )
            })}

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
                        ? 'bg-violet-500 border-violet-500'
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
              {(['cash', 'card', 'bank', 'credit', 'other'] as const).map((m) => {
                const active = paymentMethod === m
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setPaymentMethod(m)}
                    className={`px-3.5 h-9 rounded-full items-center justify-center ${
                      active ? 'bg-violet-500' : 'bg-white border border-gray-200'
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
                className="w-20 items-center justify-center bg-violet-50 border-t border-b border-r border-violet-200 rounded-r-xl"
                onPress={() => setPaidAmount(String(grandTotal))}
              >
                <Text className="text-violet-700 text-[11px] font-bold">Pay All</Text>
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

            <View className="bg-violet-50 rounded-2xl p-4 mb-4">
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
              <View className="h-[1px] bg-violet-200 my-2" />
              <View className="flex-row justify-between mb-1.5">
                <Text className="text-[13px] font-bold text-gray-900">Grand Total</Text>
                <Text className="text-[14px] font-bold text-violet-700">
                  {formatPKR(grandTotal)}
                </Text>
              </View>
              <View className="flex-row justify-between mb-1.5">
                <Text className="text-[12px] text-gray-600">Remaining</Text>
                <Text
                  className={`text-[12px] font-semibold ${
                    remainingAmount > 0 ? 'text-rose-600' : 'text-gray-900'
                  }`}
                >
                  {formatPKR(remainingAmount)}
                </Text>
              </View>
              {items.some((i) => i.product) && (
                <>
                  <View className="h-[1px] bg-violet-200 my-2" />
                  <View className="flex-row justify-between">
                    <Text className="text-[12px] text-gray-600">Estimated Profit</Text>
                    <Text
                      className={`text-[13px] font-bold ${
                        estimatedProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {estimatedProfit >= 0 ? '+' : '−'}
                      {formatPKR(Math.abs(estimatedProfit))}
                    </Text>
                  </View>
                </>
              )}
            </View>

            <TouchableOpacity
              className={`flex-row items-center justify-center h-14 rounded-[14px] gap-2 ${
                submitting ? 'bg-violet-300' : 'bg-violet-500'
              }`}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text className="text-white text-base font-semibold">Create Sale</Text>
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
                  <ActivityIndicator color="#8B5CF6" />
                </View>
              ) : filteredProducts.length === 0 ? (
                <View className="py-10 items-center">
                  <Ionicons name="cube-outline" size={28} color="#9CA3AF" />
                  <Text className="text-[13px] text-gray-500 mt-2">No products found</Text>
                </View>
              ) : (
                filteredProducts.map((p: any) => {
                  const stock = p.currentStock ?? p.stock ?? 0
                  const disabled = stock <= 0
                  const sellingPrice = p.sellingPrice ?? 0
                  const cost = p.purchasePrice ?? 0

                  return (
                    <TouchableOpacity
                      key={p._id}
                      disabled={disabled}
                      className={`flex-row items-center justify-between py-3 border-b border-gray-100 ${
                        disabled ? 'opacity-40' : ''
                      }`}
                      onPress={() => {
                        if (!pickerFor) return
                        updateItem(pickerFor, {
                          product: p._id,
                          productName: p.name,
                          productSku: p.sku || '',
                          costPrice: cost,
                          defaultPrice: sellingPrice,
                          price: sellingPrice !== undefined ? String(sellingPrice) : '',
                        })
                        setErrors((prev) => {
                          const n = { ...prev }
                          Object.keys(n).forEach((k) => {
                            if (k.startsWith('item-') && k.endsWith('-product')) delete n[k]
                          })
                          return n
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
                        <View className="flex-row items-center mt-1 gap-2">
                          <Text className="text-[10px] text-gray-400">Stock: {stock}</Text>
                          <Text className="text-[10px] text-blue-600">Cost: {formatPKR(cost)}</Text>
                        </View>
                      </View>
                      <Text className="text-[12px] font-semibold text-violet-600">
                        {formatPKR(sellingPrice)}
                      </Text>
                    </TouchableOpacity>
                  )
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Modal>
  )
}

// ================================================================
// MAIN SCREEN
// ================================================================
export default function SalesScreen() {
  // ---------- ALL useState HOOKS ----------
  const [mode, setMode] = useState<ScreenMode>('list')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | SaleStatus>('all')

  const [cancelModal, setCancelModal] = useState<{
    open: boolean
    id: string
    invoice: string
  }>({ open: false, id: '', invoice: '' })
  const [cancelReason, setCancelReason] = useState('')

  // ---------- ALL QUERY / MUTATION HOOKS ----------
  const {
    data: salesData,
    isLoading,
    isFetching,
    refetch,
  } = useGetSalesQuery({
    paymentStatus: paymentFilter !== 'all' ? paymentFilter : undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    limit: 50,
  })

  const { data: searchData, isFetching: searching } = useSearchSalesQuery(query, {
    skip: query.trim().length === 0,
  })

  const { data: customersData, refetch: refetchCustomers } = useGetCustomersQuery({
    limit: 500,
  })

  const { data: singleData } = useGetSaleQuery(selectedId!, { skip: !selectedId })

  const [cancelSale, { isLoading: cancelling }] = useCancelSaleMutation()

  // ---------- ALL useMemo HOOKS ----------
  const sales: Sale[] = useMemo(() => {
    if (query.trim()) return searchData?.sales || []
    return salesData?.sales || []
  }, [query, searchData, salesData])

  const customers = useMemo(() => customersData?.customers || customersData || [], [customersData])

  const selectedSale: Sale | null = useMemo(() => {
    if (query.trim()) {
      return sales.find((s) => s._id === selectedId) ?? null
    }
    return singleData?.sale ?? sales.find((s) => s._id === selectedId) ?? null
  }, [singleData, sales, selectedId, query])

  const totalDue = useMemo(
    () =>
      customers.reduce(
        (sum: number, c: any) => sum + Math.max(0, Number(c.currentBalance || 0)),
        0
      ),
    [customers]
  )

  const totalProfit = useMemo(
    () =>
      sales
        .filter((s) => s.status === 'completed')
        .reduce((sum, s) => sum + (s.totalProfit || 0), 0),
    [sales]
  )

  // ---------- Plain handlers ----------
  const promptCancel = (id: string, invoiceNumber: string) => {
    setCancelReason('')
    setCancelModal({ open: true, id, invoice: invoiceNumber })
  }

  const confirmCancel = async () => {
    const { id } = cancelModal
    if (!id) return
    try {
      await cancelSale({ id, reason: cancelReason || '' }).unwrap()
      setCancelModal({ open: false, id: '', invoice: '' })
      setCancelReason('')
      Alert.alert('Success', 'Sale cancelled')
      refetch()
      refetchCustomers()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to cancel sale')
    }
  }

  const closeCancelModal = () => {
    setCancelModal({ open: false, id: '', invoice: '' })
    setCancelReason('')
  }

  const handleRefresh = () => {
    refetch()
    refetchCustomers()
  }

  // ---------- Cancel Sale Reason Modal (rendered in BOTH views) ----------
  const cancelSaleModal = (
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
              <Text className="text-[16px] font-bold text-gray-900">Cancel Sale</Text>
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
            placeholder="e.g. Customer changed mind, duplicate entry"
            placeholderTextColor="#9CA3AF"
            value={cancelReason}
            onChangeText={setCancelReason}
            multiline
            numberOfLines={3}
            style={{ minHeight: 80, textAlignVertical: 'top' }}
          />

          <View className="bg-rose-50 border border-rose-100 rounded-xl px-4 py-3 mb-4 mt-3">
            <Text className="text-[12px] text-rose-700">
              Stock will be restored and the customer&apos;s balance will be adjusted automatically.
              This action cannot be undone.
            </Text>
          </View>

          <View className="flex-row gap-3">
            <TouchableOpacity
              className="flex-1 items-center justify-center rounded-2xl bg-gray-100 py-4"
              onPress={closeCancelModal}
              disabled={cancelling}
            >
              <Text className="text-gray-700 text-[14px] font-semibold">Keep Sale</Text>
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
                  <Text className="text-white text-[14px] font-bold">Cancel Sale</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )

  // ============================================================
  // EARLY RETURNS
  // ============================================================
  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#8B5CF6" />
        <Text className="text-gray-500 mt-3 text-[13px]">Loading sales…</Text>
      </SafeAreaView>
    )
  }

  // ================================================================
  // DETAILS  — wrap in fragment so the cancel modal renders here too
  // ================================================================
  if (mode === 'details' && selectedSale) {
    const s = selectedSale
    const isCancelled = s.status === 'cancelled'
    const isReturned = s.status === 'returned'
    const isInactive = isCancelled || isReturned

    const customerBalance =
      typeof s.customer === 'object' && s.customer
        ? (customers.find((c: any) => c._id === (s.customer as any)._id)?.currentBalance ?? 0)
        : 0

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
            <Text className="text-[16px] font-bold text-gray-900">Sale Details</Text>
            <View className="w-10" />
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
            <View className="items-center mb-6">
              <View className="w-20 h-20 rounded-2xl bg-violet-50 items-center justify-center mb-3">
                <Ionicons name="receipt-outline" size={36} color="#8B5CF6" />
              </View>
              <Text className="text-[20px] font-bold text-gray-900 text-center">
                {s.invoiceNumber}
              </Text>
              <Text className="text-[12px] text-gray-500 mt-1">
                {formatDate(s.createdAt)} · {formatTime(s.createdAt)}
              </Text>
              <View className="flex-row items-center mt-2 gap-2">
                <PaymentBadge status={s.paymentStatus} />
                {isInactive && <StatusBadge status={s.status} />}
              </View>
            </View>

            <View className="flex-row gap-3 mb-4">
              <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-4">
                <Text className="text-[11px] font-medium text-gray-500 mb-1">Grand Total</Text>
                <Text className="text-[18px] font-bold text-gray-900">
                  {formatPKR(s.grandTotal)}
                </Text>
              </View>
              <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-4">
                <Text className="text-[11px] font-medium text-gray-500 mb-1">Profit</Text>
                <Text
                  className={`text-[18px] font-bold ${
                    s.totalProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {s.totalProfit >= 0 ? '+' : '−'}
                  {formatPKR(Math.abs(s.totalProfit))}
                </Text>
                <Text className="text-[10px] text-gray-500 mt-0.5">
                  Margin {s.profitMargin.toFixed(1)}%
                </Text>
              </View>
            </View>

            <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
              <Text className="text-[13px] font-bold text-gray-900 mb-3">Customer</Text>
              <InfoRow icon="person-outline" label="Name" value={getCustomerName(s)} />
              <InfoRow
                icon="call-outline"
                label="Phone"
                value={
                  typeof s.customer === 'object' && s.customer?.phone
                    ? s.customer.phone
                    : s.customerPhone || '—'
                }
              />
              {typeof s.customer === 'object' && s.customer?.email ? (
                <InfoRow icon="mail-outline" label="Email" value={s.customer.email} />
              ) : null}
              <InfoRow
                icon="cash-outline"
                label="Sale Type"
                value={s.saleType.charAt(0).toUpperCase() + s.saleType.slice(1)}
                isLast
              />
            </View>

            <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
              <Text className="text-[13px] font-bold text-gray-900 mb-3">
                Items ({s.items.length})
              </Text>
              {s.items.map((it, idx) => (
                <View
                  key={idx}
                  className={`py-3 ${idx !== s.items.length - 1 ? 'border-b border-gray-100' : ''}`}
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
                  <View className="flex-row items-center flex-wrap">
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
                  <View className="flex-row items-center mt-1 gap-2">
                    <View className="bg-blue-50 px-2 py-0.5 rounded-full">
                      <Text className="text-[10px] font-bold text-blue-700">
                        Cost {formatPKR(it.costPrice)}
                      </Text>
                    </View>
                    <View
                      className={`px-2 py-0.5 rounded-full ${
                        it.profit >= 0 ? 'bg-emerald-50' : 'bg-rose-50'
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-bold ${
                          it.profit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {it.profit >= 0 ? '+' : '−'}
                        {formatPKR(Math.abs(it.profit))}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>

            <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
              <Text className="text-[13px] font-bold text-gray-900 mb-3">Summary</Text>
              <InfoRow icon="receipt-outline" label="Subtotal" value={formatPKR(s.subtotal)} />
              <InfoRow
                icon="pricetag-outline"
                label={`Discount ${s.discountType === 'percent' ? '(%)' : ''}`}
                value={`-${formatPKR(s.discount)}`}
              />
              <InfoRow icon="calculator-outline" label="Tax" value={formatPKR(s.tax)} />
              <InfoRow
                icon="cash-outline"
                label="Paid"
                value={formatPKR(s.paidAmount)}
                highlight="positive"
              />
              <InfoRow
                icon="wallet-outline"
                label="Invoice Remaining"
                value={formatPKR(s.remainingAmount)}
                highlight={s.remainingAmount > 0 ? 'negative' : undefined}
              />
              {typeof s.customer === 'object' && s.customer ? (
                <InfoRow
                  icon="person-outline"
                  label="Customer Balance"
                  value={formatPKR(customerBalance)}
                  highlight={customerBalance > 0 ? 'negative' : undefined}
                  isLast
                />
              ) : (
                <InfoRow icon="person-outline" label="Customer Balance" value="—" isLast />
              )}
            </View>

            <View className="bg-emerald-50 rounded-2xl p-4 mb-4">
              <Text className="text-[13px] font-bold text-emerald-900 mb-2">Profit Breakdown</Text>
              <View className="flex-row justify-between mb-1">
                <Text className="text-[12px] text-emerald-800">Revenue (after discount)</Text>
                <Text className="text-[12px] font-semibold text-emerald-900">
                  {formatPKR(s.subtotal - s.discount)}
                </Text>
              </View>
              <View className="flex-row justify-between mb-1">
                <Text className="text-[12px] text-emerald-800">Cost of goods</Text>
                <Text className="text-[12px] font-semibold text-emerald-900">
                  − {formatPKR(s.totalCost)}
                </Text>
              </View>
              <View className="h-[1px] bg-emerald-200 my-2" />
              <View className="flex-row justify-between">
                <Text className="text-[13px] font-bold text-emerald-900">Net Profit</Text>
                <Text className="text-[14px] font-bold text-emerald-700">
                  {formatPKR(s.totalProfit)}
                </Text>
              </View>
            </View>

            {s.notes ? (
              <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
                <Text className="text-[13px] font-bold text-gray-900 mb-2">Notes</Text>
                <Text className="text-[13px] text-gray-600 leading-5">{s.notes}</Text>
              </View>
            ) : null}

            {!isInactive && (
              <TouchableOpacity
                className={`flex-row items-center justify-center h-14 rounded-[14px] gap-2 mt-2 border ${
                  cancelling ? 'bg-rose-100 border-rose-200' : 'bg-rose-50 border-rose-100'
                }`}
                onPress={() => promptCancel(s._id, s.invoiceNumber)}
                disabled={cancelling}
              >
                {cancelling ? (
                  <ActivityIndicator size="small" color="#F43F5E" />
                ) : (
                  <>
                    <Ionicons name="close-circle-outline" size={18} color="#F43F5E" />
                    <Text className="text-rose-600 text-base font-semibold">Cancel Sale</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </ScrollView>
        </SafeAreaView>
        {cancelSaleModal}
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

  const statusOptions: { key: SaleStatus; label: string }[] = [
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
    { key: 'returned', label: 'Returned' },
  ]

  return (
    <>
      <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
        <View className="px-5 pt-4 pb-3 bg-white">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-1">
              <Text className="text-[24px] font-bold text-gray-900">Sales</Text>
              <View className="flex-row items-center mt-1 flex-wrap">
                <Text className="text-[12px] text-gray-500">{sales.length} total</Text>
                {totalProfit > 0 && (
                  <>
                    <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
                    <View className="flex-row items-center bg-emerald-50 px-2 py-0.5 rounded-full">
                      <Ionicons name="trending-up" size={10} color="#10B981" />
                      <Text className="text-[11px] font-semibold text-emerald-700 ml-1">
                        {formatPKR(totalProfit)} profit
                      </Text>
                    </View>
                  </>
                )}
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
              className="flex-row items-center bg-violet-500 pl-3 pr-4 h-11 rounded-full"
              onPress={() => setMode('add')}
            >
              <View className="w-7 h-7 rounded-full bg-white/20 items-center justify-center mr-2">
                <Ionicons name="add" size={18} color="#FFFFFF" />
              </View>
              <Text className="text-white text-[13px] font-bold">New Sale</Text>
            </TouchableOpacity>
          </View>

          <View className="mb-3">
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="Search by invoice, customer, phone"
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
            {sales.length} result{sales.length !== 1 ? 's' : ''}
          </Text>
        </View>

        <FlatList<Sale>
          data={sales}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
          refreshControl={
            <RefreshControl refreshing={isFetching || searching} onRefresh={handleRefresh} />
          }
          renderItem={({ item }) => (
            <SaleCard
              sale={item}
              onPress={() => {
                setSelectedId(item._id)
                setMode('details')
              }}
            />
          )}
          ListEmptyComponent={
            <View className="items-center justify-center py-16">
              <View className="w-14 h-14 rounded-2xl bg-gray-100 items-center justify-center mb-3">
                <Ionicons name="receipt-outline" size={24} color="#9CA3AF" />
              </View>
              <Text className="text-[14px] font-semibold text-gray-900">No sales found</Text>
              <Text className="text-[12px] text-gray-500 mt-1">
                Try a different search or filter
              </Text>
            </View>
          }
        />

        <CreateSaleModal
          visible={mode === 'add'}
          onClose={() => setMode('list')}
          onCreated={() => {
            refetch()
            refetchCustomers()
          }}
        />
      </SafeAreaView>
      {cancelSaleModal}
    </>
  )
}
