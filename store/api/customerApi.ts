import { apiSlice } from './apiSlice'

export const CustomersApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /get-customers
    getCustomers: build.query({
      query: (params) => ({
        url: '/get-customers',
        method: 'GET',
        params,
      }),
      providesTags: (result: any) =>
        result?.customers
          ? [
              ...result.customers.map((c: any) => ({
                type: 'Customer' as const,
                id: c._id,
              })),
              { type: 'Customer' as const, id: 'LIST' },
            ]
          : [{ type: 'Customer' as const, id: 'LIST' }],
    }),

    // GET /search?q=...
    searchCustomers: build.query({
      query: (q) => ({
        url: '/search-customers',
        method: 'GET',
        params: { q },
      }),
      providesTags: [{ type: 'Customer' as const, id: 'LIST' }],
    }),

    // GET /get-customer/:id
    getCustomer: build.query({
      query: (id) => ({
        url: `/get-customer/${id}`,
        method: 'GET',
      }),
      providesTags: (_res, _err, id) => [{ type: 'Customer' as const, id }],
    }),

    // POST /create-customer
    createCustomer: build.mutation({
      query: (data) => ({
        url: '/create-customer',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: [{ type: 'Customer' as const, id: 'LIST' }],
    }),

    // PUT /update-customer/:id
    updateCustomer: build.mutation({
      query: ({ id, ...data }) => ({
        url: `/update-customer/${id}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (_res, _err, arg: { id: string }) => [
        { type: 'Customer' as const, id: arg.id },
        { type: 'Customer' as const, id: 'LIST' },
      ],
    }),

    // PATCH /deactivate-customer/:id/deactivate
    deactivateCustomer: build.mutation({
      query: (id) => ({
        url: `/deactivate-customer/${id}/deactivate`,
        method: 'PATCH',
      }),
      invalidatesTags: (_res, _err, id: string) => [
        { type: 'Customer' as const, id },
        { type: 'Customer' as const, id: 'LIST' },
      ],
    }),

    // PATCH /activate-customer/:id/activate
    activateCustomer: build.mutation({
      query: (id) => ({
        url: `/activate-customer/${id}/activate`,
        method: 'PATCH',
      }),
      invalidatesTags: (_res, _err, id: string) => [
        { type: 'Customer' as const, id },
        { type: 'Customer' as const, id: 'LIST' },
      ],
    }),

    // DELETE /delete-customer/:id
    deleteCustomer: build.mutation({
      query: (id) => ({
        url: `/delete-customer/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Customer' as const, id: 'LIST' }],
    }),

    // POST /customer-payment/payment
    customerPayments: build.mutation({
      query: (data) => ({
        url: '/customer-payment/payment',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_res, _err, arg: { customerId: string }) => [
        { type: 'Customer' as const, id: arg.customerId },
        { type: 'Customer' as const, id: 'LIST' },
        { type: 'CustomerLedger' as const, id: arg.customerId },
        { type: 'CustomerLedgerSummary' as const, id: arg.customerId },
        { type: 'CustomerOutstanding' as const, id: arg.customerId },
        { type: 'CustomerPayments' as const, id: arg.customerId },
        { type: 'CustomerBalanceHistory' as const, id: arg.customerId },
      ],
    }),

    // POST /customer-undo-payment/:paymentId
    undoCustomerPayment: build.mutation({
      query: ({ paymentId }: { paymentId: string; customerId?: string }) => ({
        url: `/customer-undo-payment/${paymentId}`,
        method: 'POST',
      }),
      invalidatesTags: (_res, _err, arg: { paymentId: string; customerId?: string }) => {
        const tags: any[] = [{ type: 'Customer' as const, id: 'LIST' }]
        if (arg.customerId) {
          tags.push(
            { type: 'Customer' as const, id: arg.customerId },
            { type: 'CustomerLedger' as const, id: arg.customerId },
            { type: 'CustomerLedgerSummary' as const, id: arg.customerId },
            { type: 'CustomerOutstanding' as const, id: arg.customerId },
            { type: 'CustomerPayments' as const, id: arg.customerId },
            { type: 'CustomerBalanceHistory' as const, id: arg.customerId }
          )
        }
        return tags
      },
    }),

    // GET /payments-history/:customerId
    getCustomerPaymentHistory: build.query({
      query: ({
        customerId,
        ...params
      }: {
        customerId: string
        from?: string
        to?: string
        page?: number
        limit?: number
      }) => ({
        url: `/payments-history/${customerId}`,
        method: 'GET',
        params,
      }),
      providesTags: (_res, _err, arg: { customerId: string }) => [
        { type: 'CustomerPayments' as const, id: arg.customerId },
      ],
    }),
  }),
})

export const {
  useGetCustomersQuery,
  useSearchCustomersQuery,
  useGetCustomerQuery,
  useCreateCustomerMutation,
  useUpdateCustomerMutation,
  useDeactivateCustomerMutation,
  useActivateCustomerMutation,
  useDeleteCustomerMutation,
  useCustomerPaymentsMutation,
  useUndoCustomerPaymentMutation,
  useGetCustomerPaymentHistoryQuery,
} = CustomersApi
