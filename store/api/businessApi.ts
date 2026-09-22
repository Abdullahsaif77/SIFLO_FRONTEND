import { apiSlice } from './apiSlice'

export const BusinessApi = apiSlice.injectEndpoints({
  endpoints: (build) => ({
    getBusinessInfo: build.query({
      query: () => ({
        url: '/get-businessInfo',
        method: 'GET',
      }),
    }),

    // POST /create-businessInfo
    createBusinessInfo: build.mutation({
      query: (data) => ({
        url: '/create-businessInfo',
        method: 'POST',
        body: data,
      }),
    }),

    // PUT /update-businessInfo
    updateBusinessInfo: build.mutation({
      query: (data) => ({
        url: '/update-businessInfo',
        method: 'PUT',
        body: data,
      }),
    }),
  }),
})

export const {
  useGetBusinessInfoQuery,
  useCreateBusinessInfoMutation,
  useUpdateBusinessInfoMutation,
} = BusinessApi
