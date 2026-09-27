import { apiSlice } from './apiSlice'

export const SuppliersApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /getSuppliers
    getSuppliers: build.query({
      query: (params) => ({
        url: '/getSuppliers',
        method: 'GET',
        params,
      }),
      providesTags: (result: any) =>
        result?.suppliers
          ? [
              ...result.suppliers.map((s: any) => ({
                type: 'Supplier' as const,
                id: String(s._id),
              })),
              { type: 'Supplier' as const, id: 'LIST' },
            ]
          : [{ type: 'Supplier' as const, id: 'LIST' }],
    }),

    // GET /supplier/search?q=...
    searchSuppliers: build.query({
      query: (q) => ({
        url: '/supplier/search',
        method: 'GET',
        params: { q },
      }),
      providesTags: [{ type: 'Supplier' as const, id: 'LIST' }],
    }),

    // GET /get-supplier/:id
    getSupplier: build.query({
      query: (id) => ({
        url: `/get-supplier/${id}`,
        method: 'GET',
      }),
      providesTags: (_res, _err, id) => [{ type: 'Supplier' as const, id: String(id) }],
    }),

    // POST /create-supplier
    createSupplier: build.mutation({
      query: (data) => ({
        url: '/create-supplier',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: [{ type: 'Supplier' as const, id: 'LIST' }],
    }),

    // PUT /update-supplier/:id
    updateSupplier: build.mutation({
      query: ({ id, ...data }) => ({
        url: `/update-supplier/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_res, _err, arg: { id: string }) => [
        { type: 'Supplier' as const, id: String(arg.id) },
        { type: 'Supplier' as const, id: 'LIST' },
      ],
    }),

    // PATCH /deactivate-supplier/:id/deactivate
    deactivateSupplier: build.mutation({
      query: (id) => ({
        url: `/deactivate-supplier/${id}/deactivate`,
        method: 'PATCH',
      }),
      invalidatesTags: (_res, _err, id: string) => [
        { type: 'Supplier' as const, id: String(id) },
        { type: 'Supplier' as const, id: 'LIST' },
      ],
    }),

    // PATCH /activate-supplier/:id/activate
    activateSupplier: build.mutation({
      query: (id) => ({
        url: `/activate-supplier/${id}/activate`,
        method: 'PATCH',
      }),
      invalidatesTags: (_res, _err, id: string) => [
        { type: 'Supplier' as const, id: String(id) },
        { type: 'Supplier' as const, id: 'LIST' },
      ],
    }),

    // DELETE /delete-supplier/:id
    deleteSupplier: build.mutation({
      query: (id) => ({
        url: `/delete-supplier/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Supplier' as const, id: 'LIST' }],
    }),

    // POST /supplier/payment
    supplierPayments: build.mutation({
      query: (data) => ({
        url: '/supplier/payment',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_res, _err, arg: { supplierId: string }) => [
        { type: 'Supplier' as const, id: String(arg.supplierId) },
        { type: 'Supplier' as const, id: 'LIST' },
        { type: 'SupplierLedger' as const, id: String(arg.supplierId) },
        { type: 'SupplierLedgerSummary' as const, id: String(arg.supplierId) },
        { type: 'SupplierOutstanding' as const, id: String(arg.supplierId) },
        { type: 'SupplierPayments' as const, id: String(arg.supplierId) },
        { type: 'SupplierBalanceHistory' as const, id: String(arg.supplierId) },
      ],
    }),

    // POST /payment/:paymentId/undo
    undoSupplierPayment: build.mutation({
      query: ({ paymentId }: { paymentId: string; supplierId?: string }) => ({
        url: `/payment/${paymentId}/undo`,
        method: 'POST',
      }),
      invalidatesTags: (_res, _err, arg: { paymentId: string; supplierId?: string }) => {
        const tags: any[] = [{ type: 'Supplier' as const, id: 'LIST' }]
        if (arg.supplierId) {
          tags.push(
            { type: 'Supplier' as const, id: String(arg.supplierId) },
            { type: 'SupplierLedger' as const, id: String(arg.supplierId) },
            { type: 'SupplierLedgerSummary' as const, id: String(arg.supplierId) },
            { type: 'SupplierOutstanding' as const, id: String(arg.supplierId) },
            { type: 'SupplierPayments' as const, id: String(arg.supplierId) },
            { type: 'SupplierBalanceHistory' as const, id: String(arg.supplierId) }
          )
        }
        return tags
      },
    }),

    // GET /:supplierId/payments
    getSupplierPaymentHistory: build.query({
      query: ({
        supplierId,
        ...params
      }: {
        supplierId: string
        from?: string
        to?: string
        page?: number
        limit?: number
      }) => ({
        url: `/${supplierId}/payments`,
        method: 'GET',
        params,
      }),
      providesTags: (_res, _err, arg: { supplierId: string }) => [
        { type: 'SupplierPayments' as const, id: String(arg.supplierId) },
      ],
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
} = SuppliersApi
