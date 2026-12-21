import { apiClient } from '../../lib/apiClient.js';

export const adminApi = apiClient.injectEndpoints({
  endpoints: (b) => ({
    // ─── USERS ───
    listAdminUsers: b.query({
      query: () => '/admin/users',
      providesTags: ['AdminUser'],
    }),

    createManagedUser: b.mutation({
      query: (body) => ({
        url: '/admin/users',
        method: 'POST',
        body: {
          email: body.email,
        },
      }),
      invalidatesTags: ['AdminUser'],
    }),

    // ─── PENDING POSTS ───
    listAdminPending: b.query({
      query: () => '/admin/pending',
      providesTags: ['AdminPost'],
    }),

    listPendingCategoryRequests: b.query({
      query: () => '/admin/category-requests/pending',
      providesTags: ['AdminCategoryRequest'],
    }),

    createAdminCategory: b.mutation({
      query: (body) => ({
        url: '/admin/categories',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ProfileCategory'],
    }),

    approveCategoryRequest: b.mutation({
      query: (requestId) => ({
        url: `/admin/category-requests/${requestId}/approve`,
        method: 'POST',
      }),
      invalidatesTags: ['AdminCategoryRequest'],
    }),

    rejectCategoryRequest: b.mutation({
      query: ({ requestId, reason }) => ({
        url: `/admin/category-requests/${requestId}/reject`,
        method: 'POST',
        body: { reason: reason?.trim() || null },
      }),
      invalidatesTags: ['AdminCategoryRequest'],
    }),

    adminApprovePost: b.mutation({
      query: (postId) => ({
        url: `/admin/posts/${postId}/approve`,
        method: 'POST',
      }),
      invalidatesTags: ['AdminPost', 'HRApproval', 'Post', 'Analytics', 'Schedule'],
    }),

    adminRejectPost: b.mutation({
      query: ({ postId, reason }) => ({
        url: `/admin/posts/${postId}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['AdminPost', 'HRApproval', 'Post', 'Analytics', 'Schedule'],
    }),
  }),
});

export const {
  useListAdminUsersQuery,
  useCreateManagedUserMutation,
  useListAdminPendingQuery,
  useListPendingCategoryRequestsQuery,
  useCreateAdminCategoryMutation,
  useApproveCategoryRequestMutation,
  useRejectCategoryRequestMutation,
  useAdminApprovePostMutation,
  useAdminRejectPostMutation,
} = adminApi;
