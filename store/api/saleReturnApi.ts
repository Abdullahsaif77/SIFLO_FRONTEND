import { apiSlice } from './apiSlice'

export const SaleReturnApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /get-salesReturns
    getSaleReturns: build.query({
      query: (params) => ({
        url: '/get-salesReturns',
        method: 'GET',
        params,
      }),
    }),

    // GET /search-salesReturns?q=...
    searchSaleReturns: build.query({
      query: (q) => ({
        url: '/search-salesReturns',
        method: 'GET',
        params: { q },
      }),
    }),

    // GET /sale/:saleId  — returnable items for a sale
    getReturnsBySale: build.query({
      query: (saleId) => ({
        url: `/sale-returns/by-sale/${saleId}`,
        method: 'GET',
      }),
    }),

    // GET /get-salesReturns/:id
    getSaleReturn: build.query({
      query: (id) => ({
        url: `/get-salesReturns/${id}`,
        method: 'GET',
      }),
    }),

    // POST /create-salesReturns
    createSaleReturn: build.mutation({
      query: (data) => ({
        url: '/create-salesReturns',
        method: 'POST',
        body: data,
      }),
    }),

    // POST /cancel-salesReturns/:id
    cancelSaleReturn: build.mutation({
      query: ({ id, reason }) => ({
        url: `/cancel-salesReturns/${id}`,
        method: 'POST',
        body: { reason },
      }),
    }),
  }),
})

export const {
  useGetSaleReturnsQuery,
  useSearchSaleReturnsQuery,
  useGetReturnsBySaleQuery,
  useGetSaleReturnQuery,
  useCreateSaleReturnMutation,
  useCancelSaleReturnMutation,
} = SaleReturnApi
