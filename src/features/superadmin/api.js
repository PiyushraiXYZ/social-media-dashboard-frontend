import { apiClient } from '../../lib/apiClient.js';

export const superadminApi = apiClient.injectEndpoints({
  endpoints: (b) => ({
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
          password: body.password,
          personal_name: body.personal_name,
          org_name: body.org_name,
          address: body.address || null,
          invite_code: body.invite_code || null,
        },
      }),
      invalidatesTags: ['Organization', 'AdminUser'],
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

    getManagedUser: b.query({
      query: (id) => `/superadmin/users/${id}`,
      providesTags: (result, error, id) => [{ type: 'AdminUser', id }],
    }),

    updateManagedUserStatus: b.mutation({
      query: ({ id, isActive }) => ({
        url: `/superadmin/users/${id}/status`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: (result, error, { id }) => ['AdminUser', { type: 'AdminUser', id }],
    }),

    updateManagedUserRole: b.mutation({
      query: ({ id, role }) => ({
        url: `/superadmin/users/${id}/role`,
        method: 'PATCH',
        body: { role },
      }),
      invalidatesTags: (result, error, { id }) => ['AdminUser', { type: 'AdminUser', id }],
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
  useListAllUsersQuery,
  useGetManagedUserQuery,
  useUpdateManagedUserStatusMutation,
  useUpdateManagedUserRoleMutation,
  useDeleteManagedUserMutation,
  useListAllPostsQuery,
} = superadminApi;
