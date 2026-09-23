import { apiSlice } from './apiSlice'

export const SaleApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /get-sales
    getSales: build.query({
      query: (params) => ({
        url: '/get-sales',
        method: 'GET',
        params,
      }),
    }),

    // GET /search-sales?q=...
    searchSales: build.query({
      query: (q) => ({
        url: '/search-sales',
        method: 'GET',
        params: { q },
      }),
    }),

    // GET /filter-sales
    filterSales: build.query({
      query: (params) => ({
        url: '/filter-sales',
        method: 'GET',
        params,
      }),
    }),

    // GET /daily-sales
    getDailySales: build.query({
      query: (params) => ({
        url: '/daily-sales',
        method: 'GET',
        params,
      }),
    }),

    // GET /daily-breakdown-sales
    getDailyBreakdown: build.query({
      query: (params) => ({
        url: '/daily-breakdown-sales',
        method: 'GET',
        params,
      }),
    }),

    // GET /get-sale/:id
    getSale: build.query({
      query: (id) => ({
        url: `/get-sale/${id}`,
        method: 'GET',
      }),
    }),

    // POST /create-sale
    createSale: build.mutation({
      query: (data) => ({
        url: '/create-sale',
        method: 'POST',
        body: data,
      }),
    }),

    // POST /cancel-sale/:id
    cancelSale: build.mutation({
      query: ({ id, reason }) => ({
        url: `/cancel-sale/${id}`,
        method: 'POST',
        body: { reason },
      }),
    }),

    // PATCH /status-sale/:id
    updateSaleStatus: build.mutation({
      query: ({ id, status }) => ({
        url: `/status-sale/${id}`,
        method: 'PATCH',
        body: { status },
      }),
    }),
  }),
})

export const {
  useGetSalesQuery,
  useSearchSalesQuery,
  useFilterSalesQuery,
  useGetDailySalesQuery,
  useGetDailyBreakdownQuery,
  useGetSaleQuery,
  useCreateSaleMutation,
  useCancelSaleMutation,
  useUpdateSaleStatusMutation,
} = SaleApi
