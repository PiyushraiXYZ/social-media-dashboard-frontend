import { apiClient } from '../../lib/apiClient.js';

export const approvalApi = apiClient.injectEndpoints({
  endpoints: (b) => ({
    listApprovals: b.query({ query: () => '/approvals', providesTags: ['Approval'] }),
    listHrPendingApprovals: b.query({
      query: () => '/approvals/hr/pending',
      providesTags: ['HRApproval'],
    }),
    hrApprovePost: b.mutation({
      query: (postId) => ({ url: `/approvals/hr/${postId}/approve`, method: 'POST' }),
      invalidatesTags: ['HRApproval', 'AdminPost', 'Post', 'Analytics', 'Schedule'],
    }),
    hrRejectPost: b.mutation({
      query: ({ postId, reason }) => ({
        url: `/approvals/hr/${postId}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['HRApproval', 'AdminPost', 'Post', 'Analytics', 'Schedule'],
    }),
    requestApproval: b.mutation({ query: (body) => ({ url: '/approvals/request', method: 'POST', body }), invalidatesTags: ['Approval', 'AdminPost', 'Post', 'Analytics', 'Schedule'] }),
    approvePost: b.mutation({ query: (id) => ({ url: `/approvals/${id}/approve`, method: 'POST' }), invalidatesTags: ['Approval', 'Post', 'AdminPost', 'Analytics', 'Schedule'] }),
    resendConfirmation: b.mutation({ query: (id) => ({ url: `/approvals/${id}/resend`, method: 'POST' }) }),
  }),
});

export const {
  useListApprovalsQuery, useRequestApprovalMutation,
  useListHrPendingApprovalsQuery, useHrApprovePostMutation, useHrRejectPostMutation,
  useApprovePostMutation, useResendConfirmationMutation,
} = approvalApi;
