const { createApi, fetchBaseQuery } = require('@reduxjs/toolkit/query/react')

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: 'http://localhost:3300/api',
  }),
  tagTypes: [],
  endpoints: () => ({}),
})
