// store/api/reportsApi.ts
import { apiSlice } from './apiSlice'

export const ReportsApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // ================================================================
    // DASHBOARD
    // ================================================================
    getDashboard: build.query({
      query: (params) => ({
        url: '/dashboard-reports',
        method: 'GET',
        params,
      }),
    }),

    // ================================================================
    // SALES REPORTS
    // ================================================================
    getSalesByPeriod: build.query({
      query: (params) => ({
        url: '/sales-reports',
        method: 'GET',
        params,
      }),
    }),

    getSalesDailyReport: build.query({
      query: (params) => ({
        url: '/sales/daily-reports',
        method: 'GET',
        params,
      }),
    }),

    getSalesWeeklyReport: build.query({
      query: (params) => ({
        url: '/sales/weekly-reports',
        method: 'GET',
        params,
      }),
    }),

    getSalesMonthlyReport: build.query({
      query: (params) => ({
        url: '/sales/monthly-reports',
        method: 'GET',
        params,
      }),
    }),

    getSalesYearlyReport: build.query({
      query: (params) => ({
        url: '/sales/yearly-reports',
        method: 'GET',
        params,
      }),
    }),

    getProductWiseSales: build.query({
      query: (params) => ({
        url: '/sales/product-wise-reports',
        method: 'GET',
        params,
      }),
    }),

    getCustomerWiseSales: build.query({
      query: (params) => ({
        url: '/sales/customer-wise-reports',
        method: 'GET',
        params,
      }),
    }),

    getCategoryWiseSales: build.query({
      query: (params) => ({
        url: '/sales/category-wise-reports',
        method: 'GET',
        params,
      }),
    }),

    // ================================================================
    // PURCHASE REPORTS
    // ================================================================
    getPurchasesByPeriod: build.query({
      query: (params) => ({
        url: '/purchases-reports',
        method: 'GET',
        params,
      }),
    }),

    getPurchasesDailyReport: build.query({
      query: (params) => ({
        url: '/purchases/daily-reports',
        method: 'GET',
        params,
      }),
    }),

    getPurchasesMonthlyReport: build.query({
      query: (params) => ({
        url: '/purchases/monthly-reports',
        method: 'GET',
        params,
      }),
    }),

    getSupplierWisePurchases: build.query({
      query: (params) => ({
        url: '/purchases/supplier-wise-reports',
        method: 'GET',
        params,
      }),
    }),

    getProductWisePurchases: build.query({
      query: (params) => ({
        url: '/purchases/product-wise-reports',
        method: 'GET',
        params,
      }),
    }),

    // ================================================================
    // INVENTORY REPORTS
    // ================================================================
    getCurrentInventory: build.query({
      query: (params) => ({
        url: '/inventory/current-reports',
        method: 'GET',
        params,
      }),
    }),

    getInventoryValue: build.query({
      query: (params) => ({
        url: '/inventory/value-reports',
        method: 'GET',
        params,
      }),
    }),

    getLowStockProducts: build.query({
      query: (params) => ({
        url: '/inventory/low-stock-reports',
        method: 'GET',
        params,
      }),
    }),

    getOutOfStockProducts: build.query({
      query: (params) => ({
        url: '/inventory/out-of-stock-reports',
        method: 'GET',
        params,
      }),
    }),

    getStockMovements: build.query({
      query: (params) => ({
        url: '/inventory/movements-reports',
        method: 'GET',
        params,
      }),
    }),

    // ================================================================
    // FINANCIAL REPORTS
    // ================================================================
    getFinancialProfitReport: build.query({
      query: (params) => ({
        url: '/financial/profit-reports',
        method: 'GET',
        params,
      }),
    }),

    getFinancialExpenseReport: build.query({
      query: (params) => ({
        url: '/financial/expenses-reports',
        method: 'GET',
        params,
      }),
    }),

    getFinancialReceivables: build.query({
      query: (params) => ({
        url: '/financial/receivables-reports',
        method: 'GET',
        params,
      }),
    }),

    getFinancialPayables: build.query({
      query: (params) => ({
        url: '/financial/payables-reports',
        method: 'GET',
        params,
      }),
    }),

    getFinancialCashFlow: build.query({
      query: (params) => ({
        url: '/financial/cash-flow-reports',
        method: 'GET',
        params,
      }),
    }),
  }),
})

export const {
  // Dashboard
  useGetDashboardQuery,

  // Sales
  useGetSalesByPeriodQuery,
  useGetSalesDailyReportQuery,
  useGetSalesWeeklyReportQuery,
  useGetSalesMonthlyReportQuery,
  useGetSalesYearlyReportQuery,
  useGetProductWiseSalesQuery,
  useGetCustomerWiseSalesQuery,
  useGetCategoryWiseSalesQuery,

  // Purchases
  useGetPurchasesByPeriodQuery,
  useGetPurchasesDailyReportQuery,
  useGetPurchasesMonthlyReportQuery,
  useGetSupplierWisePurchasesQuery,
  useGetProductWisePurchasesQuery,

  // Inventory
  useGetCurrentInventoryQuery,
  useGetInventoryValueQuery,
  useGetLowStockProductsQuery,
  useGetOutOfStockProductsQuery,
  useGetStockMovementsQuery,

  // Financial
  useGetFinancialProfitReportQuery,
  useGetFinancialExpenseReportQuery,
  useGetFinancialReceivablesQuery,
  useGetFinancialPayablesQuery,
  useGetFinancialCashFlowQuery,
} = ReportsApi
