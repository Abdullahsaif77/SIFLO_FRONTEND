import { apiSlice } from './apiSlice'

export const SuppliersApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /getSuppliers
    getSuppliers: build.query({
      query: (params) => ({
        url: '/suppliers/getSuppliers',
        method: 'GET',
        params,
      }),
    }),

    // GET /supplier/search?q=...
    searchSuppliers: build.query({
      query: (q) => ({
        url: '/suppliers/supplier/search',
        method: 'GET',
        params: { q },
      }),
    }),

    // GET /get-supplier/:id
    getSupplier: build.query({
      query: (id) => ({
        url: `/suppliers/get-supplier/${id}`,
        method: 'GET',
      }),
    }),

    // POST /create-supplier
    createSupplier: build.mutation({
      query: (data) => ({
        url: '/suppliers/create-supplier',
        method: 'POST',
        body: data,
      }),
    }),

    // PUT /update-supplier/:id
    updateSupplier: build.mutation({
      query: ({ id, ...data }) => ({
        url: `/suppliers/update-supplier/${id}`,
        method: 'PUT',
        body: data,
      }),
    }),

    // PATCH /deactivate-supplier/:id/deactivate
    deactivateSupplier: build.mutation({
      query: (id) => ({
        url: `/suppliers/deactivate-supplier/${id}/deactivate`,
        method: 'PATCH',
      }),
    }),

    // PATCH /activate-supplier/:id/activate
    activateSupplier: build.mutation({
      query: (id) => ({
        url: `/suppliers/activate-supplier/${id}/activate`,
        method: 'PATCH',
      }),
    }),

    // DELETE /delete-supplier/:id
    deleteSupplier: build.mutation({
      query: (id) => ({
        url: `/suppliers/delete-supplier/${id}`,
        method: 'DELETE',
      }),
    }),

    // POST /supplier/payment
    supplierPayments: build.mutation({
      query: (data) => ({
        url: '/suppliers/supplier/payment',
        method: 'POST',
        body: data,
      }),
    }),

    // POST /payment/:paymentId/undo
    undoSupplierPayment: build.mutation({
      query: (paymentId) => ({
        url: `/suppliers/payment/${paymentId}/undo`,
        method: 'POST',
      }),
    }),

    // GET /:supplierId/payments
    getSupplierPaymentHistory: build.query({
      query: (supplierId) => ({
        url: `/suppliers/${supplierId}/payments`,
        method: 'GET',
      }),
    }),

    // GET /:supplierId/purchases
    getPurchaseHistory: build.query({
      query: (supplierId) => ({
        url: `/suppliers/${supplierId}/purchases`,
        method: 'GET',
      }),
    }),

    // GET /:supplierId/returns
    getReturns: build.query({
      query: (supplierId) => ({
        url: `/suppliers/${supplierId}/returns`,
        method: 'GET',
      }),
    }),

    // GET /:supplierId/balance
    getOutstandingBalance: build.query({
      query: (supplierId) => ({
        url: `/suppliers/${supplierId}/balance`,
        method: 'GET',
      }),
    }),
  }),
})

export const {
  useGetSuppliersQuery,
  useSearchSuppliersQuery,
  useGetSupplierQuery,
  useCreateSupplierMutation,
  useUpdateSupplierMutation,
  useDeactivateSupplierMutation,
  useActivateSupplierMutation,
  useDeleteSupplierMutation,
  useSupplierPaymentsMutation,
  useUndoSupplierPaymentMutation,
  useGetSupplierPaymentHistoryQuery,
  useGetPurchaseHistoryQuery,
  useGetReturnsQuery,
  useGetOutstandingBalanceQuery,
} = SuppliersApi
