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
    }),

    // GET /search?q=...
    searchCustomers: build.query({
      query: (q) => ({
        url: '/search-customers',
        method: 'GET',
        params: { q },
      }),
    }),

    // GET /get-customer/:id
    getCustomer: build.query({
      query: (id) => ({
        url: `/get-customer/${id}`,
        method: 'GET',
      }),
    }),

    // POST /create-customer
    createCustomer: build.mutation({
      query: (data) => ({
        url: '/create-customer',
        method: 'POST',
        body: data,
      }),
    }),

    // PUT /update-customer/:id
    updateCustomer: build.mutation({
      query: ({ id, ...data }) => ({
        url: `/update-customer/${id}`,
        method: 'PUT',
        body: data,
      }),
    }),

    // PATCH /deactivate-customer/:id/deactivate
    deactivateCustomer: build.mutation({
      query: (id) => ({
        url: `/deactivate-customer/${id}/deactivate`,
        method: 'PATCH',
      }),
    }),

    // PATCH /activate-customer/:id/activate
    activateCustomer: build.mutation({
      query: (id) => ({
        url: `/activate-customer/${id}/activate`,
        method: 'PATCH',
      }),
    }),

    // DELETE /delete-customer/:id
    deleteCustomer: build.mutation({
      query: (id) => ({
        url: `/delete-customer/${id}`,
        method: 'DELETE',
      }),
    }),

    // POST /customer-payment/payment
    customerPayments: build.mutation({
      query: (data) => ({
        url: '/customer-payment/payment',
        method: 'POST',
        body: data,
      }),
    }),

    // POST /customer-undo-payment/:paymentId
    undoCustomerPayment: build.mutation({
      query: (paymentId) => ({
        url: `/customer-undo-payment/${paymentId}`,
        method: 'POST',
      }),
    }),

    // GET /payments-history/:customerId
    getCustomerPaymentHistory: build.query({
      query: (customerId) => ({
        url: `/payments-history/${customerId}`,
        method: 'GET',
      }),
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
