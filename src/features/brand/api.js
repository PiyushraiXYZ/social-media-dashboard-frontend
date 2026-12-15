import { apiClient } from '../../lib/apiClient.js';

export const brandApi = apiClient.injectEndpoints({
  endpoints: (b) => ({
    // ─── PROFILE ───
    getProfile: b.query({
      query: () => '/user/profile',
      providesTags: ['Brand'],
    }),

    getUserCategories: b.query({
      query: (categoryType) => ({
        url: '/user/categories',
        params: categoryType ? { category_type: categoryType } : undefined,
      }),
      providesTags: ['ProfileCategory'],
    }),

    getUserCategoryRequests: b.query({
      query: () => '/user/category-requests',
      providesTags: ['CategoryRequest'],
    }),

    submitUserCategoryRequest: b.mutation({
      query: (body) => ({
        url: '/user/category-requests',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['CategoryRequest'],
    }),

    saveProfile: b.mutation({
      query: (body) => ({
        url: '/user/profile',
        method: 'POST',
        body,                       // ⭐ poora body pass hota hai — overlay_color bhi included
      }),
      invalidatesTags: ['Brand'],
    }),

    // ─── LOGO / FOOTER UPLOAD ───
    uploadLogo: b.mutation({
      query: (file) => {
        const fd = new FormData();
        fd.append('file', file);
        return {
          url: '/user/profile/logo',
          method: 'PUT',
          body: fd,
        };
      },
      invalidatesTags: ['Brand'],
    }),

    uploadFooter: b.mutation({
      query: (file) => {
        const fd = new FormData();
        fd.append('file', file);
        return {
          url: '/user/profile/footer',
          method: 'PUT',
          body: fd,
        };
      },
      invalidatesTags: ['Brand'],
    }),

    // ⭐ GENERIC MEDIA UPLOAD
    uploadMedia: b.mutation({
      query: (file) => {
        const fd = new FormData();
        fd.append('file', file);
        return {
          url: '/media/upload',
          method: 'POST',
          body: fd,
        };
      },
    }),

    // ─── OVERLAY ───
    updateOverlay: b.mutation({
      query: (body) => ({
        url: '/media/user/profile/overlay',
        method: 'PUT',
        body: {
          text: body.text,
          position: body.position,
          text_size: body.text_size,
          color: body.color,          // ⭐ NEW — overlay text color (#RRGGBB)
        },
      }),
      invalidatesTags: ['Brand'],
    }),
  }),
});

export const {
  useGetProfileQuery,
  useGetUserCategoriesQuery,
  useGetUserCategoryRequestsQuery,
  useSubmitUserCategoryRequestMutation,
  useSaveProfileMutation,
  useUploadLogoMutation,
  useUploadFooterMutation,
  useUploadMediaMutation,
  useUpdateOverlayMutation,
} = brandApi;
