// store/api/customerLedgerApi.ts
import { apiSlice } from './apiSlice'

// ================================================================
// TYPES
// ================================================================
export type LedgerEntryType =
  'sale' | 'payment' | 'opening' | 'adjustment' | 'refund' | 'sale_return' | 'discount'

export type LedgerEntry = {
  _id: string
  customer: string
  type: LedgerEntryType
  direction: 'debit' | 'credit'
  amount: number
  balanceAfter: number
  reference?: string
  description?: string
  transactionDate: string
  createdAt: string
}

export type LedgerSummary = {
  openingBalance: number
  totalSales: number
  totalPayments: number
  totalReturns: number
  totalAdjustments: number
  closingBalance: number
  currentBalance: number
  entryCount: number
}

export type CustomerStatement = {
  customer: {
    _id: string
    name: string
    phone?: string
    email?: string
    address?: string
    currentBalance: number
  }
  from?: string
  to?: string
  openingBalance: number
  closingBalance: number
  entries: LedgerEntry[]
}

export type CustomerOutstanding = {
  customer: { _id: string; name: string; phone?: string; currentBalance: number }
  totalOutstanding: number
  overdueAmount?: number
  buckets?: {
    current: number
    days30: number
    days60: number
    days90: number
    days90Plus: number
  }
  invoices?: {
    saleId: string
    invoiceNumber?: string
    date: string
    total: number
    paid: number
    remaining: number
    ageDays: number
  }[]
}

export type BalanceHistoryPoint = {
  date: string
  balance: number
}

export type LedgerParams = {
  customerId: string
  from?: string
  to?: string
  type?: LedgerEntryType
  page?: number
  limit?: number
}

export type PaymentsHistoryParams = {
  customerId: string
  from?: string
  to?: string
  page?: number
  limit?: number
}

export type BalanceHistoryParams = {
  customerId: string
  from?: string
  to?: string
}

// ================================================================
// API SLICE EXTENSION
// ================================================================
export const customerLedgerApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /customer-ledger/:customerId
    getCustomerLedger: build.query({
      query: ({ customerId, ...params }: LedgerParams) => ({
        url: `/customer-ledger/${customerId}`,
        method: 'GET',
        params,
      }),
      providesTags: (_res, _err, arg: LedgerParams) => [
        { type: 'CustomerLedger' as const, id: arg.customerId },
      ],
    }),

    // GET /customer-ledger-summary/:customerId
    getCustomerLedgerSummary: build.query({
      query: ({ customerId, ...params }: { customerId: string; from?: string; to?: string }) => ({
        url: `/customer-ledger-summary/${customerId}`,
        method: 'GET',
        params,
      }),
      providesTags: (_res, _err, arg: { customerId: string }) => [
        { type: 'CustomerLedgerSummary' as const, id: arg.customerId },
      ],
    }),

    // GET /customer-statement/:customerId
    getCustomerStatement: build.query({
      query: ({ customerId, ...params }: { customerId: string; from?: string; to?: string }) => ({
        url: `/customer-statement/${customerId}`,
        method: 'GET',
        params,
      }),
      providesTags: (_res, _err, arg: { customerId: string }) => [
        { type: 'CustomerStatement' as const, id: arg.customerId },
      ],
    }),

    // GET /customer-outstanding/:customerId
    getCustomerOutstanding: build.query({
      query: ({ customerId }: { customerId: string }) => ({
        url: `/customer-outstanding/${customerId}`,
        method: 'GET',
      }),
      providesTags: (_res, _err, arg: { customerId: string }) => [
        { type: 'CustomerOutstanding' as const, id: arg.customerId },
      ],
    }),

    // GET /customer-balance-history/:customerId
    getCustomerBalanceHistory: build.query({
      query: ({ customerId, ...params }: BalanceHistoryParams) => ({
        url: `/customer-balance-history/${customerId}`,
        method: 'GET',
        params,
      }),
      providesTags: (_res, _err, arg: BalanceHistoryParams) => [
        { type: 'CustomerBalanceHistory' as const, id: arg.customerId },
      ],
    }),
  }),
})

// ================================================================
// HOOKS
// ================================================================
export const {
  useGetCustomerLedgerQuery,
  useGetCustomerLedgerSummaryQuery,
  useGetCustomerStatementQuery,
  useGetCustomerOutstandingQuery,
  useGetCustomerBalanceHistoryQuery,
} = customerLedgerApi
