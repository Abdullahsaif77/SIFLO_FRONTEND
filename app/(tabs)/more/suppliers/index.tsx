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
  useGetSuppliersQuery,
  useSearchSuppliersQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useDeleteSupplierMutation,
  useDeactivateSupplierMutation,
  useActivateSupplierMutation,
  useSupplierPaymentsMutation,
} from '../../../../store/api/SuppliersApi'

// ---------- Theme ----------
const THEME = {
  primary: '#14B8A6', // teal-500
  primaryDark: '#0D9488', // teal-600
  primarySoft: '#CCFBF1', // teal-100
  primaryTint: '#F0FDFA', // teal-50
}

// ---------- Types ----------
type SupplierType = 'local' | 'international' | 'wholesale' | 'manufacturer'
type SupplierStatus = 'active' | 'inactive'

type Supplier = {
  _id: string
  name: string
  phone: string
  email?: string
  address?: string
  notes?: string
  company?: string
  taxNumber?: string
  openingBalance: number
  currentBalance: number
  creditLimit: number
  supplierType: SupplierType
  status: SupplierStatus
  lastTransactionAt?: string | null
  createdAt: string
}

type SupplierFormValues = {
  name: string
  phone: string
  email: string
  address: string
  notes: string
  company: string
  taxNumber: string
  openingBalance: number
  creditLimit: number
  supplierType: SupplierType
}

type PaymentFormValues = {
  amount: number
  paymentMethod: 'cash' | 'card' | 'bank' | 'cheque' | 'other'
  reference: string
  description: string
}

type ScreenMode = 'list' | 'details' | 'add' | 'edit'
type SortKey = 'name' | 'balance' | 'recent'

const SUPPLIER_TYPES: SupplierType[] = ['local', 'international', 'wholesale', 'manufacturer']
const PAYMENT_METHODS = ['cash', 'card', 'bank', 'cheque', 'other'] as const

