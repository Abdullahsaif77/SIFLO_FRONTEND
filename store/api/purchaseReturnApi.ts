import { apiSlice } from './apiSlice'

export const PurchaseReturnApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /get-returnPurchases
    getPurchaseReturns: build.query({
      query: (params) => ({
        url: '/get-returnPurchases',
        method: 'GET',
        params,
      }),
    }),

    // GET /search-returnPurchases?q=...
    searchPurchaseReturns: build.query({
      query: (q) => ({
        url: '/search-returnPurchases',
        method: 'GET',
        params: { q },
      }),
    }),

    // GET /get-returnPurchase/:purchaseId
    getReturnsByPurchase: build.query({
      query: (purchaseId) => ({
        url: `/get-returnPurchase/${purchaseId}`,
        method: 'GET',
      }),
    }),

    // GET /get-returnPurchases/:id
    getPurchaseReturn: build.query({
      query: (id) => ({
        url: `/get-returnPurchases/${id}`,
        method: 'GET',
      }),
    }),

    // POST /create-returnPurchase
    createPurchaseReturn: build.mutation({
      query: (data) => ({
        url: '/create-returnPurchase',
        method: 'POST',
        body: data,
      }),
    }),

    // POST /cancel-returnPurchases/:id
    cancelPurchaseReturn: build.mutation({
      query: ({ id, reason }) => ({
        url: `/cancel-returnPurchases/${id}`,
        method: 'POST',
        body: { reason: reason || '' },
      }),
    }),
  }),
})

export const {
  useGetPurchaseReturnsQuery,
  useSearchPurchaseReturnsQuery,
  useGetReturnsByPurchaseQuery,
  useGetPurchaseReturnQuery,
  useCreatePurchaseReturnMutation,
  useCancelPurchaseReturnMutation,
} = PurchaseReturnApi
