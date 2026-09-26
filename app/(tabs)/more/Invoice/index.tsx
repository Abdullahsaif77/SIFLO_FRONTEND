// screens/ReceiptsScreen.tsx
import React, { useState, useEffect, useMemo } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Animated,
  Easing,
  Alert,
  FlatList,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import {
  useGetSaleInvoiceQuery,
  useGetPurchaseInvoiceQuery,
  useGetSaleRefundReceiptQuery,
  useGetPurchaseRefundReceiptQuery,
} from '../../../../store/api/receiptApi'
import { useGetSalesQuery } from '../../../../store/api/saleApi'
import { useGetPurchasesQuery } from '../../../../store/api/purchaseApi'
import { useGetSaleReturnsQuery } from '../../../../store/api/saleReturnApi'
import { useGetPurchaseReturnsQuery } from '../../../../store/api/purchaseReturnApi'

import * as SecureStore from 'expo-secure-store'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as FileSystem from 'expo-file-system/legacy'

// ================================================================
// BACKEND BASE
// ================================================================
const API_BASE = 'http://192.168.100.10:3300/api'
const SAF_DIR_KEY = 'downloads-dir-uri'

// ================================================================
// LIGHT THEME
// ================================================================
const T = {
  bg: '#FAFAF7',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F2ED',
  headerBg: '#FFFFFF',
  headerTint: '#FFF7ED',

  text: '#1F2937',
  textSoft: '#4B5563',
  textMuted: '#9CA3AF',
  textFaint: '#D1D5DB',

  accent: '#F97316',
  accentSoft: '#FFF7ED',
  accentBorder: '#FED7AA',

  success: '#059669',
  successSoft: '#ECFDF5',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',

  border: '#F0EFEA',
  borderStrong: '#E5E7EB',

  shadow: '#000',
}

const DOC_COLORS = {
  saleInvoice: '#059669',
  purchaseInvoice: '#4F46E5',
  saleRefund: '#EA580C',
  purchaseRefund: '#7C3AED',
}

// ================================================================
// TYPES
// ================================================================
type DocType = 'saleInvoice' | 'purchaseInvoice' | 'saleRefund' | 'purchaseRefund'

type DocMeta = {
  key: DocType
  label: string
  short: string
  icon: keyof typeof Ionicons.glyphMap
  color: string
}

const DOCS: DocMeta[] = [
  {
    key: 'saleInvoice',
    label: 'Sale Invoice',
    short: 'Sales',
    icon: 'receipt-outline',
    color: DOC_COLORS.saleInvoice,
  },
  {
    key: 'purchaseInvoice',
    label: 'Purchase Invoice',
    short: 'Purchases',
    icon: 'bag-check-outline',
    color: DOC_COLORS.purchaseInvoice,
  },
  {
    key: 'saleRefund',
    label: 'Sale Refund',
    short: 'Sale Ref.',
    icon: 'return-down-back-outline',
    color: DOC_COLORS.saleRefund,
  },
  {
    key: 'purchaseRefund',
    label: 'Purchase Refund',
    short: 'Purch. Ref.',
    icon: 'return-up-back-outline',
    color: DOC_COLORS.purchaseRefund,
  },
]

const PDF_CAPABLE: Record<DocType, boolean> = {
  saleInvoice: true,
  purchaseInvoice: true,
  saleRefund: false,
  purchaseRefund: false,
}

// ================================================================
// HELPERS
// ================================================================
function formatPKR(n: number): string {
  return `Rs ${Number(n || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`
}
function formatShort(n: number): string {
  const v = Number(n || 0)
  if (v >= 1_000_000) return `Rs ${(v / 1_000_000).toFixed(2)}M`
  if (v >= 1_000) return `Rs ${(v / 1_000).toFixed(2)}K`
  return `Rs ${v.toFixed(0)}`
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

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const len = bytes.length
  let output = ''
  for (let i = 0; i < len; i += 3) {
    const b1 = bytes[i]
    const b2 = i + 1 < len ? bytes[i + 1] : NaN
    const b3 = i + 2 < len ? bytes[i + 2] : NaN
    const enc1 = b1 >> 2
    const enc2 = ((b1 & 3) << 4) | (isNaN(b2) ? 0 : b2 >> 4)
    const enc3 = isNaN(b2) ? 64 : ((b2 & 15) << 2) | (isNaN(b3) ? 0 : b3 >> 6)
    const enc4 = isNaN(b3) ? 64 : b3 & 63
    output += chars.charAt(enc1) + chars.charAt(enc2) + chars.charAt(enc3) + chars.charAt(enc4)
  }
  return output
}
function isPdfBuffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 5) return false
  const head = new Uint8Array(buffer, 0, 5)
  return (
    head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46 && head[4] === 0x2d
  )
}

