// src/store/api/authApi.ts
import { apiSlice } from './apiSlice'

export type User = {
  id: string
  username: string
  email: string
  avatarUrl?: string
}

export type AuthResponse = {
  token: string
  refreshToken?: string
  user: User
}

export type RegisterArgs = { username: string; email: string; password: string }
export type LoginArgs = { email: string; password: string }
export type ForgotPasswordArgs = { email: string }
export type ResetPasswordArgs = { resetToken: string; password: string }
export type VerifyOtpArgs = { email: string; otp: string }
export type MessageResponse = { success: boolean; message: string }

export const authApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    register: builder.mutation<AuthResponse, RegisterArgs>({
      query: (data) => ({ url: '/register', method: 'POST', body: data }),
    }),

    login: builder.mutation<AuthResponse, LoginArgs>({
      query: (data) => ({ url: '/login', method: 'POST', body: data }),
    }),

    forgotPassword: builder.mutation<MessageResponse, ForgotPasswordArgs>({
      query: (data) => ({ url: '/forgot-password', method: 'POST', body: data }),
    }),

    resetPassword: builder.mutation<MessageResponse, ResetPasswordArgs>({
      query: (data) => ({ url: '/reset-password', method: 'PUT', body: data }),
    }),

    verifyOtp: builder.mutation<AuthResponse, VerifyOtpArgs>({
      query: (data) => ({ url: '/verify-otp', method: 'POST', body: data }),
    }),
  }),
})

export const {
  useRegisterMutation,
  useLoginMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useVerifyOtpMutation,
} = authApi
