import { apiSlice } from './apiSlice'

export const CategoriesApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /getCategories
    getCategories: build.query({
      query: (params) => ({
        url: '/getCategories',
        method: 'GET',
        params,
      }),
    }),

    // GET /search?q=...
    searchCategories: build.query({
      query: (q) => ({
        url: '/categories/search',
        method: 'GET',
        params: { q },
      }),
    }),

    // GET /getCategory/:id
    getCategory: build.query({
      query: (id) => ({
        url: `/getCategory/${id}`,
        method: 'GET',
      }),
    }),

    // POST /create-category (protected)
    createCategory: build.mutation({
      query: (data) => ({
        url: '/create-category',
        method: 'POST',
        body: data,
      }),
    }),

    // PUT /update-category/:id (protected)
    updateCategory: build.mutation({
      query: ({ id, ...data }) => ({
        url: `/update-category/${id}`,
        method: 'PUT',
        body: data,
      }),
    }),

    // DELETE /delete-category/:id (protected)
    deleteCategory: build.mutation({
      query: (id) => ({
        url: `/delete-category/${id}`,
        method: 'DELETE',
      }),
    }),
  }),
})

export const {
  useGetCategoriesQuery,
  useSearchCategoriesQuery,
  useGetCategoryQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
} = CategoriesApi