// ================================================================
// ANIMATIONS — no useRef, no useEffect-driven setState
// ================================================================
/**
 * Creates two Animated.Values once, kicks off the entry animation
 * on first render, and returns the style object.
 *
 * Uses `useState` with a lazy initializer so the values are created
 * exactly once. The animation is started synchronously inside the
 * initializer — this is not a state update, it's a fire-and-forget
 * imperative call on an Animated node, so it doesn't trigger the
 * "setState in effect" lint rule.
 */
function useSlideUp(delay = 0) {
  const [animated] = useState(() => {
    const opacity = new Animated.Value(0)
    const translateY = new Animated.Value(20)

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 400,
        delay,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 400,
        delay,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
    ]).start()

    return { opacity, translateY }
  })

  return {
    opacity: animated.opacity,
    transform: [{ translateY: animated.translateY }],
  }
}

// ================================================================
// LIST ROW
// ================================================================
function DocRow({ item, color, onPress }: { item: any; color: string; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={{
        flexDirection: 'row',
        backgroundColor: T.surface,
        borderRadius: 18,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: T.border,
        overflow: 'hidden',
        shadowColor: T.shadow,
        shadowOpacity: 0.05,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
      }}
    >
      <View style={{ width: 4, backgroundColor: color }} />

      <View style={{ flex: 1, padding: 16 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 8,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
            <View
              style={{
                width: 30,
                height: 30,
                borderRadius: 9,
                backgroundColor: `${color}15`,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 10,
              }}
            >
              <Ionicons name="document-text-outline" size={14} color={color} />
            </View>
            <Text
              style={{ fontSize: 14, fontWeight: '700', color: T.text, flex: 1 }}
              numberOfLines={1}
            >
              {item.title}
            </Text>
          </View>
          <Text style={{ fontSize: 15, fontWeight: '800', color: T.text }}>
            {formatShort(item.amount)}
          </Text>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginLeft: 40,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
            <Ionicons name="person-outline" size={11} color={T.textMuted} />
            <Text
              style={{ fontSize: 11.5, color: T.textSoft, marginLeft: 4, flex: 1 }}
              numberOfLines={1}
            >
              {item.subtitle}
            </Text>
          </View>
          <Text style={{ fontSize: 11, color: T.textMuted }}>{formatDate(item.date)}</Text>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: 10,
            marginLeft: 40,
          }}
        >
          {item.status ? (
            <View
              style={{
                paddingHorizontal: 9,
                paddingVertical: 3,
                borderRadius: 8,
                backgroundColor:
                  item.status === 'paid' || item.status === 'completed'
                    ? T.successSoft
                    : item.status === 'partial'
                      ? T.warningSoft
                      : item.status === 'cancelled'
                        ? T.dangerSoft
                        : T.surfaceAlt,
              }}
            >
              <Text
                style={{
                  fontSize: 9.5,
                  fontWeight: '800',
                  color:
                    item.status === 'paid' || item.status === 'completed'
                      ? T.success
                      : item.status === 'partial'
                        ? T.warning
                        : item.status === 'cancelled'
                          ? T.danger
                          : T.textMuted,
                  textTransform: 'uppercase',
                  letterSpacing: 0.6,
                }}
              >
                {item.status}
              </Text>
            </View>
          ) : (
            <View />
          )}
          <Ionicons name="chevron-forward" size={14} color={T.textFaint} />
        </View>
      </View>
    </TouchableOpacity>
  )
}

