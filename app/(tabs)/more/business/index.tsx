// screens/BusinessInfoScreen.tsx
import React, { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view'
import * as SecureStore from 'expo-secure-store' // ✅ NEW
import { useRouter } from 'expo-router' // ✅ NEW

import {
  useGetBusinessInfoQuery,
  useCreateBusinessInfoMutation,
  useUpdateBusinessInfoMutation,
} from '../../../../store/api/businessApi'

// ---------- Theme ----------
const THEME = {
  hero: '#1E40AF',
  primary: '#2563EB',
  primarySoft: '#3B82F6',
  tint: '#EFF6FF',
  tintBorder: '#BFDBFE',
  textOnHero: '#DBEAFE',
  danger: '#F43F5E', // ✅ NEW — for logout
}

// ---------- Types ----------
type BusinessForm = {
  name: string
  phone: string
  email: string
  address: string
  taxId: string
  currency: string
  notes: string
}

const EMPTY_FORM: BusinessForm = {
  name: '',
  phone: '',
  email: '',
  address: '',
  taxId: '',
  currency: 'PKR',
  notes: '',
}

// ✅ NEW — change this to match your actual SecureStore key
const TOKEN_KEY = 'token'

// ================================================================
// SCREEN
// ================================================================
export default function BusinessInfoScreen() {
  const router = useRouter() // ✅ NEW

  const { data, isLoading, refetch } = useGetBusinessInfoQuery()
  const [createBusinessInfo, { isLoading: creating }] = useCreateBusinessInfoMutation()
  const [updateBusinessInfo, { isLoading: updating }] = useUpdateBusinessInfoMutation()

  const business = data?.business

  const [formEdits, setFormEdits] = useState<Partial<BusinessForm>>({})
  const [errors, setErrors] = useState<Partial<Record<keyof BusinessForm, string>>>({})
  const [editing, setEditing] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false) // ✅ NEW

  const form: BusinessForm = {
    name: formEdits.name ?? business?.name ?? '',
    phone: formEdits.phone ?? business?.phone ?? '',
    email: formEdits.email ?? business?.email ?? '',
    address: formEdits.address ?? business?.address ?? '',
    taxId: formEdits.taxId ?? business?.taxId ?? '',
    currency: formEdits.currency ?? business?.currency ?? 'PKR',
    notes: formEdits.notes ?? business?.notes ?? '',
  }

  const dirty = Object.keys(formEdits).length > 0
  const showForm = editing || (!isLoading && !business)

  const setField = (key: keyof BusinessForm, value: string) => {
    setFormEdits((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors((prev) => {
        const n = { ...prev }
        delete n[key]
        return n
      })
    }
  }

  const validate = () => {
    const next: Partial<Record<keyof BusinessForm, string>> = {}
    if (!form.name.trim()) next.name = 'Business name is required'
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Invalid email'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return
    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address: form.address.trim(),
      taxId: form.taxId.trim(),
      currency: form.currency.trim() || 'PKR',
      notes: form.notes.trim(),
    }

    try {
      if (business?._id) {
        await updateBusinessInfo(payload).unwrap()
        Alert.alert('Success', 'Business info updated')
      } else {
        await createBusinessInfo(payload).unwrap()
        Alert.alert('Success', 'Business info saved')
      }
      setFormEdits({})
      setEditing(false)
      refetch()
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Failed to save')
    }
  }

  const handleCancel = () => {
    setFormEdits({})
    setErrors({})
    setEditing(false)
  }

  // ✅ NEW — Logout flow
  const performLogout = async () => {
    setLoggingOut(true)
    try {
      // 1. Remove the token from SecureStore
      await SecureStore.deleteItemAsync(TOKEN_KEY)

      // 2. If you also store user info, remove it too:
      // await SecureStore.deleteItemAsync('user')
      // await SecureStore.deleteItemAsync('refreshToken')

      // 3. Clear any in-memory auth state (if you have it)
      // e.g. dispatch(logoutAction())
      // Or if using RTK Query apiSlice: dispatch(apiSlice.util.resetApiState())

      // 4. Navigate to login / welcome
      router.replace('/(auth)/login')
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to log out')
    } finally {
      setLoggingOut(false)
    }
  }

  const handleLogout = () => {
    Alert.alert('Log Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: performLogout,
      },
    ])
  }

  const busy = creating || updating

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center">
        <ActivityIndicator size="large" color={THEME.primary} />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50" edges={['top', 'left', 'right']}>
      {/* ---------- Header ---------- */}
      <View className="px-5 pt-4 pb-4 bg-white border-b border-gray-100">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-[28px] font-bold text-gray-900">Business</Text>
            <Text className="text-[12px] text-gray-500 mt-0.5">
              {business ? 'Your business profile' : 'Set up your business info'}
            </Text>
          </View>

          {business && !showForm ? (
            <TouchableOpacity
              onPress={() => setEditing(true)}
              className="flex-row items-center h-10 px-4 rounded-full"
              style={{ backgroundColor: THEME.tint }}
              activeOpacity={0.75}
            >
              <Ionicons name="pencil" size={14} color={THEME.primary} />
              <Text className="text-[13px] font-bold ml-1.5" style={{ color: THEME.primary }}>
                Edit
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <KeyboardAwareScrollView
        contentContainerStyle={{ paddingBottom: 60 }}
        keyboardShouldPersistTaps="handled"
        enableOnAndroid
        showsVerticalScrollIndicator={false}
      >
        {/* ---------- Hero card ---------- */}
        <View className="px-5 pt-5">
          <View className="rounded-3xl p-5" style={{ backgroundColor: THEME.hero }}>
            <View className="flex-row items-center justify-between mb-3">
              <View
                className="w-14 h-14 rounded-2xl items-center justify-center"
                style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}
              >
                <Ionicons name="storefront-outline" size={26} color="#FFF" />
              </View>
              <View
                className="px-2.5 py-1 rounded-full"
                style={{ backgroundColor: 'rgba(255,255,255,0.15)' }}
              >
                <Text className="text-white text-[10px] font-bold uppercase tracking-wider">
                  {business ? 'Active' : 'Not Set'}
                </Text>
              </View>
            </View>

            <Text
              className="text-[11px] font-bold uppercase tracking-wider mb-1"
              style={{ color: THEME.textOnHero }}
            >
              Business Name
            </Text>
            <Text className="text-[24px] font-bold text-white" numberOfLines={2}>
              {business?.name || form.name || 'Add your business'}
            </Text>

            {business?.phone ? (
              <View className="flex-row items-center mt-3">
                <Ionicons name="call-outline" size={13} color={THEME.textOnHero} />
                <Text className="text-[12px] ml-1.5" style={{ color: THEME.textOnHero }}>
                  {business.phone}
                </Text>
              </View>
            ) : null}

            {business?.email ? (
              <View className="flex-row items-center mt-1.5">
                <Ionicons name="mail-outline" size={13} color={THEME.textOnHero} />
                <Text className="text-[12px] ml-1.5" style={{ color: THEME.textOnHero }}>
                  {business.email}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* ---------- Empty state ---------- */}
        {!business && !showForm ? (
          <View className="items-center justify-center py-16 px-8">
            <View
              className="w-16 h-16 rounded-full items-center justify-center mb-3"
              style={{ backgroundColor: THEME.tint }}
            >
              <Ionicons name="storefront-outline" size={28} color={THEME.primary} />
            </View>
            <Text className="text-[14px] font-bold text-gray-900">No business info yet</Text>
            <Text className="text-[12px] text-gray-500 mt-1 mb-5 text-center">
              Add your business details to use them on invoices and receipts
            </Text>
            <TouchableOpacity
              onPress={() => setEditing(true)}
              className="flex-row items-center px-5 h-11 rounded-full"
              style={{ backgroundColor: THEME.primary }}
            >
              <Ionicons name="add" size={18} color="#FFF" />
              <Text className="text-white text-[13px] font-bold ml-1">Add Business Info</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* ---------- Form ---------- */}
        {showForm ? (
          <View className="px-5 pt-6">
            <SectionLabel text="Basic Info" />

            <Field
              label="Business Name *"
              icon="storefront-outline"
              value={form.name}
              onChangeText={(t) => setField('name', t)}
              placeholder="e.g. Al-Madina Traders"
              error={errors.name}
            />

            <Field
              label="Phone"
              icon="call-outline"
              value={form.phone}
              onChangeText={(t) => setField('phone', t)}
              placeholder="+92 300 1234567"
              keyboardType="phone-pad"
            />

            <Field
              label="Email"
              icon="mail-outline"
              value={form.email}
              onChangeText={(t) => setField('email', t)}
              placeholder="contact@business.com"
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email}
            />

            <SectionLabel text="Details" />

            <Field
              label="Address"
              icon="location-outline"
              value={form.address}
              onChangeText={(t) => setField('address', t)}
              placeholder="Shop #, street, city"
              multiline
            />

            <View className="flex-row gap-3">
              <View style={{ flex: 1 }}>
                <Field
                  label="Tax ID / NTN"
                  icon="document-text-outline"
                  value={form.taxId}
                  onChangeText={(t) => setField('taxId', t)}
                  placeholder="Optional"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  label="Currency"
                  icon="cash-outline"
                  value={form.currency}
                  onChangeText={(t) => setField('currency', t.toUpperCase())}
                  placeholder="PKR"
                  autoCapitalize="characters"
                  maxLength={5}
                />
              </View>
            </View>

            <SectionLabel text="Notes" />
            <Field
              label="Notes"
              icon="chatbox-ellipses-outline"
              value={form.notes}
              onChangeText={(t) => setField('notes', t)}
              placeholder="Anything else worth remembering"
              multiline
            />

            {/* ---------- Actions ---------- */}
            <View className="flex-row gap-3 mt-6">
              <TouchableOpacity
                onPress={handleCancel}
                disabled={busy}
                className="flex-1 h-14 rounded-2xl bg-white border border-gray-200 items-center justify-center"
              >
                <Text className="text-gray-700 text-[14px] font-bold">Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSave}
                disabled={busy}
                className="flex-1 h-14 rounded-2xl items-center justify-center flex-row gap-2"
                style={{
                  backgroundColor: busy ? '#93C5FD' : THEME.primary,
                }}
              >
                {busy ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark" size={18} color="#FFF" />
                    <Text className="text-white text-[14px] font-bold">
                      {business ? 'Update' : 'Save'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {dirty ? (
              <View className="flex-row items-center justify-center mt-3">
                <Ionicons name="ellipse" size={6} color="#F59E0B" />
                <Text className="text-[11px] text-amber-600 ml-1.5">You have unsaved changes</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* ---------- Read-only view ---------- */}
        {business && !showForm ? (
          <View className="px-5 pt-6">
            <SectionLabel text="Contact" />

            <InfoRow
              icon="call-outline"
              label="Phone"
              value={business.phone || '—'}
              empty={!business.phone}
            />
            <InfoRow
              icon="mail-outline"
              label="Email"
              value={business.email || '—'}
              empty={!business.email}
            />

            <SectionLabel text="Details" />

            <InfoRow
              icon="location-outline"
              label="Address"
              value={business.address || '—'}
              empty={!business.address}
              multiline
            />
            <InfoRow
              icon="document-text-outline"
              label="Tax ID / NTN"
              value={business.taxId || '—'}
              empty={!business.taxId}
            />
            <InfoRow icon="cash-outline" label="Currency" value={business.currency || 'PKR'} />

            {business.notes ? (
              <>
                <SectionLabel text="Notes" />
                <View className="bg-white border border-gray-100 rounded-2xl p-4">
                  <Text className="text-[13px] text-gray-700 leading-5">{business.notes}</Text>
                </View>
              </>
            ) : null}

            <View className="items-center mt-8">
              <Text className="text-[10px] text-gray-400 uppercase tracking-wider">
                Last updated
              </Text>
              <Text className="text-[12px] text-gray-500 mt-1">
                {business.updatedAt
                  ? new Date(business.updatedAt).toLocaleDateString('en-PK', {
                      dateStyle: 'medium',
                    })
                  : '—'}
              </Text>
            </View>
          </View>
        ) : null}

        {/* ✅ NEW — Logout button (always visible at bottom) */}
        <View className="px-5 mt-10 mb-4">
          <TouchableOpacity
            onPress={handleLogout}
            disabled={loggingOut}
            className="flex-row items-center justify-center gap-2 h-14 rounded-2xl border"
            style={{
              backgroundColor: loggingOut ? '#FEE2E2' : '#FFF1F2',
              borderColor: '#FECDD3',
            }}
            activeOpacity={0.85}
          >
            {loggingOut ? (
              <ActivityIndicator color={THEME.danger} />
            ) : (
              <>
                <Ionicons name="log-out-outline" size={18} color={THEME.danger} />
                <Text className="text-rose-600 text-[15px] font-bold">Log Out</Text>
              </>
            )}
          </TouchableOpacity>

          <Text className="text-[11px] text-gray-400 text-center mt-3">
            You&apos;ll need to sign in again to access your account.
          </Text>
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  )
}

// ================================================================
// SMALL COMPONENTS
// ================================================================
function SectionLabel({ text }: { text: string }) {
  return (
    <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3 mt-2">
      {text}
    </Text>
  )
}

function Field({
  label,
  icon,
  value,
  onChangeText,
  placeholder,
  error,
  multiline,
  keyboardType,
  autoCapitalize,
  maxLength,
}: {
  label: string
  icon: keyof typeof Ionicons.glyphMap
  value: string
  onChangeText: (t: string) => void
  placeholder?: string
  error?: string
  multiline?: boolean
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'numeric'
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'
  maxLength?: number
}) {
  return (
    <View className="mb-4">
      <View className="flex-row items-center mb-2">
        <Ionicons name={icon} size={13} color="#9CA3AF" />
        <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider ml-1.5">
          {label}
        </Text>
      </View>
      <TextInput
        className={`bg-white border rounded-2xl px-4 ${
          multiline ? 'py-3.5 min-h-[88px]' : 'h-12'
        } text-[14px] text-gray-900 ${error ? 'border-rose-300' : 'border-gray-200'}`}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        maxLength={maxLength}
        textAlignVertical={multiline ? 'top' : 'center'}
      />
      {error ? <Text className="text-[11px] text-rose-500 mt-1.5 ml-1">{error}</Text> : null}
    </View>
  )
}

function InfoRow({
  icon,
  label,
  value,
  empty,
  multiline,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value: string
  empty?: boolean
  multiline?: boolean
}) {
  return (
    <View className="bg-white border border-gray-100 rounded-2xl p-4 mb-2.5 flex-row items-start">
      <View className="w-9 h-9 rounded-xl bg-gray-50 items-center justify-center mr-3">
        <Ionicons name={icon} size={16} color="#6B7280" />
      </View>
      <View className="flex-1">
        <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">
          {label}
        </Text>
        <Text
          className={`text-[14px] ${
            empty ? 'text-gray-300 italic' : 'text-gray-900 font-semibold'
          }`}
          numberOfLines={multiline ? undefined : 1}
        >
          {value}
        </Text>
      </View>
    </View>
  )
}
