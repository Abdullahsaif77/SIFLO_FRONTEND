// store/api/dashboardApi.ts
import { apiSlice } from './apiSlice'

// ================================================================
// TYPES
// ================================================================
export type TodaySalesResponse = {
  total: number
  count: number
  [key: string]: any
}

export type TodayPurchasesResponse = {
  total: number
  count: number
  [key: string]: any
}

export type TodayExpensesResponse = {
  total: number
  count: number
  [key: string]: any
}

export type TodayProfitResponse = {
  revenue: number
  cogs: number
  expenses: number
  grossProfit: number
  netProfit: number
  [key: string]: any
}

export type ReceivablesResponse = {
  totalReceivable: number
  count: number
  customers?: any[]
  [key: string]: any
}

export type PayablesResponse = {
  totalPayable: number
  count: number
  suppliers?: any[]
  [key: string]: any
}

export type RecentSalesResponse = {
  sales: any[]
  count?: number
  [key: string]: any
}

export type RecentPurchasesResponse = {
  purchases: any[]
  count?: number
  [key: string]: any
}

export type SalesChartParams = {
  period?: 'day' | 'week' | 'month' | 'year'
  year?: number
  month?: number
}

export type SalesChartResponse = {
  data: any[]
  [key: string]: any
}

export type ProfitChartParams = {
  period?: 'day' | 'week' | 'month' | 'year'
  year?: number
  month?: number
}

export type ProfitChartResponse = {
  data: any[]
  [key: string]: any
}

// ================================================================
// API SLICE EXTENSION
// ================================================================
export const dashboardApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /dashboard/today-sales
    getTodaySales: build.query<TodaySalesResponse, void>({
      query: () => ({ url: '/dashboard/today-sales', method: 'GET' }),
      providesTags: ['Dashboard'],
    }),

    // GET /dashboard/today-purchases
    getTodayPurchases: build.query<TodayPurchasesResponse, void>({
      query: () => ({ url: '/dashboard/today-purchases', method: 'GET' }),
      providesTags: ['Dashboard'],
    }),

    // GET /dashboard/today-expenses
    getTodayExpenses: build.query<TodayExpensesResponse, void>({
      query: () => ({ url: '/dashboard/today-expenses', method: 'GET' }),
      providesTags: ['Dashboard'],
    }),

    // GET /dashboard/today-profit
    getTodayProfit: build.query<TodayProfitResponse, void>({
      query: () => ({ url: '/dashboard/today-profit', method: 'GET' }),
      providesTags: ['Dashboard'],
    }),

    // GET /dashboard/receivables
    getReceivables: build.query<ReceivablesResponse, void>({
      query: () => ({ url: '/dashboard/receivables', method: 'GET' }),
      providesTags: ['Dashboard'],
    }),

    // GET /dashboard/payables
    getPayables: build.query<PayablesResponse, void>({
      query: () => ({ url: '/dashboard/payables', method: 'GET' }),
      providesTags: ['Dashboard'],
    }),

    // GET /dashboard/recent-sales
    getRecentSales: build.query<RecentSalesResponse, { limit?: number } | void>({
      query: (params) => ({
        url: '/dashboard/recent-sales',
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: ['Dashboard'],
    }),

    // GET /dashboard/recent-purchases
    getRecentPurchases: build.query<RecentPurchasesResponse, { limit?: number } | void>({
      query: (params) => ({
        url: '/dashboard/recent-purchases',
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: ['Dashboard'],
    }),

    // GET /dashboard/sales-chart
    getSalesChart: build.query<SalesChartResponse, SalesChartParams | void>({
      query: (params) => ({
        url: '/dashboard/sales-chart',
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: ['Dashboard'],
    }),

    // GET /dashboard/profit-chart
    getProfitChart: build.query<ProfitChartResponse, ProfitChartParams | void>({
      query: (params) => ({
        url: '/dashboard/profit-chart',
        method: 'GET',
        params: params || undefined,
      }),
      providesTags: ['Dashboard'],
    }),
  }),
})

// ================================================================
// HOOKS
// ================================================================
export const {
  useGetTodaySalesQuery,
  useGetTodayPurchasesQuery,
  useGetTodayExpensesQuery,
  useGetTodayProfitQuery,
  useGetReceivablesQuery,
  useGetPayablesQuery,
  useGetRecentSalesQuery,
  useGetRecentPurchasesQuery,
  useGetSalesChartQuery,
  useGetProfitChartQuery,
} = dashboardApi
