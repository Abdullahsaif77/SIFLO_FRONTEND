// store/api/supplierLedgerApi.ts
import { apiSlice } from './apiSlice'

// ================================================================
// TYPES
// ================================================================
export type SupplierLedgerEntryType =
  'purchase' | 'payment' | 'opening' | 'adjustment' | 'refund' | 'purchase_return' | 'discount'

export type SupplierLedgerEntry = {
  _id: string
  supplier: string
  type: SupplierLedgerEntryType
  direction: 'debit' | 'credit'
  amount: number
  balanceAfter: number
  reference?: string
  referenceId?: string | null
  description?: string
  paymentMethod?: string
  transactionDate: string
  createdAt: string
}

export type SupplierLedgerSummary = {
  openingBalance: number
  totalPurchases: number
  totalPayments: number
  totalReturns: number
  totalAdjustments: number
  closingBalance: number
  currentBalance: number
  entryCount: number
}

export type SupplierStatement = {
  supplier: {
    _id: string
    name: string
    phone?: string
    email?: string
    address?: string
    company?: string
    currentBalance: number
  }
  from?: string | null
  to?: string | null
  openingBalance: number
  closingBalance: number
  totalDebit?: number
  totalCredit?: number
  entries: SupplierLedgerEntry[]
}

export type SupplierOutstanding = {
  supplierId: string
  name: string
  phone?: string
  currentBalance: number
  outstanding: number
  advance: number
  creditLimit?: number
  isOverCreditLimit?: boolean
}

export type SupplierBalanceHistoryPoint = {
  date: string
  balance: number
  type?: SupplierLedgerEntryType
  debit?: number
  credit?: number
  amount?: number
}

// ================================================================
// QUERY PARAMS
// ================================================================
export type SupplierLedgerParams = {
  supplierId: string
  from?: string
  to?: string
  type?: SupplierLedgerEntryType
  page?: number
  limit?: number
}

export type SupplierStatementParams = {
  supplierId: string
  from?: string
  to?: string
}

export type SupplierBalanceHistoryParams = {
  supplierId: string
  from?: string
  to?: string
}

// ================================================================
// API SLICE EXTENSION
// ================================================================
export const supplierLedgerApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /:supplierId/ledger
    getSupplierLedger: build.query({
      query: ({ supplierId, ...params }: SupplierLedgerParams) => ({
        url: `/${supplierId}/ledger`,
        method: 'GET',
        params,
      }),
      providesTags: (_res, _err, arg: SupplierLedgerParams) => [
        { type: 'SupplierLedger' as const, id: String(arg.supplierId) },
      ],
    }),

    // GET /:supplierId/ledger-summary
    getSupplierLedgerSummary: build.query({
      query: ({ supplierId, ...params }: SupplierStatementParams) => ({
        url: `/${supplierId}/ledger-summary`,
        method: 'GET',
        params,
      }),
      providesTags: (_res, _err, arg: SupplierStatementParams) => [
        { type: 'SupplierLedgerSummary' as const, id: String(arg.supplierId) },
      ],
    }),

    // GET /:supplierId/statement
    getSupplierStatement: build.query({
      query: ({ supplierId, ...params }: SupplierStatementParams) => ({
        url: `/${supplierId}/statement`,
        method: 'GET',
        params,
      }),
      providesTags: (_res, _err, arg: SupplierStatementParams) => [
        { type: 'SupplierStatement' as const, id: String(arg.supplierId) },
      ],
    }),

    // GET /:supplierId/balance
    getSupplierOutstandingBalance: build.query({
      query: ({ supplierId }: { supplierId: string }) => ({
        url: `/${supplierId}/balance`,
        method: 'GET',
      }),
      providesTags: (_res, _err, arg: { supplierId: string }) => [
        { type: 'SupplierOutstanding' as const, id: String(arg.supplierId) },
      ],
    }),

    // GET /:supplierId/balance-history
    getSupplierBalanceHistory: build.query({
      query: ({ supplierId, ...params }: SupplierBalanceHistoryParams) => ({
        url: `/${supplierId}/balance-history`,
        method: 'GET',
        params,
      }),
      providesTags: (_res, _err, arg: SupplierBalanceHistoryParams) => [
        { type: 'SupplierBalanceHistory' as const, id: String(arg.supplierId) },
      ],
    }),

    // GET /:supplierId/purchases
    getSupplierPurchaseHistory: build.query({
      query: ({
        supplierId,
        ...params
      }: {
        supplierId: string
        page?: number
        limit?: number
      }) => ({
        url: `/${supplierId}/purchases`,
        method: 'GET',
        params,
      }),
      providesTags: (_res, _err, arg: { supplierId: string }) => [
        { type: 'SupplierPurchases' as const, id: String(arg.supplierId) },
      ],
    }),

    // GET /:supplierId/returns
    getSupplierReturns: build.query({
      query: ({
        supplierId,
        ...params
      }: {
        supplierId: string
        page?: number
        limit?: number
      }) => ({
        url: `/${supplierId}/returns`,
        method: 'GET',
        params,
      }),
      providesTags: (_res, _err, arg: { supplierId: string }) => [
        { type: 'SupplierReturns' as const, id: String(arg.supplierId) },
      ],
    }),
  }),
})

// ================================================================
// HOOKS
// ================================================================
export const {
  useGetSupplierLedgerQuery,
  useGetSupplierLedgerSummaryQuery,
  useGetSupplierStatementQuery,
  useGetSupplierOutstandingBalanceQuery,
  useGetSupplierBalanceHistoryQuery,
  useGetSupplierPurchaseHistoryQuery,
  useGetSupplierReturnsQuery,
} = supplierLedgerApi
