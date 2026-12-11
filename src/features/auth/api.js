import { apiClient } from '../../lib/apiClient.js';

export const authApi = apiClient.injectEndpoints({
  endpoints: (b) => ({
    login: b.mutation({
      query: (body) => ({
        url: '/auth/login',
        method: 'POST',
        body: {
          email: body.email,
          password: body.password,
          role: body.role,
        },
      }),
    }),

    register: b.mutation({
      query: (body) => ({
        url: '/auth/register',
        method: 'POST',
        body: {
          email: body.email,
          password: body.password,
          role: body.role || 'superadmin',
          timezone: body.timezone || 'UTC',
          invite_code: body.inviteCode || undefined,
          admin_email: body.adminEmail || undefined,
        },
      }),
    }),

    forgotPassword: b.mutation({
      query: (body) => ({
        url: '/auth/forgot-password',
        method: 'POST',
        body: { email: body.email },
      }),
    }),

    resetPassword: b.mutation({
      query: (body) => ({
        url: '/auth/reset-password',
        method: 'POST',
        body: {
          token: body.token,
          new_password: body.newPassword,
        },
      }),
    }),

    getMe: b.query({
      query: () => '/auth/me',
      providesTags: ['Auth'],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
} = authApi;
