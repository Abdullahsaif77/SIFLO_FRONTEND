import { apiSlice } from './apiSlice'

export const ExpenseApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /get-expenses
    getExpenses: build.query({
      query: (params) => ({
        url: '/get-expenses',
        method: 'GET',
        params,
      }),
    }),

    // GET /search-expenses?q=...
    searchExpenses: build.query({
      query: (q) => ({
        url: '/search-expenses',
        method: 'GET',
        params: { q },
      }),
    }),

    // GET /stats-expenses
    getExpenseStats: build.query({
      query: (params) => ({
        url: '/stats-expenses',
        method: 'GET',
        params,
      }),
    }),

    // GET /getexpense/:id
    getExpense: build.query({
      query: (id) => ({
        url: `/getexpense/${id}`,
        method: 'GET',
      }),
    }),

    // POST /create-expenses
    createExpense: build.mutation({
      query: (data) => ({
        url: '/create-expenses',
        method: 'POST',
        body: data,
      }),
    }),

    // PUT /update-expenses/:id
    updateExpense: build.mutation({
      query: ({ id, ...data }) => ({
        url: `/update-expenses/${id}`,
        method: 'PUT',
        body: data,
      }),
    }),

    // PATCH /cancel-expenses/:id
    cancelExpense: build.mutation({
      query: ({ id, reason }) => ({
        url: `/cancel-expenses/${id}`,
        method: 'PATCH',
        body: { reason },
      }),
    }),

    // DELETE /delete-expenses/:id
    deleteExpense: build.mutation({
      query: (id) => ({
        url: `/delete-expenses/${id}`,
        method: 'DELETE',
      }),
    }),
  }),
})

export const {
  useGetExpensesQuery,
  useSearchExpensesQuery,
  useGetExpenseStatsQuery,
  useGetExpenseQuery,
  useCreateExpenseMutation,
  useUpdateExpenseMutation,
  useCancelExpenseMutation,
  useDeleteExpenseMutation,
} = ExpenseApi
