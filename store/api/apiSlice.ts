import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import * as SecureStore from 'expo-secure-store'

export const apiSlice = createApi({
  reducerPath: 'api',

  baseQuery: fetchBaseQuery({
    baseUrl: 'http://192.168.100.10:3300/api',

    prepareHeaders: async (headers) => {
      const token = await SecureStore.getItemAsync('token')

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
  ],

  endpoints: () => ({}),
})
