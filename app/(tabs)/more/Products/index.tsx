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
  useGetProductsQuery,
  useSearchProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useDeactivateProductMutation,
  useActivateProductMutation,
} from '../../../../store/api/ProductsApi'

import {
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
} from '../../../../store/api/CategoryApi'

// ---------- Types ----------
type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock'

type CategoryRef = {
  _id: string
  name: string
  description?: string
}

type Category = {
  _id: string
  name: string
  description?: string
  status?: 'active' | 'inactive'
}

type Product = {
  _id: string
  name: string
  sku: string
  category: CategoryRef | string
  brand: string
  purchasePrice: number
  sellingPrice: number
  wholesalePrice?: number
  currentStock: number
  minimumStockLevel: number
  unit: string
  description?: string
  status?: 'active' | 'inactive' | 'discontinued'
}

type ProductFormValues = {
  name: string
  sku: string
  category: string
  brand: string
  purchasePrice: number
  sellingPrice: number
  currentStock: number
  minimumStockLevel: number
  unit: string
  description: string
}

type CategoryFormValues = {
  name: string
  description: string
}

type ScreenMode = 'list' | 'details' | 'add' | 'edit'
type Tab = 'products' | 'categories'

type CategoryOption = { _id: string; name: string }

// ---------- Helpers ----------
function formatPKR(amount: number): string {
  return `Rs ${Number(amount || 0).toLocaleString('en-PK', {
    maximumFractionDigits: 2,
  })}`
}

function getCategoryName(category: Product['category']): string {
  if (!category) return '—'
  if (typeof category === 'string') return category
  return category.name || '—'
}

function getCategoryId(category: Product['category']): string {
  if (!category) return ''
  if (typeof category === 'string') return category
  return category._id || ''
}

function getStockStatus(product: Product): StockStatus {
  const stock = product.currentStock ?? 0
  const min = product.minimumStockLevel ?? 0
  if (stock === 0) return 'out_of_stock'
  if (stock <= min) return 'low_stock'
  return 'in_stock'
}

function stockLabel(status: StockStatus): string {
  if (status === 'in_stock') return 'In Stock'
  if (status === 'low_stock') return 'Low Stock'
  return 'Out of Stock'
}

function getColor(product: Product): string {
  const palette = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#06B6D4', '#EC4899']
  const idx = (product.name?.charCodeAt(0) || 0) % palette.length
  return palette[idx]
}

// ---------- Small UI pieces ----------
function StockBadge({ status }: { status: StockStatus }) {
  const tone =
    status === 'in_stock'
      ? { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: '#10B981' }
      : status === 'low_stock'
        ? { bg: 'bg-amber-50', text: 'text-amber-700', dot: '#F59E0B' }
        : { bg: 'bg-rose-50', text: 'text-rose-700', dot: '#F43F5E' }

  return (
    <View className={`flex-row items-center px-2 py-1 rounded-full ${tone.bg}`}>
      <View className="w-1.5 h-1.5 rounded-full mr-1.5" style={{ backgroundColor: tone.dot }} />
      <Text className={`text-[10px] font-bold ${tone.text}`}>{stockLabel(status)}</Text>
    </View>
  )
}