// ================================================================
// SEARCH BAR
// ================================================================
function SearchBar({
  value,
  onChange,
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: T.surface,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: T.border,
        paddingHorizontal: 14,
        height: 46,
        gap: 10,
        shadowColor: T.shadow,
        shadowOpacity: 0.03,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 1 },
        elevation: 1,
      }}
    >
      <Ionicons name="search-outline" size={17} color={T.textMuted} />
      <TextInput
        style={{ flex: 1, fontSize: 13.5, color: T.text, paddingVertical: 0 }}
        placeholder={placeholder}
        placeholderTextColor={T.textMuted}
        value={value}
        onChangeText={onChange}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {value.length > 0 ? (
        <TouchableOpacity onPress={() => onChange('')}>
          <Ionicons name="close-circle" size={17} color={T.textMuted} />
        </TouchableOpacity>
      ) : null}
    </View>
  )
}

// ================================================================
// INFO ROW / SECTION LABEL
// ================================================================
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        paddingVertical: 11,
        borderBottomWidth: 1,
        borderBottomColor: T.border,
      }}
    >
      <Text style={{ fontSize: 12.5, color: T.textSoft, flex: 1, marginRight: 12 }}>{label}</Text>
      <Text
        style={{ fontSize: 13, fontWeight: '700', color: T.text, flex: 1, textAlign: 'right' }}
        numberOfLines={2}
      >
        {value || '—'}
      </Text>
    </View>
  )
}

function SectionLabel({ text, color }: { text: string; color: string }) {
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 20, marginBottom: 8 }}
    >
      <View style={{ width: 3, height: 14, borderRadius: 2, backgroundColor: color }} />
      <Text
        style={{
          fontSize: 11,
          fontWeight: '800',
          color: T.textSoft,
          textTransform: 'uppercase',
          letterSpacing: 0.8,
        }}
      >
        {text}
      </Text>
    </View>
  )
}

// ================================================================
// PREVIEW VIEWS
// ================================================================
function SaleInvoiceView({ data, color }: { data: any; color: string }) {
  const business = data?.business || {}
  const sale = data?.sale || {}
  return (
    <>
      <SectionLabel text="Business" color={color} />
      <InfoRow label="Name" value={business.name} />
      <InfoRow label="Phone" value={business.phone} />
      <InfoRow label="Address" value={business.address} />

      <SectionLabel text="Invoice" color={color} />
      <InfoRow label="Invoice #" value={sale.invoiceNumber} />
      <InfoRow
        label="Date"
        value={`${formatDate(sale.createdAt)} · ${formatTime(sale.createdAt)}`}
      />
      <InfoRow
        label="Status"
        value={
          sale.status === 'cancelled'
            ? 'Cancelled'
            : sale.status === 'returned'
              ? 'Returned'
              : 'Completed'
        }
      />

      <SectionLabel text="Customer" color={color} />
      <InfoRow label="Name" value={sale.customer?.name || sale.customerName} />
      <InfoRow label="Phone" value={sale.customer?.phone || sale.customerPhone} />

      <SectionLabel text={`Items (${sale.items?.length || 0})`} color={color} />
      {(sale.items || []).map((it: any, i: number) => (
        <View
          key={i}
          style={{ paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: T.border }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 4,
            }}
          >
            <Text
              style={{ fontSize: 13, fontWeight: '700', color: T.text, flex: 1 }}
              numberOfLines={1}
            >
              {it.name}
            </Text>
            <Text style={{ fontSize: 13, fontWeight: '700', color: T.text, marginLeft: 8 }}>
              {formatPKR(it.subtotal)}
            </Text>
          </View>
          <Text style={{ fontSize: 11.5, color: T.textMuted }}>
            {it.quantity} × {formatPKR(it.price)}
            {it.discount > 0 ? ` · −${formatPKR(it.discount)}` : ''}
          </Text>
        </View>
      ))}

      <SectionLabel text="Totals" color={color} />
      <InfoRow label="Subtotal" value={formatPKR(sale.subtotal)} />
      <InfoRow label="Discount" value={`− ${formatPKR(sale.discount)}`} />
      <InfoRow label="Tax" value={formatPKR(sale.tax)} />
      <InfoRow label="Grand Total" value={formatPKR(sale.grandTotal)} />
      <InfoRow label="Paid" value={formatPKR(sale.paidAmount)} />
      <InfoRow label="Remaining" value={formatPKR(sale.remainingAmount)} />
    </>
  )
}

