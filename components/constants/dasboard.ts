import { Ionicons } from '@expo/vector-icons'

export type StatTone = 'emerald' | 'blue' | 'amber' | 'rose' | 'violet' | 'slate'
export type RangeKey = 'today' | 'week' | 'month'

export type StatCard = {
  key: string
  label: string
  value: string
  icon: keyof typeof Ionicons.glyphMap
  tone: StatTone
  delta?: { value: string; direction: 'up' | 'down' | 'flat' }
}

export type Transaction = {
  id: string
  title: string
  subtitle: string
  amount: number
  type: 'sale' | 'purchase' | 'expense'
}

export type LowStockItem = {
  id: string
  name: string
  stock: number
  minStock: number
}

export type ChartPoint = {
  label: string
  value: number
}

export type CategorySlice = {
  label: string
  value: number
  color: string
}

export const OWNER_NAME = 'Ahmed'

export const toneClasses: Record<StatTone, { bg: string; icon: string }> = {
  emerald: { bg: 'bg-emerald-50', icon: '#10B981' },
  blue: { bg: 'bg-blue-50', icon: '#3B82F6' },
  amber: { bg: 'bg-amber-50', icon: '#F59E0B' },
  rose: { bg: 'bg-rose-50', icon: '#F43F5E' },
  violet: { bg: 'bg-violet-50', icon: '#8B5CF6' },
  slate: { bg: 'bg-slate-100', icon: '#64748B' },
}

export const RANGES: { key: RangeKey; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
]

export const STAT_CARDS: StatCard[] = [
  {
    key: 'sales',
    label: "Today's Sales",
    value: 'Pkr45,500',
    icon: 'trending-up-outline',
    tone: 'emerald',
    delta: { value: '12.4%', direction: 'up' },
  },
  {
    key: 'profit',
    label: 'Profit',
    value: 'Pkr8,250',
    icon: 'cash-outline',
    tone: 'blue',
    delta: { value: '3.1%', direction: 'up' },
  },
  {
    key: 'purchases',
    label: 'Purchases',
    value: 'Pkr12,400',
    icon: 'bag-handle-outline',
    tone: 'amber',
    delta: { value: '8.0%', direction: 'down' },
  },
  {
    key: 'expenses',
    label: 'Expenses',
    value: 'Pkr3,100',
    icon: 'receipt-outline',
    tone: 'rose',
    delta: { value: '2.5%', direction: 'down' },
  },
]

export const COMPACT_CARDS: StatCard[] = [
  {
    key: 'cash',
    label: 'Cash Balance',
    value: 'Pkr18,200',
    icon: 'wallet-outline',
    tone: 'emerald',
  },
  {
    key: 'receivables',
    label: 'Receivables',
    value: 'Pkr5,400',
    icon: 'arrow-down-circle-outline',
    tone: 'blue',
  },
  {
    key: 'payables',
    label: 'Payables',
    value: 'Pkr2,300',
    icon: 'arrow-up-circle-outline',
    tone: 'rose',
  },
  {
    key: 'inventory',
    label: 'Inventory Value',
    value: 'Pkr32,000',
    icon: 'cube-outline',
    tone: 'violet',
  },
]

export const WEEKLY_SALES: ChartPoint[] = [
  { label: 'Mon', value: 4200 },
  { label: 'Tue', value: 5100 },
  { label: 'Wed', value: 3800 },
  { label: 'Thu', value: 6200 },
  { label: 'Fri', value: 7400 },
  { label: 'Sat', value: 9100 },
  { label: 'Sun', value: 5700 },
]

export const WEEKLY_PROFIT: ChartPoint[] = [
  { label: 'Mon', value: 1200 },
  { label: 'Tue', value: 1800 },
  { label: 'Wed', value: 900 },
  { label: 'Thu', value: 2100 },
  { label: 'Fri', value: 2600 },
  { label: 'Sat', value: 3400 },
  { label: 'Sun', value: 1900 },
]

export const CATEGORY_SHARE: CategorySlice[] = [
  { label: 'Beverages', value: 38, color: '#10B981' },
  { label: 'Snacks', value: 24, color: '#3B82F6' },
  { label: 'Dairy', value: 18, color: '#F59E0B' },
  { label: 'Bakery', value: 12, color: '#8B5CF6' },
  { label: 'Other', value: 8, color: '#94A3B8' },
]

export const LOW_STOCK: LowStockItem[] = [
  { id: 'p1', name: 'Coca-Cola 500ml', stock: 3, minStock: 12 },
  { id: 'p2', name: 'Bread Loaf', stock: 5, minStock: 20 },
  { id: 'p3', name: 'Milk 1L', stock: 8, minStock: 15 },
]

export const RECENT_TRANSACTIONS: Transaction[] = [
  {
    id: 't1',
    title: 'Sale #INV-1042',
    subtitle: 'Cash • Counter 1',
    amount: 245,
    type: 'sale',
  },
  {
    id: 't2',
    title: 'Purchase #PO-301',
    subtitle: 'Supplier: FreshFoods',
    amount: 890,
    type: 'purchase',
  },
  {
    id: 't3',
    title: 'Expense • Electricity',
    subtitle: 'Utility payment',
    amount: 320,
    type: 'expense',
  },
]

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount)
}
