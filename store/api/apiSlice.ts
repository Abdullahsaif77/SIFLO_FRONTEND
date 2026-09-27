import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import * as SecureStore from 'expo-secure-store'
import { API_BASE, TOKEN_KEY } from '../config'

let cachedToken: string | null = null
let tokenLoaded = false

export async function getToken(): Promise<string | null> {
  if (tokenLoaded) return cachedToken
  cachedToken = await SecureStore.getItemAsync(TOKEN_KEY)
  tokenLoaded = true
  return cachedToken
}

export function clearTokenCache() {
  cachedToken = null
  tokenLoaded = false
}

export const apiSlice = createApi({
  reducerPath: 'api',

  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE,

    prepareHeaders: async (headers) => {
      const token = await getToken()
      if (token) {
        headers.set('Authorization', `Bearer ${token}`)
      }
      return headers
    },
  }),

  tagTypes: [
    'CashSession',
    'CashTransaction',
    'CashBalance',

    'Customer',
    'CustomerLedger',
    'CustomerLedgerSummary',
    'CustomerStatement',
    'CustomerOutstanding',
    'CustomerPayments',
    'CustomerBalanceHistory',

    'Supplier',
    'SupplierLedger',
    'SupplierLedgerSummary',
    'SupplierStatement',
    'SupplierOutstanding',
    'SupplierBalanceHistory',
    'SupplierPurchases',
    'SupplierReturns',
    'SupplierPayments',

    'Backup',
    'BackupLog',

    'Dashboard',
  ],

  endpoints: () => ({}),
})