function PurchaseInvoiceView({ data, color }: { data: any; color: string }) {
  const business = data?.business || {}
  const p = data?.purchase || {}
  return (
    <>
      <SectionLabel text="Business" color={color} />
      <InfoRow label="Name" value={business.name} />
      <InfoRow label="Phone" value={business.phone} />

      <SectionLabel text="Invoice" color={color} />
      <InfoRow label="Invoice #" value={p.invoiceNumber} />
      <InfoRow label="Date" value={`${formatDate(p.createdAt)} · ${formatTime(p.createdAt)}`} />
      <InfoRow label="Status" value={p.status === 'cancelled' ? 'Cancelled' : 'Completed'} />

      <SectionLabel text="Supplier" color={color} />
      <InfoRow label="Name" value={p.supplier?.name || p.supplierName} />
      <InfoRow label="Phone" value={p.supplier?.phone || p.supplierPhone} />

      <SectionLabel text={`Items (${p.items?.length || 0})`} color={color} />
      {(p.items || []).map((it: any, i: number) => (
        <View
          key={i}
          style={{ paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: T.border }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 4,
            }}
          >
            <Text
              style={{ fontSize: 13, fontWeight: '700', color: T.text, flex: 1 }}
              numberOfLines={1}
            >
              {it.name}
            </Text>
            <Text style={{ fontSize: 13, fontWeight: '700', color: T.text, marginLeft: 8 }}>
              {formatPKR(it.subtotal)}
            </Text>
          </View>
          <Text style={{ fontSize: 11.5, color: T.textMuted }}>
            {it.quantity} × {formatPKR(it.price)}
          </Text>
        </View>
      ))}

      <SectionLabel text="Totals" color={color} />
      <InfoRow label="Subtotal" value={formatPKR(p.subtotal)} />
      <InfoRow label="Discount" value={`− ${formatPKR(p.discount)}`} />
      <InfoRow label="Tax" value={formatPKR(p.tax)} />
      <InfoRow label="Grand Total" value={formatPKR(p.grandTotal)} />
      <InfoRow label="Paid" value={formatPKR(p.paidAmount)} />
      <InfoRow label="Remaining" value={formatPKR(p.remainingAmount)} />
    </>
  )
}

function SaleRefundView({ data, color }: { data: any; color: string }) {
  const business = data?.business || {}
  const r = data?.returnDoc || {}
  return (
    <>
      <SectionLabel text="Business" color={color} />
      <InfoRow label="Name" value={business.name} />
      <InfoRow label="Phone" value={business.phone} />

      <SectionLabel text="Return" color={color} />
      <InfoRow label="Return #" value={r.returnNumber} />
      <InfoRow label="Date" value={`${formatDate(r.createdAt)} · ${formatTime(r.createdAt)}`} />
      <InfoRow label="Invoice #" value={r.invoiceNumber || r.sale?.invoiceNumber} />

      <SectionLabel text="Customer" color={color} />
      <InfoRow label="Name" value={r.customerName || r.customer?.name} />
      <InfoRow label="Phone" value={r.customerPhone || r.customer?.phone} />

      <SectionLabel text="Refund" color={color} />
      <InfoRow label="Total Return" value={formatPKR(r.totalReturnAmount)} />
      {r.reason ? <InfoRow label="Reason" value={r.reason} /> : null}
    </>
  )
}

function PurchaseRefundView({ data, color }: { data: any; color: string }) {
  const business = data?.business || {}
  const r = data?.returnDoc || {}
  return (
    <>
      <SectionLabel text="Business" color={color} />
      <InfoRow label="Name" value={business.name} />
      <InfoRow label="Phone" value={business.phone} />

      <SectionLabel text="Return" color={color} />
      <InfoRow label="Return #" value={r.returnNumber} />
      <InfoRow label="Date" value={`${formatDate(r.createdAt)} · ${formatTime(r.createdAt)}`} />
      <InfoRow label="Invoice #" value={r.invoiceNumber || r.purchase?.invoiceNumber} />

      <SectionLabel text="Supplier" color={color} />
      <InfoRow label="Name" value={r.supplierName || r.supplier?.name} />

      <SectionLabel text="Refund" color={color} />
      <InfoRow label="Total Return" value={formatPKR(r.totalReturnAmount)} />
    </>
  )
}

