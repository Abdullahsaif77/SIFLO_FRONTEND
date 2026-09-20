import { apiSlice } from './apiSlice'

export const ProductsApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    // GET /getProducts
    getProducts: build.query({
      query: () => ({
        url: '/getProducts',
        method: 'GET',
      }),
    }),

    // GET /search
    searchProducts: build.query({
      query: (searchTerm) => ({
        url: '/search-Products',
        method: 'GET',
        params: { q: searchTerm },
      }),
    }),

    // GET /getProduct/:id
    getProduct: build.query({
      query: (id) => ({
        url: `/getProduct/${id}`,
        method: 'GET',
      }),
    }),

    // POST /create-products (protected)
    createProduct: build.mutation({
      query: (data) => ({
        url: '/create-products',
        method: 'POST',
        body: data,
      }),
    }),

    // PUT /update-product/:id (protected)
    updateProduct: build.mutation({
      query: ({ id, ...data }) => ({
        url: `/update-product/${id}`,
        method: 'PUT',
        body: data,
      }),
    }),

    // PATCH /:id/deactivate (protected)
    deactivateProduct: build.mutation({
      query: (id) => ({
        url: `/deactivate-Products/${id}`,
        method: 'PATCH',
      }),
    }),
    activateProduct: build.mutation({
      query: (id) => ({
        url: `/activate-Products/${id}`,
        method: 'PATCH',
      }),
    }),

    // DELETE /delete-product/:id (protected)
    deleteProduct: build.mutation({
      query: (id) => ({
        url: `/delete-product/${id}`,
        method: 'DELETE',
      }),
    }),
  }),
})

export const {
  useGetProductsQuery,
  useSearchProductsQuery,
  useGetProductQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeactivateProductMutation,
  useActivateProductMutation,
  useDeleteProductMutation,
} = ProductsApi
