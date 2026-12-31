import { apiClient } from '../../lib/apiClient.js';

/** Backend pending-approval record returned by /superadmin/posts/pending-approval. */
/** @typedef {{id: number, user_id: number, user_email?: string|null, title?: string|null, content_text?: string|null, platforms?: Array<string|{platform?: string}>, scheduled_at?: string|null, media_url?: string|null, status?: string, can_admin_decide?: boolean}} AdminPendingPost */
/** Activity record returned in the activity array from /superadmin/activity. */
/** @typedef {{id: number, ip_address?: (string|null), [key: string]: *}} SuperadminActivityRecord */
/** @typedef {{activity?: SuperadminActivityRecord[], total?: number, page?: number, limit?: number}} SuperadminActivityResponse */

export const superadminApi = apiClient.injectEndpoints({
  endpoints: (b) => ({
    listActivity: b.query({
      query: (params = {}) => ({ url: '/superadmin/activity', params }),
    }),
    // ─── ORGANIZATIONS ───
    listOrganizations: b.query({
      query: () => '/superadmin/organizations',
      providesTags: ['Organization'],
    }),

    getOrganizationDetail: b.query({
      query: (adminId) => `/superadmin/organizations/${adminId}`,
      providesTags: (r, e, id) => [{ type: 'Organization', id }],
    }),

    // ─── CREATE ADMIN ───
    createAdminAccount: b.mutation({
      query: (body) => ({
        url: '/superadmin/admins',
        method: 'POST',
        body: {
          email: body.email,
          personal_name: body.personal_name,
          org_name: body.org_name,
          address: body.address || null,
          invite_code: body.invite_code || null,
          can_self_approve_posts: Boolean(body.can_self_approve_posts),
        },
      }),
      invalidatesTags: ['Organization', 'AdminUser'],
    }),

    updateAdminSelfApproval: b.mutation({
      query: ({ adminId, can_self_approve_posts }) => ({
        url: `/superadmin/admins/${adminId}/self-approval`,
        method: 'PATCH',
        body: { can_self_approve_posts: Boolean(can_self_approve_posts) },
      }),
      invalidatesTags: ['Organization'],
    }),

    getAdminDowngradeRecommendation: b.query({
      query: (adminId) => `/superadmin/admins/${adminId}/downgrade-recommendation`,
      providesTags: (result, error, id) => [{ type: 'AdminUser', id: `recommendation-${id}` }],
    }),
    downgradeAdmin: b.mutation({
      query: ({ adminId, ...body }) => ({ url: `/superadmin/admins/${adminId}/downgrade`, method: 'POST', body }),
      invalidatesTags: ['AdminUser', 'Organization'],
    }),
    listTemporaryAssignments: b.query({
      query: () => '/superadmin/temporary-assignments',
      providesTags: ['AdminUser'],
    }),
    getUserAssignmentHistory: b.query({
      query: (userId) => `/superadmin/users/${userId}/assignment-history`,
      providesTags: (result, error, id) => [{ type: 'AdminUser', id: `history-${id}` }],
    }),

    /** @returns {Promise<{pending: AdminPendingPost[], count: number}>} */
    listPendingAdminPosts: b.query({
      query: () => '/superadmin/posts/pending-approval',
      providesTags: ['AdminApproval'],
    }),

    approveAdminPost: b.mutation({
      query: (postId) => ({ url: `/superadmin/posts/${postId}/approve`, method: 'POST' }),
      invalidatesTags: ['AdminApproval', 'Post'],
    }),

    rejectAdminPost: b.mutation({
      query: ({ postId, reason }) => ({
        url: `/superadmin/posts/${postId}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['AdminApproval', 'Post'],
    }),

    // ─── USERS / POSTS ───
    listAllUsers: b.query({
      query: ({ page = 1, limit = 10, role, status, search, adminId } = {}) => ({
        url: '/superadmin/users',
        params: {
          page,
          limit,
          ...(role && role !== 'ALL' ? { role } : {}),
          ...(status && status !== 'ALL' ? { status } : {}),
          ...(search?.trim() ? { search: search.trim() } : {}),
          ...(adminId != null ? { admin_id: adminId } : {}),
        },
      }),
      providesTags: (result) => [
        'AdminUser',
        ...(result?.users || result?.data?.users || []).map(({ id }) => ({ type: 'AdminUser', id })),
      ],
    }),

    listSocialAccounts: b.query({
      query: ({ page = 1, limit = 10, search, platform, organization_id, user_id, brand_id, status = 'connected' } = {}) => ({
        url: '/superadmin/social-accounts',
        params: {
          page,
          limit: Math.min(100, Math.max(1, Number(limit) || 10)),
          ...(search?.trim() ? { search: search.trim() } : {}),
          ...(platform ? { platform } : {}),
          ...(organization_id ? { organization_id } : {}),
          ...(user_id ? { user_id } : {}),
          ...(brand_id ? { brand_id } : {}),
          ...(status ? { status } : {}),
        },
      }),
      providesTags: ['SocialAccount'],
    }),

    getManagedUser: b.query({
      query: (id) => `/superadmin/users/${id}`,
      providesTags: (result, error, id) => [{ type: 'AdminUser', id }],
    }),

    getUserReassignmentOptions: b.query({
      query: (userId) => `/superadmin/users/${userId}/reassignment-options`,
      providesTags: (result, error, userId) => [{ type: 'AdminUser', id: userId }],
    }),

    reassignManagedUser: b.mutation({
      query: ({ userId, newAdminId }) => ({
        url: `/superadmin/users/${userId}/reassign`,
        method: 'PUT',
        body: { new_admin_id: newAdminId },
      }),
      invalidatesTags: (result, error, { userId }) => ['AdminUser', 'Organization', { type: 'AdminUser', id: userId }],
    }),

    updateManagedUserStatus: b.mutation({
      query: ({ id, isActive }) => ({
        url: `/superadmin/users/${id}/status`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: (result, error, { id }) => ['AdminUser', 'Organization', { type: 'AdminUser', id }],
    }),

    updateManagedUserRole: b.mutation({
      query: ({ id, role }) => ({
        url: `/superadmin/users/${id}/role`,
        method: 'PATCH',
        body: { role },
      }),
      invalidatesTags: (result, error, { id }) => ['AdminUser', 'Organization', { type: 'AdminUser', id }],
    }),

    deleteManagedUser: b.mutation({
      query: (id) => ({
        url: `/superadmin/users/${id}`,
        method: 'DELETE',
      }),
      // Deleting an organization admin can also change organization summaries.
      invalidatesTags: ['AdminUser', 'Organization'],
    }),

    listAllPosts: b.query({
      query: (arg) => {
        // Keep supporting the existing status string while allowing scoped requests.
        const params = typeof arg === 'string' ? { status: arg } : (arg || {});
        const search = new URLSearchParams();
        if (params.status) search.set('status', params.status);
        if (params.adminId != null) search.set('admin_id', params.adminId);
        const query = search.toString();
        return query ? `/superadmin/posts?${query}` : '/superadmin/posts';
      },
      providesTags: ['Post'],
    }),
  }),
});

export const {
  useListOrganizationsQuery,
  useGetOrganizationDetailQuery,
  useCreateAdminAccountMutation,
  useUpdateAdminSelfApprovalMutation,
  useGetAdminDowngradeRecommendationQuery,
  useDowngradeAdminMutation,
  useListTemporaryAssignmentsQuery,
  useGetUserAssignmentHistoryQuery,
  useListPendingAdminPostsQuery,
  useApproveAdminPostMutation,
  useRejectAdminPostMutation,
  useListAllUsersQuery,
  useListSocialAccountsQuery,
  useGetManagedUserQuery,
  useLazyGetUserReassignmentOptionsQuery,
  useReassignManagedUserMutation,
  useUpdateManagedUserStatusMutation,
  useUpdateManagedUserRoleMutation,
  useDeleteManagedUserMutation,
  useListAllPostsQuery,
  useListActivityQuery,
} = superadminApi;