// ================================================================
// MAIN SCREEN
// ================================================================
export default function ReceiptsScreen() {
  const [activeType, setActiveType] = useState<DocType>('saleInvoice')
  const [search, setSearch] = useState('')
  const [previewId, setPreviewId] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)

  const meta = DOCS.find((d) => d.key === activeType)!

  const salesQ = useGetSalesQuery(
    { limit: 50 },
    { skip: activeType !== 'saleInvoice' || !!previewId }
  )
  const purchasesQ = useGetPurchasesQuery(
    { limit: 50 },
    { skip: activeType !== 'purchaseInvoice' || !!previewId }
  )
  const saleReturnsQ = useGetSaleReturnsQuery(
    { limit: 50 },
    { skip: activeType !== 'saleRefund' || !!previewId }
  )
  const purchaseReturnsQ = useGetPurchaseReturnsQuery(
    { limit: 50 },
    { skip: activeType !== 'purchaseRefund' || !!previewId }
  )

  const normalized = useMemo(() => {
    let raw: any[] = []
    if (activeType === 'saleInvoice') raw = salesQ.data?.sales || []
    else if (activeType === 'purchaseInvoice') raw = purchasesQ.data?.purchases || []
    else if (activeType === 'saleRefund') raw = saleReturnsQ.data?.returns || []
    else if (activeType === 'purchaseRefund') raw = purchaseReturnsQ.data?.returns || []

    return raw.map((r: any) => ({
      _id: r._id,
      title: r.invoiceNumber || r.returnNumber || r._id.slice(-8).toUpperCase(),
      subtitle:
        r.customerName || r.supplierName || r.customer?.name || r.supplier?.name || 'Walk-in',
      amount: r.grandTotal ?? r.totalReturnAmount ?? r.totalAmount ?? 0,
      status: r.paymentStatus || r.status || (r.status === 'cancelled' ? 'cancelled' : undefined),
      date: r.createdAt,
    }))
  }, [activeType, salesQ.data, purchasesQ.data, saleReturnsQ.data, purchaseReturnsQ.data])

  const filtered = useMemo(() => {
    if (!search.trim()) return normalized
    const q = search.toLowerCase()
    return normalized.filter(
      (n) => n.title?.toLowerCase().includes(q) || n.subtitle?.toLowerCase().includes(q)
    )
  }, [normalized, search])

  const listLoading =
    (activeType === 'saleInvoice' && salesQ.isLoading) ||
    (activeType === 'purchaseInvoice' && purchasesQ.isLoading) ||
    (activeType === 'saleRefund' && saleReturnsQ.isLoading) ||
    (activeType === 'purchaseRefund' && purchaseReturnsQ.isLoading)

  const listRefetch =
    activeType === 'saleInvoice'
      ? salesQ.refetch
      : activeType === 'purchaseInvoice'
        ? purchasesQ.refetch
        : activeType === 'saleRefund'
          ? saleReturnsQ.refetch
          : purchaseReturnsQ.refetch

  const listFetching =
    (activeType === 'saleInvoice' && salesQ.isFetching) ||
    (activeType === 'purchaseInvoice' && purchasesQ.isFetching) ||
    (activeType === 'saleRefund' && saleReturnsQ.isFetching) ||
    (activeType === 'purchaseRefund' && purchaseReturnsQ.isFetching)

  const skipPreview = !previewId
  const saleInvoiceQ = useGetSaleInvoiceQuery(previewId!, {
    skip: skipPreview || activeType !== 'saleInvoice',
  })
  const purchaseInvoiceQ = useGetPurchaseInvoiceQuery(previewId!, {
    skip: skipPreview || activeType !== 'purchaseInvoice',
  })
  const saleRefundQ = useGetSaleRefundReceiptQuery(previewId!, {
    skip: skipPreview || activeType !== 'saleRefund',
  })
  const purchaseRefundQ = useGetPurchaseRefundReceiptQuery(previewId!, {
    skip: skipPreview || activeType !== 'purchaseRefund',
  })

  const previewQ = useMemo(() => {
    switch (activeType) {
      case 'saleInvoice':
        return saleInvoiceQ
      case 'purchaseInvoice':
        return purchaseInvoiceQ
      case 'saleRefund':
        return saleRefundQ
      case 'purchaseRefund':
        return purchaseRefundQ
    }
  }, [activeType, saleInvoiceQ, purchaseInvoiceQ, saleRefundQ, purchaseRefundQ])

  const previewData = previewQ.data
  const previewLoading = previewQ.isLoading
  const previewError = previewQ.isError
  const previewErr = previewQ.error as any

  const buildPdfTarget = (): { url: string; fileName: string } | null => {
    if (!previewId) return null
    switch (activeType) {
      case 'saleInvoice':
        return {
          url: `${API_BASE}/sale-invoice/${previewId}?format=pdf`,
          fileName: `sale-invoice-${previewId}.pdf`,
        }
      case 'purchaseInvoice':
        return {
          url: `${API_BASE}/purchase/${previewId}?format=pdf`,
          fileName: `purchase-invoice-${previewId}.pdf`,
        }
      case 'saleRefund':
        return {
          url: `${API_BASE}/sale-refund/${previewId}?format=pdf`,
          fileName: `sale-refund-${previewId}.pdf`,
        }
      case 'purchaseRefund':
        return {
          url: `${API_BASE}/purchase-refund/${previewId}?format=pdf`,
          fileName: `purchase-refund-${previewId}.pdf`,
        }
      default:
        return null
    }
  }

  const getAndroidSafDirectory = async (): Promise<string | null> => {
    const savedUri = await AsyncStorage.getItem(SAF_DIR_KEY)
    if (savedUri) {
      try {
        await FileSystem.StorageAccessFramework.readDirectoryAsync(savedUri)
        return savedUri
      } catch {
        await AsyncStorage.removeItem(SAF_DIR_KEY)
      }
    }
    const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync()
    if (!permissions.granted) return null
    await AsyncStorage.setItem(SAF_DIR_KEY, permissions.directoryUri)
    return permissions.directoryUri
  }

  const handleGeneratePdf = async () => {
    if (!previewId || downloading) return
    if (!PDF_CAPABLE[activeType]) {
      Alert.alert('Not Available', 'PDF download for this document type is not enabled yet.')
      return
    }
    setDownloading(true)
    try {
      const token = await SecureStore.getItemAsync('token')
      if (!token) {
        Alert.alert('Authentication Error', 'Please login again.')
        return
      }
      const target = buildPdfTarget()
      if (!target) return
      console.log('[PDF] Fetching URL:', target.url)

      const response = await fetch(target.url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/pdf' },
      })

      if (!response.ok) {
        let serverMsg = `HTTP ${response.status}`
        try {
          const text = await response.text()
          const parsed = JSON.parse(text)
          if (parsed?.message) serverMsg = parsed.message
        } catch {}
        throw new Error(serverMsg)
      }

      const contentType = response.headers.get('content-type') || ''
      if (!contentType.includes('application/pdf')) {
        const peek = await response.text()
        throw new Error(`Server did not return a PDF (got "${contentType}"): ${peek.slice(0, 120)}`)
      }

      const arrayBuffer = await response.arrayBuffer()
      if (!isPdfBuffer(arrayBuffer)) {
        throw new Error('Downloaded file is not a valid PDF (bad header).')
      }

      if (Platform.OS === 'android') {
        const directoryUri = await getAndroidSafDirectory()
        if (!directoryUri) {
          Alert.alert(
            'Permission Required',
            'You need to choose a folder (e.g. Downloads) to save the PDF.'
          )
          return
        }
        const base64 = arrayBufferToBase64(arrayBuffer)
        const createdUri = await FileSystem.StorageAccessFramework.createFileAsync(
          directoryUri,
          target.fileName,
          'application/pdf'
        )
        await FileSystem.writeAsStringAsync(createdUri, base64, {
          encoding: FileSystem.EncodingType.Base64,
        })
        Alert.alert(
          'PDF Saved',
          `Saved as:\n\n${target.fileName}\n\nOpen "Files" or "Downloads" to view it.`,
          [{ text: 'OK' }]
        )
        return
      }

      const base64 = arrayBufferToBase64(arrayBuffer)
      const destUri = `${FileSystem.documentDirectory}${target.fileName}`
      await FileSystem.writeAsStringAsync(destUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      })
      Alert.alert('PDF Saved', `Saved as:\n\n${target.fileName}\n\nLocation:\n${destUri}`, [
        { text: 'OK' },
      ])
    } catch (error: any) {
      console.error('PDF download error:', error)
      Alert.alert(
        'Download Failed',
        error?.message || 'Something went wrong while downloading the PDF.'
      )
    } finally {
      setDownloading(false)
    }
  }

  const canDownloadPdf = PDF_CAPABLE[activeType]
  const pdfButtonLabel = canDownloadPdf
    ? activeType === 'saleInvoice' || activeType === 'purchaseInvoice'
      ? 'Download Invoice PDF'
      : 'Download Receipt PDF'
    : 'PDF not available yet'

  const animHeader = useSlideUp(0)
  const animList = useSlideUp(120)

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: T.bg }} edges={['top', 'left', 'right']}>
      {/* HEADER */}
      <Animated.View style={[animHeader]}>
        <View
          style={{
            backgroundColor: T.headerBg,
            paddingHorizontal: 20,
            paddingTop: 16,
            paddingBottom: 16,
            borderBottomWidth: 1,
            borderBottomColor: T.border,
          }}
        >
          <View
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <View>
              <Text style={{ fontSize: 24, fontWeight: '800', color: T.text, letterSpacing: -0.3 }}>
                Documents
              </Text>
              <Text style={{ fontSize: 12, color: T.textMuted, marginTop: 3 }}>
                Receipts & invoices · tap to view
              </Text>
            </View>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: T.accentSoft,
                borderWidth: 1,
                borderColor: T.accentBorder,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="documents-outline" size={20} color={T.accent} />
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, marginTop: 16 }}
          >
            {DOCS.map((d) => {
              const active = activeType === d.key
              return (
                <TouchableOpacity
                  key={d.key}
                  onPress={() => {
                    setActiveType(d.key)
                    setSearch('')
                    setPreviewId(null)
                  }}
                  activeOpacity={0.8}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 14,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: active ? d.color : T.surfaceAlt,
                    borderWidth: 1,
                    borderColor: active ? d.color : T.border,
                    shadowColor: active ? d.color : 'transparent',
                    shadowOpacity: active ? 0.25 : 0,
                    shadowRadius: 6,
                    shadowOffset: { width: 0, height: 2 },
                    elevation: active ? 2 : 0,
                  }}
                >
                  <Ionicons name={d.icon} size={13} color={active ? '#FFF' : T.textSoft} />
                  <Text
                    style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFF' : T.textSoft }}
                  >
                    {d.short}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>
      </Animated.View>

      {/* PREVIEW MODE */}
      {previewId ? (
        <ScrollView
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 20,
              paddingTop: 16,
              paddingBottom: 8,
            }}
          >
            <TouchableOpacity
              onPress={() => setPreviewId(null)}
              activeOpacity={0.75}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 12,
                height: 34,
                borderRadius: 17,
                backgroundColor: T.surface,
                borderWidth: 1,
                borderColor: T.border,
              }}
            >
              <Ionicons name="arrow-back" size={14} color={meta.color} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: meta.color }}>
                Back to list
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
            {previewLoading ? (
              <View
                style={{
                  backgroundColor: T.surface,
                  borderRadius: 22,
                  paddingVertical: 60,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: T.border,
                }}
              >
                <ActivityIndicator size="large" color={meta.color} />
                <Text style={{ fontSize: 12, color: T.textSoft, marginTop: 12 }}>Loading…</Text>
              </View>
            ) : previewError ? (
              <View
                style={{
                  backgroundColor: T.dangerSoft,
                  borderRadius: 22,
                  padding: 24,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: '#FECACA',
                }}
              >
                <Ionicons name="alert-circle-outline" size={32} color={T.danger} />
                <Text style={{ fontSize: 14, fontWeight: '700', color: T.danger, marginTop: 8 }}>
                  Could not load
                </Text>
                <Text style={{ fontSize: 12, color: T.danger, marginTop: 4, textAlign: 'center' }}>
                  {previewErr?.data?.message || 'Please try again'}
                </Text>
              </View>
            ) : previewData ? (
              <View
                style={{
                  backgroundColor: T.surface,
                  borderRadius: 22,
                  padding: 22,
                  borderWidth: 1,
                  borderColor: T.border,
                  shadowColor: T.shadow,
                  shadowOpacity: 0.04,
                  shadowRadius: 12,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: 2,
                }}
              >
                {activeType === 'saleInvoice' && (
                  <SaleInvoiceView data={previewData} color={meta.color} />
                )}
                {activeType === 'purchaseInvoice' && (
                  <PurchaseInvoiceView data={previewData} color={meta.color} />
                )}
                {activeType === 'saleRefund' && (
                  <SaleRefundView data={previewData} color={meta.color} />
                )}
                {activeType === 'purchaseRefund' && (
                  <PurchaseRefundView data={previewData} color={meta.color} />
                )}

                <TouchableOpacity
                  onPress={handleGeneratePdf}
                  activeOpacity={0.9}
                  disabled={downloading || !canDownloadPdf}
                  style={{
                    marginTop: 26,
                    height: 52,
                    borderRadius: 16,
                    backgroundColor: downloading || !canDownloadPdf ? T.textFaint : meta.color,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                    gap: 8,
                    shadowColor: meta.color,
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 4 },
                    elevation: 3,
                  }}
                >
                  {downloading ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <Ionicons name="download-outline" size={17} color="#FFF" />
                  )}
                  <Text style={{ color: '#FFF', fontSize: 13.5, fontWeight: '800' }}>
                    {downloading ? 'Downloading…' : pdfButtonLabel}
                  </Text>
                </TouchableOpacity>
                <Text
                  style={{ fontSize: 10.5, color: T.textMuted, textAlign: 'center', marginTop: 10 }}
                >
                  {canDownloadPdf
                    ? Platform.OS === 'android'
                      ? 'Saves to the folder you choose (e.g. Downloads)'
                      : "Saves to your app's Documents folder"
                    : 'Backend endpoint for this type does not generate PDFs yet'}
                </Text>
              </View>
            ) : null}
          </View>
        </ScrollView>
      ) : (
        /* LIST MODE */
        <Animated.View style={[animList, { flex: 1 }]}>
          <View style={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14 }}>
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder={`Search ${meta.label.toLowerCase()}s…`}
            />
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 20,
              paddingBottom: 12,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '800',
                color: T.textMuted,
                textTransform: 'uppercase',
                letterSpacing: 0.8,
              }}
            >
              {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
            </Text>
            <TouchableOpacity
              onPress={listRefetch}
              activeOpacity={0.75}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
            >
              <Ionicons name="refresh-outline" size={13} color={meta.color} />
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: meta.color }}>Refresh</Text>
            </TouchableOpacity>
          </View>

          {listLoading ? (
            <View style={{ paddingVertical: 60, alignItems: 'center' }}>
              <ActivityIndicator size="large" color={meta.color} />
            </View>
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={(item) => item._id}
              contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
              refreshing={listFetching}
              onRefresh={listRefetch}
              renderItem={({ item }) => (
                <DocRow item={item} color={meta.color} onPress={() => setPreviewId(item._id)} />
              )}
              ListEmptyComponent={
                <View style={{ alignItems: 'center', paddingVertical: 60 }}>
                  <View
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 36,
                      backgroundColor: T.surfaceAlt,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 14,
                    }}
                  >
                    <Ionicons name="file-tray-outline" size={28} color={T.textMuted} />
                  </View>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: T.text }}>
                    No {meta.label.toLowerCase()}s found
                  </Text>
                  <Text style={{ fontSize: 12.5, color: T.textSoft, marginTop: 5 }}>
                    {search ? 'Try a different search term' : 'Create one from the main menu'}
                  </Text>
                </View>
              }
            />
          )}
        </Animated.View>
      )}
    </SafeAreaView>
  )
}