// ---------- Helpers ----------
function formatPKR(amount: number): string {
  return `Rs ${Number(amount || 0).toLocaleString('en-PK', {
    maximumFractionDigits: 2,
  })}`
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function getAvatarColor(name: string): string {
  const palette = ['#14B8A6', '#F59E0B', '#3B82F6', '#8B5CF6', '#EC4899', '#F97316', '#6366F1']
  const idx = (name?.charCodeAt(0) || 0) % palette.length
  return palette[idx]
}

function balanceLabel(supplier: Supplier): { label: string; tone: string; bg: string } {
  const bal = supplier.currentBalance
  if (bal > 0) {
    return {
      label: `Payable ${formatPKR(bal)}`,
      tone: 'text-amber-700',
      bg: 'bg-amber-50',
    }
  }
  if (bal < 0) {
    return {
      label: `Advance ${formatPKR(Math.abs(bal))}`,
      tone: 'text-emerald-700',
      bg: 'bg-emerald-50',
    }
  }
  return { label: 'Settled', tone: 'text-gray-600', bg: 'bg-gray-100' }
}

// ---------- Small UI pieces ----------
function StatusPill({ status }: { status: SupplierStatus }) {
  const tone =
    status === 'active'
      ? { bg: 'bg-teal-50', text: 'text-teal-700', label: 'Active' }
      : { bg: 'bg-gray-100', text: 'text-gray-600', label: 'Inactive' }
  return (
    <View className={`px-2 py-1 rounded-full ${tone.bg}`}>
      <Text className={`text-[10px] font-bold ${tone.text}`}>{tone.label}</Text>
    </View>
  )
}

function TypePill({ type }: { type: SupplierType }) {
  const tone =
    type === 'international'
      ? { bg: 'bg-purple-50', text: 'text-purple-700' }
      : type === 'wholesale'
        ? { bg: 'bg-blue-50', text: 'text-blue-700' }
        : type === 'manufacturer'
          ? { bg: 'bg-orange-50', text: 'text-orange-700' }
          : { bg: 'bg-gray-100', text: 'text-gray-700' }
  return (
    <View className={`px-2 py-1 rounded-full ${tone.bg}`}>
      <Text className={`text-[10px] font-bold ${tone.text} uppercase`}>{type}</Text>
    </View>
  )
}

function SupplierCard({ supplier, onPress }: { supplier: Supplier; onPress: () => void }) {
  const color = getAvatarColor(supplier.name)
  const bal = balanceLabel(supplier)
  const inactive = supplier.status === 'inactive'

  return (
    <TouchableOpacity
      className={`flex-row items-center bg-white rounded-2xl border p-3 mb-2 ${
        inactive ? 'border-gray-200 opacity-70' : 'border-gray-100'
      }`}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View
        className="w-14 h-14 rounded-xl items-center justify-center mr-3"
        style={{ backgroundColor: `${color}15` }}
      >
        <Ionicons name="business-outline" size={24} color={color} />
      </View>

      <View className="flex-1">
        <View className="flex-row items-center">
          <Text className="text-[14px] font-semibold text-gray-900 flex-1" numberOfLines={1}>
            {supplier.name}
          </Text>
          {inactive && <StatusPill status={supplier.status} />}
        </View>

        {supplier.company ? (
          <Text className="text-[11px] text-gray-500 mt-0.5" numberOfLines={1}>
            {supplier.company}
          </Text>
        ) : null}

        <View className="flex-row items-center mt-0.5">
          <Ionicons name="call-outline" size={11} color="#9CA3AF" />
          <Text className="text-[11px] text-gray-500 ml-1">{supplier.phone}</Text>
          <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
          <TypePill type={supplier.supplierType} />
        </View>

        <View className="flex-row items-center mt-1.5">
          <View className={`px-2 py-1 rounded-full ${bal.bg}`}>
            <Text className={`text-[10px] font-bold ${bal.tone}`}>{bal.label}</Text>
          </View>
        </View>
      </View>

      <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
    </TouchableOpacity>
  )
}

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
              isActive ? 'bg-teal-500' : 'bg-white border border-gray-200'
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

function FormField({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <View className="mb-4">
      <Text className="text-[13px] font-semibold text-gray-700 mb-2">{label}</Text>
      <View className="flex-row items-center bg-gray-50 border border-gray-200 rounded-xl px-[14px] h-[52px] gap-1">
        {children}
      </View>
      {error ? <Text className="text-[12px] text-red-500 mt-1">{error}</Text> : null}
    </View>
  )
}

function PickerField({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  onChange: (v: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <View className="mb-4">
      <Text className="text-[13px] font-semibold text-gray-700 mb-2">{label}</Text>
      <TouchableOpacity
        className="flex-row items-center justify-between bg-gray-50 border border-gray-200 rounded-xl px-[14px] h-[52px]"
        activeOpacity={0.7}
        onPress={() => setOpen((s) => !s)}
      >
        <Text className="text-[15px] text-gray-900 capitalize">{value}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color="#9CA3AF" />
      </TouchableOpacity>
      {open && (
        <View className="bg-white border border-gray-200 rounded-xl mt-2 overflow-hidden">
          {options.map((opt, i) => (
            <TouchableOpacity
              key={opt}
              className={`px-4 py-3 ${
                i !== options.length - 1 ? 'border-b border-gray-100' : ''
              } ${opt === value ? 'bg-teal-50' : ''}`}
              onPress={() => {
                onChange(opt)
                setOpen(false)
              }}
              activeOpacity={0.6}
            >
              <Text
                className={`text-[14px] capitalize ${
                  opt === value ? 'text-teal-600 font-semibold' : 'text-gray-900'
                }`}
              >
                {opt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  )
}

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
      <View className="flex-row items-center flex-1">
        <Ionicons name={icon} size={16} color="#9CA3AF" />
        <Text className="text-[13px] text-gray-500 ml-2">{label}</Text>
      </View>
      <Text className="text-[13px] font-semibold text-gray-900 ml-2" numberOfLines={1}>
        {value}
      </Text>
    </View>
  )
}

// ---------- Supplier Form ----------
function SupplierForm({
  initialValues,
  submitLabel,
  submitting,
  onSubmit,
}: {
  initialValues?: Partial<SupplierFormValues>
  submitLabel: string
  submitting?: boolean
  onSubmit: (values: SupplierFormValues) => void
}) {
  const empty: SupplierFormValues = {
    name: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
    company: '',
    taxNumber: '',
    openingBalance: 0,
    creditLimit: 0,
    supplierType: 'local',
  }

  const [values, setValues] = useState<SupplierFormValues>({
    ...empty,
    ...initialValues,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = <K extends keyof SupplierFormValues>(key: K, val: SupplierFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: val }))
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  const handleSubmit = () => {
    const next: Record<string, string> = {}
    if (!values.name.trim()) next.name = 'Name is required'
    if (!values.phone.trim()) next.phone = 'Phone is required'
    if (values.phone.trim() && !/^[0-9+\-\s]{7,20}$/.test(values.phone.trim())) {
      next.phone = 'Invalid phone number'
    }
    if (values.email && !/^[\w.-]+@[\w.-]+\.\w+$/.test(values.email)) {
      next.email = 'Invalid email'
    }
    if (Object.keys(next).length > 0) {
      setErrors(next)
      return
    }
    onSubmit(values)
  }

  return (
    <View>
      <FormField label="Supplier Name" error={errors.name}>
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="e.g. Ali Brothers"
          placeholderTextColor="#9CA3AF"
          value={values.name}
          onChangeText={(t) => set('name', t)}
        />
      </FormField>

      <FormField label="Company">
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="Optional (e.g. Ali Brothers Trading Co.)"
          placeholderTextColor="#9CA3AF"
          value={values.company}
          onChangeText={(t) => set('company', t)}
        />
      </FormField>

      <FormField label="Phone" error={errors.phone}>
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="e.g. 0300-1234567"
          placeholderTextColor="#9CA3AF"
          value={values.phone}
          onChangeText={(t) => set('phone', t)}
          keyboardType="phone-pad"
        />
      </FormField>

      <FormField label="Email" error={errors.email}>
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="Optional"
          placeholderTextColor="#9CA3AF"
          value={values.email}
          onChangeText={(t) => set('email', t)}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
      </FormField>

      <FormField label="Address">
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="Optional"
          placeholderTextColor="#9CA3AF"
          value={values.address}
          onChangeText={(t) => set('address', t)}
        />
      </FormField>

      <FormField label="Tax Number">
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="Optional (e.g. NTN-1234567)"
          placeholderTextColor="#9CA3AF"
          value={values.taxNumber}
          onChangeText={(t) => set('taxNumber', t)}
          autoCapitalize="characters"
          autoCorrect={false}
        />
      </FormField>

      <View className="flex-row gap-3">
        <View className="flex-1">
          <FormField label="Opening Balance (PKR)">
            <Text className="text-[15px] text-gray-400 mr-1">Rs</Text>
            <TextInput
              className="flex-1 text-[15px] text-gray-900 py-0"
              placeholder="0"
              placeholderTextColor="#9CA3AF"
              value={values.openingBalance === 0 ? '' : String(values.openingBalance)}
              onChangeText={(t) => set('openingBalance', Number(t) || 0)}
              keyboardType="decimal-pad"
            />
          </FormField>
        </View>
        <View className="flex-1">
          <FormField label="Credit Limit (PKR)">
            <Text className="text-[15px] text-gray-400 mr-1">Rs</Text>
            <TextInput
              className="flex-1 text-[15px] text-gray-900 py-0"
              placeholder="0"
              placeholderTextColor="#9CA3AF"
              value={values.creditLimit === 0 ? '' : String(values.creditLimit)}
              onChangeText={(t) => set('creditLimit', Number(t) || 0)}
              keyboardType="decimal-pad"
            />
          </FormField>
        </View>
      </View>

      <PickerField
        label="Supplier Type"
        value={values.supplierType}
        options={SUPPLIER_TYPES}
        onChange={(v) => set('supplierType', v as SupplierType)}
      />

      <FormField label="Notes">
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="Optional notes"
          placeholderTextColor="#9CA3AF"
          value={values.notes}
          onChangeText={(t) => set('notes', t)}
        />
      </FormField>

      <TouchableOpacity
        className={`flex-row items-center justify-center h-14 rounded-[14px] gap-2 mt-4 ${
          submitting ? 'bg-teal-300' : 'bg-teal-500'
        }`}
        activeOpacity={0.85}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Text className="text-white text-base font-semibold tracking-[0.3px]">
              {submitLabel}
            </Text>
            <Ionicons name="checkmark-outline" size={18} color="#FFFFFF" />
          </>
        )}
      </TouchableOpacity>
    </View>
  )
}

// ---------- Payment Form ----------
function PaymentForm({
  supplier,
  submitLabel,
  submitting,
  onSubmit,
}: {
  supplier: Supplier
  submitLabel: string
  submitting?: boolean
  onSubmit: (values: PaymentFormValues) => void
}) {
  const empty: PaymentFormValues = {
    amount: 0,
    paymentMethod: 'cash',
    reference: '',
    description: '',
  }

  const [values, setValues] = useState<PaymentFormValues>(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = <K extends keyof PaymentFormValues>(key: K, val: PaymentFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: val }))
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  const handleSubmit = () => {
    const next: Record<string, string> = {}
    if (values.amount <= 0) next.amount = 'Amount must be positive'
    if (values.amount > supplier.currentBalance) {
      next.amount = `Cannot exceed payable (${formatPKR(supplier.currentBalance)})`
    }
    if (Object.keys(next).length > 0) {
      setErrors(next)
      return
    }
    onSubmit(values)
  }

  return (
    <View>
      <View className="bg-amber-50 rounded-2xl p-4 mb-4 border border-amber-100">
        <Text className="text-[11px] font-medium text-amber-600 mb-1">Payable to Supplier</Text>
        <Text className="text-[22px] font-bold text-amber-700">
          {formatPKR(supplier.currentBalance)}
        </Text>
      </View>

      <FormField label="Payment Amount (PKR)" error={errors.amount}>
        <Text className="text-[15px] text-gray-400 mr-1">Rs</Text>
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="0"
          placeholderTextColor="#9CA3AF"
          value={values.amount === 0 ? '' : String(values.amount)}
          onChangeText={(t) => set('amount', Number(t) || 0)}
          keyboardType="decimal-pad"
        />
      </FormField>

      <PickerField
        label="Payment Method"
        value={values.paymentMethod}
        options={[...PAYMENT_METHODS]}
        onChange={(v) => set('paymentMethod', v as PaymentFormValues['paymentMethod'])}
      />

      <FormField label="Reference">
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="Optional (e.g. cheque no.)"
          placeholderTextColor="#9CA3AF"
          value={values.reference}
          onChangeText={(t) => set('reference', t)}
        />
      </FormField>

      <FormField label="Description">
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="Optional notes"
          placeholderTextColor="#9CA3AF"
          value={values.description}
          onChangeText={(t) => set('description', t)}
        />
      </FormField>

      <TouchableOpacity
        className={`flex-row items-center justify-center h-14 rounded-[14px] gap-2 mt-4 ${
          submitting ? 'bg-teal-300' : 'bg-teal-500'
        }`}
        activeOpacity={0.85}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Text className="text-white text-base font-semibold tracking-[0.3px]">
              {submitLabel}
            </Text>
            <Ionicons name="checkmark-outline" size={18} color="#FFFFFF" />
          </>
        )}
      </TouchableOpacity>
    </View>
  )
}

// ---------- Main Screen ----------
export default function SuppliersScreen() {
  const [mode, setMode] = useState<ScreenMode>('list')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sort, setSort] = useState<SortKey>('name')
  const [paymentModal, setPaymentModal] = useState(false)

  // ---- API queries ----
  const {
    data: suppliersData,
    isLoading,
    isFetching,
    refetch,
  } = useGetSuppliersQuery({ limit: 200 })

  const { data: searchData, isFetching: searching } = useSearchSuppliersQuery(query, {
    skip: query.trim().length === 0,
  })

  const suppliers: Supplier[] = useMemo(() => {
    if (query.trim()) {
      return searchData?.suppliers || []
    }
    return suppliersData?.suppliers || []
  }, [query, searchData, suppliersData])

  // ---- API mutations ----
  const [createSupplier, { isLoading: creating }] = useCreateSupplierMutation()
  const [updateSupplier, { isLoading: updating }] = useUpdateSupplierMutation()
  const [deleteSupplier] = useDeleteSupplierMutation()
  const [deactivateSupplier] = useDeactivateSupplierMutation()
  const [activateSupplier] = useActivateSupplierMutation()
  const [supplierPayments, { isLoading: paying }] = useSupplierPaymentsMutation()

  // ---- Derived ----
  const selectedSupplier = selectedId ? (suppliers.find((s) => s._id === selectedId) ?? null) : null

  const filtered = useMemo(() => {
    let result = [...suppliers]

    if (typeFilter !== 'all') {
      result = result.filter((s) => s.supplierType === typeFilter)
    }
    if (statusFilter !== 'all') {
      result = result.filter((s) => s.status === statusFilter)
    }

    result.sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name)
      if (sort === 'balance') return b.currentBalance - a.currentBalance
      if (sort === 'recent') {
        const da = a.lastTransactionAt ? new Date(a.lastTransactionAt).getTime() : 0
        const db = b.lastTransactionAt ? new Date(b.lastTransactionAt).getTime() : 0
        return db - da
      }
      return 0
    })

    return result
  }, [suppliers, typeFilter, statusFilter, sort])

  const totalPayable = suppliers
    .filter((s) => s.currentBalance > 0)
    .reduce((sum, s) => sum + s.currentBalance, 0)

  const totalAdvance = suppliers
    .filter((s) => s.currentBalance < 0)
    .reduce((sum, s) => sum + Math.abs(s.currentBalance), 0)

  const activeCount = suppliers.filter((s) => s.status === 'active').length

  // ---- Handlers ----
  const handleCreate = async (values: SupplierFormValues) => {
    try {
      await createSupplier(values).unwrap()
      setMode('list')
      Alert.alert('Success', 'Supplier created successfully')
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to create supplier')
    }
  }

  const handleUpdate = async (values: SupplierFormValues) => {
    if (!selectedId) return
    try {
      await updateSupplier({ id: selectedId, ...values }).unwrap()
      setMode('details')
      Alert.alert('Success', 'Supplier updated successfully')
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to update supplier')
    }
  }

  const handleDelete = (id: string) => {
    Alert.alert('Delete Supplier', 'Are you sure you want to delete this supplier?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteSupplier(id).unwrap()
            setMode('list')
            setSelectedId(null)
            Alert.alert('Success', 'Supplier deleted')
          } catch (err: any) {
            Alert.alert('Error', err?.data?.message || 'Failed to delete supplier')
          }
        },
      },
    ])
  }

  const handleToggleStatus = async (id: string) => {
    const supplier = suppliers.find((s) => s._id === id)
    if (!supplier) return

    const isInactive = supplier.status === 'inactive'
    const action = isInactive ? 'activate' : 'deactivate'

    Alert.alert(
      isInactive ? 'Activate Supplier' : 'Deactivate Supplier',
      `Are you sure you want to ${action} "${supplier.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: isInactive ? 'Activate' : 'Deactivate',
          onPress: async () => {
            try {
              if (isInactive) {
                await activateSupplier(id).unwrap()
              } else {
                await deactivateSupplier(id).unwrap()
              }
              Alert.alert('Success', `Supplier ${isInactive ? 'activated' : 'deactivated'}`)
            } catch (err: any) {
              Alert.alert('Error', err?.data?.message || `Failed to ${action}`)
            }
          },
        },
      ]
    )
  }

  const handlePayment = async (values: PaymentFormValues) => {
    if (!selectedId) return
    try {
      await supplierPayments({
        supplierId: selectedId,
        amount: values.amount,
        paymentMethod: values.paymentMethod,
        reference: values.reference,
        description: values.description,
      }).unwrap()
      setPaymentModal(false)
      Alert.alert('Success', `Payment of ${formatPKR(values.amount)} recorded`)
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to record payment')
    }
  }

  // ---- Loading state ----
  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color={THEME.primary} />
        <Text className="text-gray-500 mt-3 text-[13px]">Loading suppliers…</Text>
      </SafeAreaView>
    )
  }

  // ================================================================
  // ADD
  // ================================================================
  if (mode === 'add') {
    return (
      <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
        <View className="flex-row items-center justify-between px-5 py-3 border-b border-gray-100">
          <TouchableOpacity
            className="w-10 h-10 rounded-full items-center justify-center bg-gray-100"
            onPress={() => setMode('list')}
          >
            <Ionicons name="close" size={22} color="#111827" />
          </TouchableOpacity>
          <Text className="text-[16px] font-bold text-gray-900">New Supplier</Text>
          <View className="w-10" />
        </View>

        <KeyboardAwareScrollView
          enableOnAndroid
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
        >
          <SupplierForm
            submitLabel="Create Supplier"
            submitting={creating}
            onSubmit={handleCreate}
          />
        </KeyboardAwareScrollView>
      </SafeAreaView>
    )
  }

  // ================================================================
  // EDIT
  // ================================================================
  if (mode === 'edit' && selectedSupplier) {
    const initial: Partial<SupplierFormValues> = {
      name: selectedSupplier.name,
      phone: selectedSupplier.phone,
      email: selectedSupplier.email || '',
      address: selectedSupplier.address || '',
      notes: selectedSupplier.notes || '',
      company: selectedSupplier.company || '',
      taxNumber: selectedSupplier.taxNumber || '',
      openingBalance: selectedSupplier.openingBalance,
      creditLimit: selectedSupplier.creditLimit,
      supplierType: selectedSupplier.supplierType,
    }

    return (
      <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
        <View className="flex-row items-center justify-between px-5 py-3 border-b border-gray-100">
          <TouchableOpacity
            className="w-10 h-10 rounded-full items-center justify-center bg-gray-100"
            onPress={() => setMode('details')}
          >
            <Ionicons name="close" size={22} color="#111827" />
          </TouchableOpacity>
          <Text className="text-[16px] font-bold text-gray-900">Edit Supplier</Text>
          <View className="w-10" />
        </View>

        <KeyboardAwareScrollView
          enableOnAndroid
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
        >
          <SupplierForm
            key={selectedSupplier._id}
            initialValues={initial}
            submitLabel="Save Changes"
            submitting={updating}
            onSubmit={handleUpdate}
          />
        </KeyboardAwareScrollView>
      </SafeAreaView>
    )
  }

  // ================================================================
  // DETAILS
  // ================================================================
  if (mode === 'details' && selectedSupplier) {
    const color = getAvatarColor(selectedSupplier.name)
    const bal = balanceLabel(selectedSupplier)
    const overLimit =
      selectedSupplier.creditLimit > 0 &&
      selectedSupplier.currentBalance > selectedSupplier.creditLimit
    const isInactive = selectedSupplier.status === 'inactive'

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
            <Text className="text-[16px] font-bold text-gray-900">Supplier</Text>
            <TouchableOpacity
              className="w-10 h-10 rounded-full items-center justify-center"
              style={{ backgroundColor: THEME.primaryTint }}
              onPress={() => setMode('edit')}
            >
              <Ionicons name="create-outline" size={20} color={THEME.primary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
            <View className="items-center mb-6">
              <View
                className="w-24 h-24 rounded-2xl items-center justify-center mb-3"
                style={{ backgroundColor: `${color}15` }}
              >
                <Ionicons name="business-outline" size={44} color={color} />
              </View>
              <Text className="text-[20px] font-bold text-gray-900 text-center">
                {selectedSupplier.name}
              </Text>
              {selectedSupplier.company ? (
                <Text className="text-[13px] text-gray-600 mt-0.5 text-center">
                  {selectedSupplier.company}
                </Text>
              ) : null}
              <Text className="text-[12px] text-gray-500 mt-1">{selectedSupplier.phone}</Text>
              <View className="flex-row items-center mt-2 gap-2">
                <TypePill type={selectedSupplier.supplierType} />
                <StatusPill status={selectedSupplier.status} />
              </View>
            </View>

            <View className={`rounded-2xl p-5 mb-4 ${bal.bg}`}>
              <Text className="text-[11px] font-medium text-gray-600 mb-1">Current Balance</Text>
              <Text className="text-[26px] font-bold text-gray-900">
                {formatPKR(Math.abs(selectedSupplier.currentBalance))}
              </Text>
              <Text className={`text-[12px] font-semibold mt-1 ${bal.tone}`}>
                {selectedSupplier.currentBalance > 0
                  ? 'You owe this supplier'
                  : selectedSupplier.currentBalance < 0
                    ? 'Advance paid'
                    : 'Account settled'}
              </Text>
            </View>

            {selectedSupplier.creditLimit > 0 && (
              <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
                <View className="flex-row items-center justify-between mb-3">
                  <Text className="text-[13px] font-bold text-gray-900">Credit Limit</Text>
                  <Text
                    className={`text-[14px] font-bold ${
                      overLimit ? 'text-rose-600' : 'text-gray-900'
                    }`}
                  >
                    {formatPKR(selectedSupplier.creditLimit)}
                  </Text>
                </View>
                <View className="h-2 rounded-full bg-gray-100 overflow-hidden">
                  <View
                    className={`h-full ${overLimit ? 'bg-rose-500' : 'bg-teal-500'}`}
                    style={{
                      width: `${Math.min(
                        Math.max(
                          (selectedSupplier.currentBalance / selectedSupplier.creditLimit) * 100,
                          0
                        ),
                        100
                      )}%`,
                    }}
                  />
                </View>
                <Text className="text-[11px] text-gray-500 mt-2">
                  {overLimit
                    ? '⚠️ Over credit limit'
                    : `${(
                        (selectedSupplier.currentBalance / selectedSupplier.creditLimit) *
                        100
                      ).toFixed(1)}% used`}
                </Text>
              </View>
            )}

            <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
              <Text className="text-[13px] font-bold text-gray-900 mb-3">Contact Information</Text>
              <InfoRow
                icon="business-outline"
                label="Company"
                value={selectedSupplier.company || '—'}
              />
              <InfoRow icon="call-outline" label="Phone" value={selectedSupplier.phone} />
              <InfoRow icon="mail-outline" label="Email" value={selectedSupplier.email || '—'} />
              <InfoRow
                icon="location-outline"
                label="Address"
                value={selectedSupplier.address || '—'}
              />
              <InfoRow
                icon="document-outline"
                label="Tax Number"
                value={selectedSupplier.taxNumber || '—'}
              />
              <InfoRow icon="pricetag-outline" label="Type" value={selectedSupplier.supplierType} />
              <InfoRow
                icon="calendar-outline"
                label="Added"
                value={formatDate(selectedSupplier.createdAt)}
              />
              <InfoRow
                icon="time-outline"
                label="Last Transaction"
                value={formatDate(selectedSupplier.lastTransactionAt)}
                isLast
              />
            </View>

            {selectedSupplier.notes ? (
              <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
                <Text className="text-[13px] font-bold text-gray-900 mb-2">Notes</Text>
                <Text className="text-[13px] text-gray-600 leading-5">
                  {selectedSupplier.notes}
                </Text>
              </View>
            ) : null}

            <View className="flex-row gap-3 mb-4">
              <TouchableOpacity
                className="flex-1 flex-row items-center justify-center bg-white h-12 rounded-xl gap-2 border border-gray-200"
                onPress={() => Alert.alert('Purchases', 'Coming soon')}
              >
                <Ionicons name="bag-add-outline" size={16} color="#F59E0B" />
                <Text className="text-gray-800 text-[13px] font-semibold">Purchases</Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-1 flex-row items-center justify-center bg-white h-12 rounded-xl gap-2 border border-gray-200"
                onPress={() => Alert.alert('Returns', 'Coming soon')}
              >
                <Ionicons name="return-down-back-outline" size={16} color="#3B82F6" />
                <Text className="text-gray-800 text-[13px] font-semibold">Returns</Text>
              </TouchableOpacity>
            </View>

            {selectedSupplier.currentBalance > 0 && !isInactive && (
              <TouchableOpacity
                className="flex-row items-center justify-center bg-teal-500 h-14 rounded-[14px] gap-2 mt-2"
                onPress={() => setPaymentModal(true)}
              >
                <Ionicons name="cash-outline" size={18} color="#FFFFFF" />
                <Text className="text-white text-base font-semibold">Record Payment</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              className="flex-row items-center justify-center bg-white h-14 rounded-[14px] gap-2 mt-3 border border-gray-200"
              onPress={() => setMode('edit')}
            >
              <Ionicons name="create-outline" size={18} color="#111827" />
              <Text className="text-gray-900 text-base font-semibold">Edit Supplier</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row items-center justify-center bg-amber-50 h-14 rounded-[14px] gap-2 mt-3 border border-amber-100"
              onPress={() => handleToggleStatus(selectedSupplier._id)}
            >
              <Ionicons
                name={isInactive ? 'play-circle-outline' : 'pause-circle-outline'}
                size={18}
                color="#F59E0B"
              />
              <Text className="text-amber-600 text-base font-semibold">
                {isInactive ? 'Activate Supplier' : 'Deactivate Supplier'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row items-center justify-center bg-rose-50 h-14 rounded-[14px] gap-2 mt-3 border border-rose-100"
              onPress={() => handleDelete(selectedSupplier._id)}
            >
              <Ionicons name="trash-outline" size={18} color="#F43F5E" />
              <Text className="text-rose-600 text-base font-semibold">Delete Supplier</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>

        <Modal
          visible={paymentModal}
          animationType="slide"
          transparent
          onRequestClose={() => setPaymentModal(false)}
        >
          <View className="flex-1 bg-black/40 justify-end">
            <View className="bg-white rounded-t-3xl p-5" style={{ maxHeight: '90%' }}>
              <View className="flex-row items-center justify-between mb-4">
                <Text className="text-[16px] font-bold text-gray-900">Record Payment</Text>
                <TouchableOpacity
                  className="w-9 h-9 rounded-full items-center justify-center bg-gray-100"
                  onPress={() => setPaymentModal(false)}
                >
                  <Ionicons name="close" size={20} color="#111827" />
                </TouchableOpacity>
              </View>

              <KeyboardAwareScrollView
                enableOnAndroid
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: 30 }}
              >
                <PaymentForm
                  supplier={selectedSupplier}
                  submitLabel="Record Payment"
                  submitting={paying}
                  onSubmit={handlePayment}
                />
              </KeyboardAwareScrollView>
            </View>
          </View>
        </Modal>
      </>
    )
  }

  // ================================================================
  // LIST
  // ================================================================
  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
      <View className="px-5 pt-4 pb-3 bg-white">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-1">
            <Text className="text-[24px] font-bold text-gray-900">Suppliers</Text>
            <View className="flex-row items-center mt-1">
              <Text className="text-[12px] text-gray-500">{suppliers.length} total</Text>
              <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
              <Text className="text-[12px] text-teal-600 font-semibold">{activeCount} active</Text>
            </View>
          </View>

          <TouchableOpacity
            className="flex-row items-center bg-teal-500 pl-3 pr-4 h-11 rounded-full"
            onPress={() => setMode('add')}
            activeOpacity={0.85}
          >
            <View className="w-7 h-7 rounded-full bg-white/20 items-center justify-center mr-2">
              <Ionicons name="add" size={18} color="#FFFFFF" />
            </View>
            <Text className="text-white text-[13px] font-bold">Add Supplier</Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row gap-3 mb-3">
          <View className="flex-1 bg-amber-50 rounded-2xl p-3 border border-amber-100">
            <Text className="text-[10px] font-medium text-amber-600 mb-1">Total Payable</Text>
            <Text className="text-[15px] font-bold text-amber-700">{formatPKR(totalPayable)}</Text>
          </View>
          <View className="flex-1 bg-emerald-50 rounded-2xl p-3 border border-emerald-100">
            <Text className="text-[10px] font-medium text-emerald-600 mb-1">Total Advance</Text>
            <Text className="text-[15px] font-bold text-emerald-700">
              {formatPKR(totalAdvance)}
            </Text>
          </View>
        </View>

        <View className="mb-3">
          <SearchBar
            value={query}
            onChangeText={setQuery}
            placeholder="Search by name, phone, or company"
          />
        </View>

        <View className="mb-2">
          <FilterChips
            options={SUPPLIER_TYPES.map((t) => ({
              key: t,
              label: t.charAt(0).toUpperCase() + t.slice(1),
            }))}
            value={typeFilter}
            onChange={setTypeFilter}
            allLabel="All Types"
          />
        </View>

        <View>
          <FilterChips
            options={[
              { key: 'active', label: 'Active' },
              { key: 'inactive', label: 'Inactive' },
            ]}
            value={statusFilter}
            onChange={setStatusFilter}
            allLabel="All Status"
          />
        </View>
      </View>

      <View className="flex-row items-center justify-between px-5 pt-4 pb-2">
        <Text className="text-[12px] text-gray-500">
          {filtered.length} result{filtered.length !== 1 ? 's' : ''}
        </Text>
        <View className="flex-row items-center gap-2">
          {(['name', 'balance', 'recent'] as const).map((s) => (
            <TouchableOpacity
              key={s}
              className={`px-3 py-1.5 rounded-full ${
                sort === s ? 'bg-teal-50' : 'bg-white border border-gray-200'
              }`}
              onPress={() => setSort(s)}
            >
              <Text
                className={`text-[11px] font-semibold capitalize ${
                  sort === s ? 'text-teal-600' : 'text-gray-600'
                }`}
              >
                {s}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList<Supplier>
        data={filtered}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
        refreshControl={<RefreshControl refreshing={isFetching || searching} onRefresh={refetch} />}
        renderItem={({ item }) => (
          <SupplierCard
            supplier={item}
            onPress={() => {
              setSelectedId(item._id)
              setMode('details')
            }}
          />
        )}
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <View className="w-14 h-14 rounded-2xl bg-gray-100 items-center justify-center mb-3">
              <Ionicons name="business-outline" size={24} color="#9CA3AF" />
            </View>
            <Text className="text-[14px] font-semibold text-gray-900">No suppliers found</Text>
            <Text className="text-[12px] text-gray-500 mt-1">Try a different search or filter</Text>
          </View>
        }
      />
    </SafeAreaView>
  )
}
