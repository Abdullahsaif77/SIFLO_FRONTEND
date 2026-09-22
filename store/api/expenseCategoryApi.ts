import { apiSlice } from './apiSlice'

export const ExpenseCategoryApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /get-expenseCategories
    getExpenseCategories: build.query({
      query: (params) => ({
        url: '/get-expenseCategories',
        method: 'GET',
        params,
      }),
    }),

    // GET /get-expenseCatgorey/:id
    getExpenseCategory: build.query({
      query: (id) => ({
        url: `/get-expenseCatgorey/${id}`,
        method: 'GET',
      }),
    }),

    // POST /create-expenseCategory
    createExpenseCategory: build.mutation({
      query: (data) => ({
        url: '/create-expenseCategory',
        method: 'POST',
        body: data,
      }),
    }),

    // PUT /update-expenseCategory/:id
    updateExpenseCategory: build.mutation({
      query: ({ id, ...data }) => ({
        url: `/update-expenseCategory/${id}`,
        method: 'PUT',
        body: data,
      }),
    }),

    // PATCH /deactivate-expenseCategory/:id
    deactivateExpenseCategory: build.mutation({
      query: (id) => ({
        url: `/deactivate-expenseCategory/${id}`,
        method: 'PATCH',
      }),
    }),

    // PATCH /activate-expenseCategory/:id
    activateExpenseCategory: build.mutation({
      query: (id) => ({
        url: `/activate-expenseCategory/${id}`,
        method: 'PATCH',
      }),
    }),

    // DELETE /delete-expenseCategory/:id
    deleteExpenseCategory: build.mutation({
      query: (id) => ({
        url: `/delete-expenseCategory/${id}`,
        method: 'DELETE',
      }),
    }),
  }),
})

export const {
  useGetExpenseCategoriesQuery,
  useGetExpenseCategoryQuery,
  useCreateExpenseCategoryMutation,
  useUpdateExpenseCategoryMutation,
  useDeactivateExpenseCategoryMutation,
  useActivateExpenseCategoryMutation,
  useDeleteExpenseCategoryMutation,
} = ExpenseCategoryApi