function StatusBadge({ status }: { status?: Product['status'] }) {
  const s = status || 'active'
  const tone =
    s === 'active'
      ? { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Active' }
      : s === 'inactive'
        ? { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Inactive' }
        : { bg: 'bg-gray-100', text: 'text-gray-600', label: 'Discontinued' }

  return (
    <View className={`px-2 py-1 rounded-full ${tone.bg}`}>
      <Text className={`text-[10px] font-bold ${tone.text}`}>{tone.label}</Text>
    </View>
  )
}

function ProductCard({ product, onPress }: { product: Product; onPress: () => void }) {
  const status = getStockStatus(product)
  const color = getColor(product)
  const stock = product.currentStock ?? 0
  const isInactive = product.status === 'inactive'

  return (
    <TouchableOpacity
      className={`flex-row items-center bg-white rounded-2xl border p-3 mb-2 ${
        isInactive ? 'border-amber-200 opacity-70' : 'border-gray-100'
      }`}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View
        className="w-14 h-14 rounded-xl items-center justify-center mr-3"
        style={{ backgroundColor: `${color}15` }}
      >
        <Ionicons name="cube-outline" size={24} color={color} />
      </View>

      <View className="flex-1">
        <View className="flex-row items-center">
          <Text className="text-[14px] font-semibold text-gray-900 flex-1" numberOfLines={1}>
            {product.name}
          </Text>
          {isInactive && (
            <View className="ml-2">
              <StatusBadge status={product.status} />
            </View>
          )}
        </View>
        <View className="flex-row items-center mt-0.5">
          <Text className="text-[11px] text-gray-500" numberOfLines={1}>
            {getCategoryName(product.category)}
          </Text>
          <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
          <Text className="text-[11px] text-gray-500">{product.sku}</Text>
        </View>
        <View className="flex-row items-center mt-1.5">
          <StockBadge status={status} />
          <Text className="text-[11px] text-gray-500 ml-2">
            {stock} {product.unit} left
          </Text>
        </View>
      </View>

      <View className="items-end">
        <Text className="text-[15px] font-bold text-gray-900">
          {formatPKR(product.sellingPrice)}
        </Text>
        <Text className="text-[11px] text-gray-400 mt-0.5">
          Cost {formatPKR(product.purchasePrice)}
        </Text>
      </View>
    </TouchableOpacity>
  )
}

function CategoryCard({
  category,
  productCount,
  onPress,
}: {
  category: Category
  productCount: number
  onPress: () => void
}) {
  return (
    <TouchableOpacity
      className="flex-row items-center bg-white rounded-2xl border border-gray-100 p-3 mb-2"
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View className="w-12 h-12 rounded-xl items-center justify-center mr-3 bg-emerald-50">
        <Ionicons name="grid-outline" size={22} color="#10B981" />
      </View>

      <View className="flex-1">
        <Text className="text-[14px] font-semibold text-gray-900" numberOfLines={1}>
          {category.name}
        </Text>
        {category.description ? (
          <Text className="text-[11px] text-gray-500 mt-0.5" numberOfLines={1}>
            {category.description}
          </Text>
        ) : (
          <Text className="text-[11px] text-gray-400 mt-0.5 italic">No description</Text>
        )}
        <Text className="text-[11px] text-emerald-600 font-semibold mt-1">
          {productCount} product{productCount !== 1 ? 's' : ''}
        </Text>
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
              isActive ? 'bg-emerald-500' : 'bg-white border border-gray-200'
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
        <Text className="text-[15px] text-gray-900">{value}</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color="#9CA3AF" />
      </TouchableOpacity>
      {open && (
        <View className="bg-white border border-gray-200 rounded-xl mt-2 overflow-hidden">
          {options.map((opt, i) => (
            <TouchableOpacity
              key={opt}
              className={`px-4 py-3 ${
                i !== options.length - 1 ? 'border-b border-gray-100' : ''
              } ${opt === value ? 'bg-emerald-50' : ''}`}
              onPress={() => {
                onChange(opt)
                setOpen(false)
              }}
              activeOpacity={0.6}
            >
              <Text
                className={`text-[14px] ${
                  opt === value ? 'text-emerald-600 font-semibold' : 'text-gray-900'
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

function CategoryDropdown({
  categories,
  loading,
  value,
  onChange,
  error,
}: {
  categories: CategoryOption[]
  loading: boolean
  value: string
  onChange: (id: string) => void
  error?: string
}) {
  const [open, setOpen] = useState(false)
  const selected = categories.find((c) => c._id === value)
  const display = loading ? 'Loading categories…' : selected?.name || 'Select a category'

  return (
    <View className="mb-4">
      <Text className="text-[13px] font-semibold text-gray-700 mb-2">Category</Text>

      <TouchableOpacity
        className={`flex-row items-center justify-between bg-gray-50 border rounded-xl px-[14px] h-[52px] ${
          error ? 'border-red-300' : 'border-gray-200'
        }`}
        activeOpacity={0.7}
        onPress={() => !loading && setOpen((s) => !s)}
        disabled={loading}
      >
        <Text className={`text-[15px] ${selected ? 'text-gray-900' : 'text-gray-400'}`}>
          {display}
        </Text>
        {loading ? (
          <ActivityIndicator size="small" color="#9CA3AF" />
        ) : (
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color="#9CA3AF" />
        )}
      </TouchableOpacity>

      {error ? <Text className="text-[12px] text-red-500 mt-1">{error}</Text> : null}

      {open && !loading && (
        <View className="bg-white border border-gray-200 rounded-xl mt-2 overflow-hidden">
          {categories.length === 0 ? (
            <View className="px-4 py-3">
              <Text className="text-[13px] text-gray-500">
                No categories available. Create one first.
              </Text>
            </View>
          ) : (
            categories.map((cat, i) => {
              const isSelected = cat._id === value
              return (
                <TouchableOpacity
                  key={cat._id}
                  className={`px-4 py-3 ${
                    i !== categories.length - 1 ? 'border-b border-gray-100' : ''
                  } ${isSelected ? 'bg-emerald-50' : ''}`}
                  onPress={() => {
                    onChange(cat._id)
                    setOpen(false)
                  }}
                  activeOpacity={0.6}
                >
                  <Text
                    className={`text-[14px] ${
                      isSelected ? 'text-emerald-600 font-semibold' : 'text-gray-900'
                    }`}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              )
            })
          )}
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
      <View className="flex-row items-center">
        <Ionicons name={icon} size={16} color="#9CA3AF" />
        <Text className="text-[13px] text-gray-500 ml-2">{label}</Text>
      </View>
      <Text className="text-[13px] font-semibold text-gray-900">{value}</Text>
    </View>
  )
}

// ---------- Product Form ----------
function ProductForm({
  initialValues,
  categories,
  categoriesLoading,
  unitOptions,
  submitLabel,
  submitting,
  onSubmit,
}: {
  initialValues?: Partial<ProductFormValues>
  categories: CategoryOption[]
  categoriesLoading: boolean
  unitOptions: string[]
  submitLabel: string
  submitting?: boolean
  onSubmit: (values: ProductFormValues) => void
}) {
  const empty: ProductFormValues = {
    name: '',
    sku: '',
    category: '',
    brand: '',
    purchasePrice: 0,
    sellingPrice: 0,
    currentStock: 0,
    minimumStockLevel: 0,
    unit: unitOptions[0] || 'pcs',
    description: '',
  }

  const [values, setValues] = useState<ProductFormValues>({ ...empty, ...initialValues })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = <K extends keyof ProductFormValues>(key: K, val: ProductFormValues[K]) => {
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
    if (!values.sku.trim()) next.sku = 'SKU is required'
    if (!values.category) next.category = 'Category is required'
    if (values.sellingPrice <= 0) next.sellingPrice = 'Selling price must be greater than 0'

    if (Object.keys(next).length > 0) {
      setErrors(next)
      return
    }
    onSubmit(values)
  }

  return (
    <View>
      <FormField label="Product Name" error={errors.name}>
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="e.g. Coca-Cola 500ml"
          placeholderTextColor="#9CA3AF"
          value={values.name}
          onChangeText={(t) => set('name', t)}
        />
      </FormField>

      <FormField label="SKU" error={errors.sku}>
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="e.g. BEV-CC-500"
          placeholderTextColor="#9CA3AF"
          value={values.sku}
          onChangeText={(t) => set('sku', t)}
          autoCapitalize="characters"
          autoCorrect={false}
        />
      </FormField>

      <CategoryDropdown
        categories={categories}
        loading={categoriesLoading}
        value={values.category}
        onChange={(id) => set('category', id)}
        error={errors.category}
      />

      <FormField label="Brand">
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="e.g. Coca-Cola"
          placeholderTextColor="#9CA3AF"
          value={values.brand}
          onChangeText={(t) => set('brand', t)}
        />
      </FormField>

      <View className="flex-row gap-3">
        <View className="flex-1">
          <FormField label="Selling Price (PKR)" error={errors.sellingPrice}>
            <Text className="text-[15px] text-gray-400 mr-1">Rs</Text>
            <TextInput
              className="flex-1 text-[15px] text-gray-900 py-0"
              placeholder="0"
              placeholderTextColor="#9CA3AF"
              value={values.sellingPrice === 0 ? '' : String(values.sellingPrice)}
              onChangeText={(t) => set('sellingPrice', Number(t) || 0)}
              keyboardType="decimal-pad"
            />
          </FormField>
        </View>
        <View className="flex-1">
          <FormField label="Purchase Price (PKR)">
            <Text className="text-[15px] text-gray-400 mr-1">Rs</Text>
            <TextInput
              className="flex-1 text-[15px] text-gray-900 py-0"
              placeholder="0"
              placeholderTextColor="#9CA3AF"
              value={values.purchasePrice === 0 ? '' : String(values.purchasePrice)}
              onChangeText={(t) => set('purchasePrice', Number(t) || 0)}
              keyboardType="decimal-pad"
            />
          </FormField>
        </View>
      </View>

      <View className="flex-row gap-3">
        <View className="flex-1">
          <FormField label="Current Stock">
            <TextInput
              className="flex-1 text-[15px] text-gray-900 py-0"
              placeholder="0"
              placeholderTextColor="#9CA3AF"
              value={values.currentStock === 0 ? '' : String(values.currentStock)}
              onChangeText={(t) => set('currentStock', Number(t) || 0)}
              keyboardType="number-pad"
            />
          </FormField>
        </View>
        <View className="flex-1">
          <FormField label="Min Stock Level">
            <TextInput
              className="flex-1 text-[15px] text-gray-900 py-0"
              placeholder="0"
              placeholderTextColor="#9CA3AF"
              value={values.minimumStockLevel === 0 ? '' : String(values.minimumStockLevel)}
              onChangeText={(t) => set('minimumStockLevel', Number(t) || 0)}
              keyboardType="number-pad"
            />
          </FormField>
        </View>
        <View className="w-[90px]">
          <PickerField
            label="Unit"
            value={values.unit}
            options={unitOptions}
            onChange={(v) => set('unit', v)}
          />
        </View>
      </View>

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
          submitting ? 'bg-emerald-300' : 'bg-emerald-500'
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

// ---------- Category Form ----------
function CategoryForm({
  initialValues,
  submitLabel,
  submitting,
  onSubmit,
}: {
  initialValues?: Partial<CategoryFormValues>
  submitLabel: string
  submitting?: boolean
  onSubmit: (values: CategoryFormValues) => void
}) {
  const empty: CategoryFormValues = { name: '', description: '' }
  const [values, setValues] = useState<CategoryFormValues>({ ...empty, ...initialValues })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = <K extends keyof CategoryFormValues>(key: K, val: CategoryFormValues[K]) => {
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
    if (Object.keys(next).length > 0) {
      setErrors(next)
      return
    }
    onSubmit(values)
  }

  return (
    <View>
      <FormField label="Category Name" error={errors.name}>
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="e.g. Beverages"
          placeholderTextColor="#9CA3AF"
          value={values.name}
          onChangeText={(t) => set('name', t)}
        />
      </FormField>

      <FormField label="Description">
        <TextInput
          className="flex-1 text-[15px] text-gray-900 py-0"
          placeholder="Optional description"
          placeholderTextColor="#9CA3AF"
          value={values.description}
          onChangeText={(t) => set('description', t)}
        />
      </FormField>

      <TouchableOpacity
        className={`flex-row items-center justify-center h-14 rounded-[14px] gap-2 mt-4 ${
          submitting ? 'bg-emerald-300' : 'bg-emerald-500'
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
export default function ProductsScreen() {
  const [tab, setTab] = useState<Tab>('products')

  // ---- Products state ----
  const [mode, setMode] = useState<ScreenMode>('list')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [sort, setSort] = useState<'name' | 'price' | 'stock'>('name')

  // ---- Categories state ----
  const [catMode, setCatMode] = useState<ScreenMode>('list')
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null)
  const [catQuery, setCatQuery] = useState('')
  const [catModal, setCatModal] = useState<{ open: boolean; mode: 'add' | 'edit' }>({
    open: false,
    mode: 'add',
  })

  const UNITS = ['pcs', 'kg', 'g', 'ltr', 'ml', 'box', 'pack', 'dozen']

  // ---- Products API ----
  const { data: productsData, isLoading, isFetching, refetch } = useGetProductsQuery(undefined)

  const { data: searchData, isFetching: searching } = useSearchProductsQuery(query, {
    skip: query.trim().length === 0,
  })

  const products: Product[] = useMemo(() => {
    if (query.trim()) {
      return searchData?.products || searchData || []
    }
    return productsData?.products || productsData || []
  }, [query, searchData, productsData])

  const [createProduct, { isLoading: creating }] = useCreateProductMutation()
  const [updateProduct, { isLoading: updating }] = useUpdateProductMutation()
  const [deleteProduct] = useDeleteProductMutation()
  const [deactivateProduct, { isLoading: deactivating }] = useDeactivateProductMutation()
  const [activateProduct, { isLoading: activating }] = useActivateProductMutation()

  // ---- Categories API ----
  const {
    data: categoriesData,
    isLoading: categoriesLoading,
    isFetching: categoriesFetching,
    refetch: refetchCategories,
  } = useGetCategoriesQuery({ limit: 100 })

  const [createCategory, { isLoading: creatingCat }] = useCreateCategoryMutation()
  const [updateCategory, { isLoading: updatingCat }] = useUpdateCategoryMutation()
  const [deleteCategory] = useDeleteCategoryMutation()

  const categoriesList: Category[] = categoriesData?.categories || []

  const categoriesOptions: CategoryOption[] = useMemo(
    () => categoriesList.map((c) => ({ _id: c._id, name: c.name })),
    [categoriesList]
  )

  const filteredCategories = useMemo(() => {
    if (!catQuery.trim()) return categoriesList
    const q = catQuery.trim().toLowerCase()
    return categoriesList.filter(
      (c) => c.name.toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q)
    )
  }, [categoriesList, catQuery])

  const productCountForCategory = (catId: string) =>
    products.filter((p) => getCategoryId(p.category) === catId).length

  // ---- Derived ----
  const selectedProduct = selectedId ? (products.find((p) => p._id === selectedId) ?? null) : null

  const selectedCategory = selectedCatId
    ? (categoriesList.find((c) => c._id === selectedCatId) ?? null)
    : null

  const filtered = useMemo(() => {
    let result = [...products]
    if (category !== 'all') {
      result = result.filter((p) => getCategoryId(p.category) === category)
    }
    result.sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name)
      if (sort === 'price') return b.sellingPrice - a.sellingPrice
      if (sort === 'stock') return a.currentStock - b.currentStock
      return 0
    })
    return result
  }, [products, category, sort])

  const lowStockCount = products.filter((p) => getStockStatus(p) !== 'in_stock').length

  // ---- Product Handlers ----
  const handleCreate = async (values: ProductFormValues) => {
    try {
      await createProduct(values).unwrap()
      setMode('list')
      Alert.alert('Success', 'Product created successfully')
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to create product')
    }
  }

  const handleUpdate = async (values: ProductFormValues) => {
    if (!selectedId) return
    try {
      await updateProduct({ id: selectedId, ...values }).unwrap()
      setMode('details')
      Alert.alert('Success', 'Product updated successfully')
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to update product')
    }
  }

  const handleDelete = (id: string) => {
    Alert.alert('Delete Product', 'Are you sure you want to delete this product?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteProduct(id).unwrap()
            setMode('list')
            setSelectedId(null)
            Alert.alert('Success', 'Product deleted')
          } catch (err: any) {
            Alert.alert('Error', err?.data?.message || 'Failed to delete product')
          }
        },
      },
    ])
  }

  const handleDeactivate = (id: string) => {
    Alert.alert('Deactivate', 'Mark this product as inactive?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Deactivate',
        onPress: async () => {
          try {
            await deactivateProduct(id).unwrap()
            Alert.alert('Success', 'Product deactivated')
          } catch (err: any) {
            Alert.alert('Error', err?.data?.message || 'Failed to deactivate')
          }
        },
      },
    ])
  }

  const handleActivate = (id: string) => {
    Alert.alert('Activate', 'Reactivate this product?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Activate',
        onPress: async () => {
          try {
            await activateProduct(id).unwrap()
            Alert.alert('Success', 'Product activated')
          } catch (err: any) {
            Alert.alert('Error', err?.data?.message || 'Failed to activate')
          }
        },
      },
    ])
  }

  // ---- Category Handlers ----
  const handleCreateCategory = async (values: CategoryFormValues) => {
    try {
      await createCategory(values).unwrap()
      setCatModal({ open: false, mode: 'add' })
      Alert.alert('Success', 'Category created successfully')
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to create category')
    }
  }

  const handleUpdateCategory = async (values: CategoryFormValues) => {
    if (!selectedCatId) return
    try {
      await updateCategory({ id: selectedCatId, ...values }).unwrap()
      setCatModal({ open: false, mode: 'add' })
      setCatMode('list')
      Alert.alert('Success', 'Category updated successfully')
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to update category')
    }
  }

  const handleDeleteCategory = (id: string, name: string) => {
    Alert.alert(
      'Delete Category',
      `Delete "${name}"? Products in this category will keep the old reference.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCategory(id).unwrap()
              setCatMode('list')
              setSelectedCatId(null)
              Alert.alert('Success', 'Category deleted')
            } catch (err: any) {
              Alert.alert('Error', err?.data?.message || 'Failed to delete category')
            }
          },
        },
      ]
    )
  }

  // ---- Shared Category Modal ----
  const categoryModal = (
    <Modal
      visible={catModal.open}
      animationType="slide"
      transparent
      onRequestClose={() => setCatModal({ open: false, mode: 'add' })}
    >
      <View className="flex-1 bg-black/40 justify-end">
        <View className="bg-white rounded-t-3xl p-5" style={{ maxHeight: '85%' }}>
          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-[16px] font-bold text-gray-900">
              {catModal.mode === 'edit' ? 'Edit Category' : 'New Category'}
            </Text>
            <TouchableOpacity
              className="w-9 h-9 rounded-full items-center justify-center bg-gray-100"
              onPress={() => setCatModal({ open: false, mode: 'add' })}
            >
              <Ionicons name="close" size={20} color="#111827" />
            </TouchableOpacity>
          </View>

          <KeyboardAwareScrollView
            enableOnAndroid
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 30 }}
          >
            <CategoryForm
              key={
                catModal.mode === 'edit' && selectedCategory
                  ? `edit-${selectedCategory._id}`
                  : 'new-category'
              }
              initialValues={
                catModal.mode === 'edit' && selectedCategory
                  ? {
                      name: selectedCategory.name,
                      description: selectedCategory.description || '',
                    }
                  : undefined
              }
              submitLabel={catModal.mode === 'edit' ? 'Save Changes' : 'Create Category'}
              submitting={creatingCat || updatingCat}
              onSubmit={catModal.mode === 'edit' ? handleUpdateCategory : handleCreateCategory}
            />
          </KeyboardAwareScrollView>
        </View>
      </View>
    </Modal>
  )

  // ---- Loading state ----
  if (isLoading || categoriesLoading) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#10B981" />
        <Text className="text-gray-500 mt-3 text-[13px]">Loading…</Text>
      </SafeAreaView>
    )
  }

  // ================================================================
  // PRODUCTS — add
  // ================================================================
  if (tab === 'products' && mode === 'add') {
    return (
      <>
        <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
          <View className="flex-row items-center justify-between px-5 py-3 border-b border-gray-100">
            <TouchableOpacity
              className="w-10 h-10 rounded-full items-center justify-center bg-gray-100"
              onPress={() => setMode('list')}
            >
              <Ionicons name="close" size={22} color="#111827" />
            </TouchableOpacity>
            <Text className="text-[16px] font-bold text-gray-900">New Product</Text>
            <View className="w-10" />
          </View>
          <KeyboardAwareScrollView
            enableOnAndroid
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
          >
            <ProductForm
              submitLabel="Create Product"
              submitting={creating}
              categories={categoriesOptions}
              categoriesLoading={categoriesLoading}
              unitOptions={UNITS}
              onSubmit={handleCreate}
            />
          </KeyboardAwareScrollView>
        </SafeAreaView>
        {categoryModal}
      </>
    )
  }

  // ================================================================
  // PRODUCTS — edit
  // ================================================================
  if (tab === 'products' && mode === 'edit' && selectedProduct) {
    const initial: Partial<ProductFormValues> = {
      name: selectedProduct.name,
      sku: selectedProduct.sku,
      category: getCategoryId(selectedProduct.category),
      brand: selectedProduct.brand,
      purchasePrice: selectedProduct.purchasePrice,
      sellingPrice: selectedProduct.sellingPrice,
      currentStock: selectedProduct.currentStock,
      minimumStockLevel: selectedProduct.minimumStockLevel,
      unit: selectedProduct.unit,
      description: selectedProduct.description || '',
    }

    return (
      <>
        <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
          <View className="flex-row items-center justify-between px-5 py-3 border-b border-gray-100">
            <TouchableOpacity
              className="w-10 h-10 rounded-full items-center justify-center bg-gray-100"
              onPress={() => setMode('details')}
            >
              <Ionicons name="close" size={22} color="#111827" />
            </TouchableOpacity>
            <Text className="text-[16px] font-bold text-gray-900">Edit Product</Text>
            <View className="w-10" />
          </View>
          <KeyboardAwareScrollView
            enableOnAndroid
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
          >
            <ProductForm
              initialValues={initial}
              submitLabel="Save Changes"
              submitting={updating}
              categories={categoriesOptions}
              categoriesLoading={categoriesLoading}
              unitOptions={UNITS}
              onSubmit={handleUpdate}
            />
          </KeyboardAwareScrollView>
        </SafeAreaView>
        {categoryModal}
      </>
    )
  }

  // ================================================================
  // PRODUCTS — details
  // ================================================================
  if (tab === 'products' && mode === 'details' && selectedProduct) {
    const status = getStockStatus(selectedProduct)
    const margin = selectedProduct.sellingPrice - selectedProduct.purchasePrice
    const marginPct =
      selectedProduct.sellingPrice > 0 ? (margin / selectedProduct.sellingPrice) * 100 : 0
    const color = getColor(selectedProduct)
    const isInactive = selectedProduct.status === 'inactive'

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
            <Text className="text-[16px] font-bold text-gray-900">Details</Text>
            <TouchableOpacity
              className="w-10 h-10 rounded-full items-center justify-center bg-emerald-50"
              onPress={() => setMode('edit')}
            >
              <Ionicons name="create-outline" size={20} color="#10B981" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
            <View className="items-center mb-6">
              <View
                className="w-24 h-24 rounded-2xl items-center justify-center mb-3"
                style={{ backgroundColor: `${color}15` }}
              >
                <Ionicons name="cube-outline" size={44} color={color} />
              </View>
              <Text className="text-[20px] font-bold text-gray-900 text-center">
                {selectedProduct.name}
              </Text>
              <Text className="text-[12px] text-gray-500 mt-1">{selectedProduct.sku}</Text>
              <View className="flex-row items-center mt-2 gap-2">
                <StockBadge status={status} />
                <StatusBadge status={selectedProduct.status} />
              </View>
            </View>

            <View className="flex-row gap-3 mb-4">
              <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-4">
                <Text className="text-[11px] font-medium text-gray-500 mb-1">Selling Price</Text>
                <Text className="text-[18px] font-bold text-gray-900">
                  {formatPKR(selectedProduct.sellingPrice)}
                </Text>
              </View>
              <View className="flex-1 bg-white rounded-2xl border border-gray-100 p-4">
                <Text className="text-[11px] font-medium text-gray-500 mb-1">Purchase Price</Text>
                <Text className="text-[18px] font-bold text-gray-900">
                  {formatPKR(selectedProduct.purchasePrice)}
                </Text>
              </View>
            </View>

            <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-[13px] font-bold text-gray-900">Profit per unit</Text>
                <Text className="text-[14px] font-bold text-emerald-600">{formatPKR(margin)}</Text>
              </View>
              <View className="h-2 rounded-full bg-gray-100 overflow-hidden">
                <View
                  className="h-full bg-emerald-500"
                  style={{ width: `${Math.min(Math.max(marginPct, 0), 100)}%` }}
                />
              </View>
              <Text className="text-[11px] text-gray-500 mt-2">{marginPct.toFixed(1)}% margin</Text>
            </View>

            <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
              <Text className="text-[13px] font-bold text-gray-900 mb-3">Stock Information</Text>
              <InfoRow
                icon="cube-outline"
                label="Current Stock"
                value={`${selectedProduct.currentStock} ${selectedProduct.unit}`}
              />
              <InfoRow
                icon="alert-circle-outline"
                label="Minimum Stock"
                value={`${selectedProduct.minimumStockLevel} ${selectedProduct.unit}`}
              />
              <InfoRow
                icon="grid-outline"
                label="Category"
                value={getCategoryName(selectedProduct.category)}
              />
              <InfoRow
                icon="pricetag-outline"
                label="Brand"
                value={selectedProduct.brand || '—'}
                isLast
              />
            </View>

            <TouchableOpacity
              className="flex-row items-center justify-center bg-emerald-500 h-14 rounded-[14px] gap-2 mt-2"
              onPress={() => setMode('edit')}
            >
              <Ionicons name="create-outline" size={18} color="#FFFFFF" />
              <Text className="text-white text-base font-semibold">Edit Product</Text>
            </TouchableOpacity>

            {/* Activate / Deactivate toggle */}
            {isInactive ? (
              <TouchableOpacity
                className={`flex-row items-center justify-center h-14 rounded-[14px] gap-2 mt-3 border ${
                  activating
                    ? 'bg-emerald-100 border-emerald-200'
                    : 'bg-emerald-50 border-emerald-100'
                }`}
                onPress={() => handleActivate(selectedProduct._id)}
                disabled={activating}
              >
                {activating ? (
                  <ActivityIndicator size="small" color="#10B981" />
                ) : (
                  <>
                    <Ionicons name="play-circle-outline" size={18} color="#10B981" />
                    <Text className="text-emerald-600 text-base font-semibold">
                      Activate Product
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                className={`flex-row items-center justify-center h-14 rounded-[14px] gap-2 mt-3 border ${
                  deactivating ? 'bg-amber-100 border-amber-200' : 'bg-amber-50 border-amber-100'
                }`}
                onPress={() => handleDeactivate(selectedProduct._id)}
                disabled={deactivating}
              >
                {deactivating ? (
                  <ActivityIndicator size="small" color="#F59E0B" />
                ) : (
                  <>
                    <Ionicons name="pause-circle-outline" size={18} color="#F59E0B" />
                    <Text className="text-amber-600 text-base font-semibold">
                      Deactivate Product
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            <TouchableOpacity
              className="flex-row items-center justify-center bg-rose-50 h-14 rounded-[14px] gap-2 mt-3 border border-rose-100"
              onPress={() => handleDelete(selectedProduct._id)}
            >
              <Ionicons name="trash-outline" size={18} color="#F43F5E" />
              <Text className="text-rose-600 text-base font-semibold">Delete Product</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
        {categoryModal}
      </>
    )
  }

  // ================================================================
  // CATEGORIES — details
  // ================================================================
  if (tab === 'categories' && catMode === 'details' && selectedCategory) {
    const count = productCountForCategory(selectedCategory._id)

    return (
      <>
        <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
          <View className="flex-row items-center justify-between px-5 py-3 bg-white border-b border-gray-100">
            <TouchableOpacity
              className="w-10 h-10 rounded-full items-center justify-center bg-gray-100"
              onPress={() => {
                setCatMode('list')
                setSelectedCatId(null)
              }}
            >
              <Ionicons name="arrow-back" size={22} color="#111827" />
            </TouchableOpacity>
            <Text className="text-[16px] font-bold text-gray-900">Category</Text>
            <View className="w-10" />
          </View>

          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
            <View className="items-center mb-6">
              <View className="w-20 h-20 rounded-2xl bg-emerald-50 items-center justify-center mb-3">
                <Ionicons name="grid-outline" size={36} color="#10B981" />
              </View>
              <Text className="text-[20px] font-bold text-gray-900 text-center">
                {selectedCategory.name}
              </Text>
              <Text className="text-[12px] text-gray-500 mt-1">
                {count} product{count !== 1 ? 's' : ''}
              </Text>
            </View>

            {selectedCategory.description ? (
              <View className="bg-white rounded-2xl border border-gray-100 p-4 mb-4">
                <Text className="text-[13px] font-bold text-gray-900 mb-2">Description</Text>
                <Text className="text-[13px] text-gray-600 leading-5">
                  {selectedCategory.description}
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              className="flex-row items-center justify-center bg-emerald-500 h-14 rounded-[14px] gap-2 mt-2"
              onPress={() => setCatModal({ open: true, mode: 'edit' })}
            >
              <Ionicons name="create-outline" size={18} color="#FFFFFF" />
              <Text className="text-white text-base font-semibold">Edit Category</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row items-center justify-center bg-rose-50 h-14 rounded-[14px] gap-2 mt-3 border border-rose-100"
              onPress={() => handleDeleteCategory(selectedCategory._id, selectedCategory.name)}
            >
              <Ionicons name="trash-outline" size={18} color="#F43F5E" />
              <Text className="text-rose-600 text-base font-semibold">Delete Category</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
        {categoryModal}
      </>
    )
  }

  // ================================================================
  // MAIN — list view
  // ================================================================
  return (
    <>
      <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
        {/* Header */}
        <View className="px-5 pt-4 pb-3 bg-white">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-1">
              <Text className="text-[24px] font-bold text-gray-900">
                {tab === 'products' ? 'Products' : 'Categories'}
              </Text>
              <View className="flex-row items-center mt-1">
                {tab === 'products' ? (
                  <>
                    <Text className="text-[12px] text-gray-500">{products.length} total</Text>
                    {lowStockCount > 0 && (
                      <>
                        <View className="w-1 h-1 rounded-full bg-gray-300 mx-1.5" />
                        <View className="flex-row items-center bg-amber-50 px-2 py-0.5 rounded-full">
                          <Ionicons name="alert-circle" size={10} color="#F59E0B" />
                          <Text className="text-[11px] font-semibold text-amber-700 ml-1">
                            {lowStockCount} low stock
                          </Text>
                        </View>
                      </>
                    )}
                  </>
                ) : (
                  <Text className="text-[12px] text-gray-500">{categoriesList.length} total</Text>
                )}
              </View>
            </View>

            {tab === 'products' ? (
              <TouchableOpacity
                className="flex-row items-center bg-emerald-500 pl-3 pr-4 h-11 rounded-full"
                onPress={() => setMode('add')}
              >
                <View className="w-7 h-7 rounded-full bg-white/20 items-center justify-center mr-2">
                  <Ionicons name="add" size={18} color="#FFFFFF" />
                </View>
                <Text className="text-white text-[13px] font-bold">Add Product</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                className="flex-row items-center bg-emerald-500 pl-3 pr-4 h-11 rounded-full"
                onPress={() => setCatModal({ open: true, mode: 'add' })}
              >
                <View className="w-7 h-7 rounded-full bg-white/20 items-center justify-center mr-2">
                  <Ionicons name="add" size={18} color="#FFFFFF" />
                </View>
                <Text className="text-white text-[13px] font-bold">Add Category</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Tab Switcher */}
          <View className="flex-row bg-gray-100 rounded-xl p-1 mb-3">
            {(['products', 'categories'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setTab(t)}
                className={`flex-1 h-9 rounded-lg items-center justify-center ${
                  tab === t ? 'bg-white' : ''
                }`}
                activeOpacity={0.7}
              >
                <Text
                  className={`text-[13px] font-semibold ${
                    tab === t ? 'text-gray-900' : 'text-gray-500'
                  }`}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View className="mb-3">
            {tab === 'products' ? (
              <SearchBar
                value={query}
                onChangeText={setQuery}
                placeholder="Search by name, SKU, or brand"
              />
            ) : (
              <SearchBar
                value={catQuery}
                onChangeText={setCatQuery}
                placeholder="Search categories"
              />
            )}
          </View>

          {tab === 'products' && (
            <FilterChips
              options={categoriesOptions.map((c) => ({ key: c._id, label: c.name }))}
              value={category}
              onChange={setCategory}
              allLabel="All Categories"
            />
          )}
        </View>

        {/* Count / sort */}
        {tab === 'products' && (
          <View className="flex-row items-center justify-between px-5 pt-4 pb-2">
            <Text className="text-[12px] text-gray-500">
              {filtered.length} result{filtered.length !== 1 ? 's' : ''}
            </Text>
            <View className="flex-row items-center gap-2">
              {(['name', 'price', 'stock'] as const).map((s) => (
                <TouchableOpacity
                  key={s}
                  className={`px-3 py-1.5 rounded-full ${
                    sort === s ? 'bg-emerald-50' : 'bg-white border border-gray-200'
                  }`}
                  onPress={() => setSort(s)}
                >
                  <Text
                    className={`text-[11px] font-semibold ${
                      sort === s ? 'text-emerald-600' : 'text-gray-600'
                    }`}
                  >
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {tab === 'products' ? (
          <FlatList<Product>
            data={filtered}
            keyExtractor={(item) => item._id}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
            refreshControl={
              <RefreshControl refreshing={isFetching || searching} onRefresh={refetch} />
            }
            renderItem={({ item }) => (
              <ProductCard
                product={item}
                onPress={() => {
                  setSelectedId(item._id)
                  setMode('details')
                }}
              />
            )}
            ListEmptyComponent={
              <View className="items-center justify-center py-16">
                <View className="w-14 h-14 rounded-2xl bg-gray-100 items-center justify-center mb-3">
                  <Ionicons name="pricetag-outline" size={24} color="#9CA3AF" />
                </View>
                <Text className="text-[14px] font-semibold text-gray-900">No products found</Text>
                <Text className="text-[12px] text-gray-500 mt-1">
                  Try a different search or filter
                </Text>
              </View>
            }
          />
        ) : (
          <FlatList<Category>
            data={filteredCategories}
            keyExtractor={(item) => item._id}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}
            refreshControl={
              <RefreshControl refreshing={categoriesFetching} onRefresh={refetchCategories} />
            }
            renderItem={({ item }) => (
              <CategoryCard
                category={item}
                productCount={productCountForCategory(item._id)}
                onPress={() => {
                  setSelectedCatId(item._id)
                  setCatMode('details')
                }}
              />
            )}
            ListEmptyComponent={
              <View className="items-center justify-center py-16">
                <View className="w-14 h-14 rounded-2xl bg-gray-100 items-center justify-center mb-3">
                  <Ionicons name="grid-outline" size={24} color="#9CA3AF" />
                </View>
                <Text className="text-[14px] font-semibold text-gray-900">No categories found</Text>
                <Text className="text-[12px] text-gray-500 mt-1">
                  Add a category to organize your products
                </Text>
              </View>
            }
          />
        )}
      </SafeAreaView>
      {categoryModal}
    </>
  )
}
