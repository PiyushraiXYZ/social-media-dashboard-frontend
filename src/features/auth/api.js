import { apiClient } from '../../lib/apiClient.js';

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api';
const configuredApiBasePath = new URL(configuredApiBaseUrl, 'http://localhost').pathname.replace(/\/+$/, '');
const profilePictureUploadUrl = `${configuredApiBasePath.endsWith('/api') ? '' : '/api'}/profile/upload-picture`;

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

    verifyOnboardingOtp: b.mutation({
      query: (body) => ({ url: '/auth/onboarding/verify-otp', method: 'POST', body }),
    }),

    resendOnboardingOtp: b.mutation({
      query: (body) => ({ url: '/auth/onboarding/resend-otp', method: 'POST', body }),
    }),

    createOnboardingPassword: b.mutation({
      query: (body) => ({ url: '/auth/onboarding/create-password', method: 'POST', body }),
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

    uploadProfilePicture: b.mutation({
      query: (formData) => ({
        url: profilePictureUploadUrl,
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: ['Auth'],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useForgotPasswordMutation,
  useVerifyOnboardingOtpMutation,
  useResendOnboardingOtpMutation,
  useCreateOnboardingPasswordMutation,
  useResetPasswordMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useUploadProfilePictureMutation,
} = authApi;
