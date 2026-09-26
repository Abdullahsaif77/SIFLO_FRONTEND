// store/api/profitApi.ts
import { apiSlice } from './apiSlice'

export const ProfitApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /profit-summary
    getProfitSummary: build.query({
      query: (params) => ({
        url: '/profit-summary',
        method: 'GET',
        params,
      }),
    }),

    // GET /profit-daily
    getDailyProfit: build.query({
      query: (params) => ({
        url: '/profit-daily',
        method: 'GET',
        params,
      }),
    }),

    // GET /profit-monthly
    getMonthlyProfit: build.query({
      query: (params) => ({
        url: '/profit-monthly',
        method: 'GET',
        params,
      }),
    }),

    // GET /profit-yearly
    getYearlyProfit: build.query({
      query: (params) => ({
        url: '/profit-yearly',
        method: 'GET',
        params,
      }),
    }),

    // GET /profit-product-wise
    getProductWiseProfit: build.query({
      query: (params) => ({
        url: '/profit-product-wise',
        method: 'GET',
        params,
      }),
    }),

    // GET /profit-sales-vs-profit
    getSalesVsProfit: build.query({
      query: (params) => ({
        url: '/profit-sales-vs-profit',
        method: 'GET',
        params,
      }),
    }),

    // GET /profit-expenses-vs-profit
    getExpensesVsProfit: build.query({
      query: (params) => ({
        url: '/profit-expenses-vs-profit',
        method: 'GET',
        params,
      }),
    }),
  }),
})

export const {
  useGetProfitSummaryQuery,
  useGetDailyProfitQuery,
  useGetMonthlyProfitQuery,
  useGetYearlyProfitQuery,
  useGetProductWiseProfitQuery,
  useGetSalesVsProfitQuery,
  useGetExpensesVsProfitQuery,
} = ProfitApi
