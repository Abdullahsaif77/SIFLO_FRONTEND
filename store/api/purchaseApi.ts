import { apiSlice } from './apiSlice'

export const PurchaseApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /get-purchases
    getPurchases: build.query({
      query: (params) => ({
        url: '/get-purchases',
        method: 'GET',
        params,
      }),
    }),

    // GET /search-purhases?q=...
    // ⚠️ Note: typo "purhases" preserved from backend route
    searchPurchases: build.query({
      query: (q) => ({
        url: '/search-purhases',
        method: 'GET',
        params: { q },
      }),
    }),

    // GET /filter-purchases
    filterPurchases: build.query({
      query: (params) => ({
        url: '/filter-purchases',
        method: 'GET',
        params,
      }),
    }),

    // GET /get-purchase/:id
    getPurchase: build.query({
      query: (id) => ({
        url: `/get-purchase/${id}`,
        method: 'GET',
      }),
    }),

    // POST /create-purchase
    createPurchase: build.mutation({
      query: (data) => ({
        url: '/create-purchase',
        method: 'POST',
        body: data,
      }),
    }),

    // POST /:id/cancel-purchase
    cancelPurchase: build.mutation({
      query: ({ id, reason }) => ({
        url: `/cancel-purchase/${id}`,
        method: 'POST',
        body: reason,
      }),
    }),
  }),
})

export const {
  useGetPurchasesQuery,
  useSearchPurchasesQuery,
  useFilterPurchasesQuery,
  useGetPurchaseQuery,
  useCreatePurchaseMutation,
  useCancelPurchaseMutation,
} = PurchaseApi
