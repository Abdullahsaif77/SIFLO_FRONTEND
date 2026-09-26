// store/api/cashApi.ts
import { apiSlice } from './apiSlice'

export const CashApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // ================================================================
    // CASH SESSIONS
    // ================================================================
    getCashSessions: build.query({
      query: (params) => ({ url: '/get-sessions', method: 'GET', params }),
      providesTags: (result) =>
        result?.sessions
          ? [
              ...result.sessions.map((s: any) => ({ type: 'CashSession' as const, id: s._id })),
              { type: 'CashSession' as const, id: 'LIST' },
            ]
          : [{ type: 'CashSession' as const, id: 'LIST' }],
    }),

    getCurrentCashSession: build.query({
      query: () => ({ url: '/current-sessions', method: 'GET' }),
      providesTags: [{ type: 'CashSession' as const, id: 'CURRENT' }],
    }),

    getDailyCashReport: build.query({
      query: (params) => ({ url: '/daily-sessions', method: 'GET', params }),
      providesTags: [{ type: 'CashSession' as const, id: 'DAILY' }],
    }),

    getCashSession: build.query({
      query: (id) => ({ url: `/get-session/${id}`, method: 'GET' }),
      providesTags: (result, error, id) => [{ type: 'CashSession' as const, id }],
    }),

    openCashSession: build.mutation({
      query: (data) => ({ url: '/open-session', method: 'POST', body: data }),
      invalidatesTags: [
        { type: 'CashSession' as const, id: 'LIST' },
        { type: 'CashSession' as const, id: 'CURRENT' },
        { type: 'CashTransaction' as const, id: 'LIST' },
        { type: 'CashBalance' as const },
      ],
    }),

    closeCashSession: build.mutation({
      query: ({ id, ...data }) => ({
        url: `/close-session/${id}`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'CashSession' as const, id },
        { type: 'CashSession' as const, id: 'LIST' },
        { type: 'CashSession' as const, id: 'CURRENT' },
        { type: 'CashTransaction' as const, id: 'LIST' },
        { type: 'CashBalance' as const },
      ],
    }),

    reconcileCashSession: build.mutation({
      query: ({ id, ...data }) => ({
        url: `/reconcile-session/${id}`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'CashSession' as const, id },
        { type: 'CashSession' as const, id: 'LIST' },
        { type: 'CashSession' as const, id: 'CURRENT' },
        { type: 'CashTransaction' as const, id: 'LIST' },
        { type: 'CashBalance' as const },
      ],
    }),

    deleteCashSession: build.mutation({
      query: (id) => ({ url: `/delete-sessions/${id}`, method: 'DELETE' }),
      invalidatesTags: [
        { type: 'CashSession' as const, id: 'LIST' },
        { type: 'CashSession' as const, id: 'CURRENT' },
        { type: 'CashBalance' as const },
      ],
    }),

    // ================================================================
    // CASH TRANSACTIONS
    // ================================================================
    getCashTransactions: build.query({
      query: (params) => ({ url: '/get-transactions', method: 'GET', params }),
      providesTags: (result) =>
        result?.transactions
          ? [
              ...result.transactions.map((t: any) => ({
                type: 'CashTransaction' as const,
                id: t._id,
              })),
              { type: 'CashTransaction' as const, id: 'LIST' },
            ]
          : [{ type: 'CashTransaction' as const, id: 'LIST' }],
    }),

    searchCashTransactions: build.query({
      query: (q) => ({ url: '/search-transactions', method: 'GET', params: { q } }),
      providesTags: [{ type: 'CashTransaction' as const, id: 'SEARCH' }],
    }),

    getCashSummary: build.query({
      query: (params) => ({ url: '/summary-transactions', method: 'GET', params }),
      providesTags: [{ type: 'CashTransaction' as const, id: 'SUMMARY' }],
    }),

    getCashBalance: build.query({
      query: () => ({ url: '/balance-transactions', method: 'GET' }),
      providesTags: [{ type: 'CashBalance' as const }],
    }),

    getTransactionsBySession: build.query({
      query: (sessionId) => ({
        url: `/session-transactions/${sessionId}`,
        method: 'GET',
      }),
      providesTags: (result, error, sessionId) => [
        { type: 'CashTransaction' as const, id: `SESSION-${sessionId}` },
      ],
    }),

    getCashTransaction: build.query({
      query: (id) => ({ url: `/get-transaction/${id}`, method: 'GET' }),
      providesTags: (result, error, id) => [{ type: 'CashTransaction' as const, id }],
    }),

    createCashAdjustment: build.mutation({
      query: (data) => ({
        url: '/adjustment-transaction',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: [
        { type: 'CashTransaction' as const, id: 'LIST' },
        { type: 'CashTransaction' as const, id: 'SUMMARY' },
        { type: 'CashBalance' as const },
        { type: 'CashSession' as const, id: 'LIST' },
        { type: 'CashSession' as const, id: 'CURRENT' },
      ],
    }),
    forceDeleteCashSession: build.mutation({
      query: (id) => ({ url: `/force-delete-session/${id}`, method: 'DELETE' }),
      invalidatesTags: [
        { type: 'CashSession' as const, id: 'LIST' },
        { type: 'CashSession' as const, id: 'CURRENT' },
        { type: 'CashTransaction' as const, id: 'LIST' },
        { type: 'CashTransaction' as const, id: 'SUMMARY' },
        { type: 'CashBalance' as const },
      ],
    }),
  }),
})

export const {
  useGetCashSessionsQuery,
  useGetCurrentCashSessionQuery,
  useGetDailyCashReportQuery,
  useGetCashSessionQuery,
  useOpenCashSessionMutation,
  useCloseCashSessionMutation,
  useReconcileCashSessionMutation,
  useDeleteCashSessionMutation,
  useGetCashTransactionsQuery,
  useSearchCashTransactionsQuery,
  useGetCashSummaryQuery,
  useGetCashBalanceQuery,
  useGetTransactionsBySessionQuery,
  useGetCashTransactionQuery,
  useCreateCashAdjustmentMutation,
  useForceDeleteCashSessionMutation,
} = CashApi
