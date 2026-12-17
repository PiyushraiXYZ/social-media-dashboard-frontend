import { apiClient } from '../../lib/apiClient.js';

export function buildGeneratePostPayload(body) {
  return {
    ...(body.title?.trim() ? { title: body.title.trim() } : {}),
    ...(body.creative_direction?.trim()
      ? { creative_direction: body.creative_direction.trim() }
      : {}),
    ...(body.regeneration_feedback?.trim()
      ? { regeneration_feedback: body.regeneration_feedback.trim() }
      : {}),
    ...(body.post_id !== undefined && body.post_id !== null ? { post_id: body.post_id } : {}),
    ...(body.brand_id !== undefined && body.brand_id !== null ? { brand_id: body.brand_id } : {}),
    ...(Array.isArray(body.platforms) && body.platforms.length ? { platforms: body.platforms } : {}),
    generate_image: Boolean(body.generate_image),
    ...(body.scheduled_at ? { scheduled_at: body.scheduled_at } : {}),
  };
}

export const postsApi = apiClient.injectEndpoints({
  endpoints: (b) => ({

    // ─────────────────────────────────────────────
    // LIST + DETAILS
    // ─────────────────────────────────────────────

    listPosts: b.query({
      query: (status) =>
        status
          ? `/posts/?status=${status}`
          : '/posts/',
      providesTags: ['Post'],
    }),

    upcomingPosts: b.query({
      query: () => '/posts/upcoming',
      providesTags: ['Post'],
    }),

    getPost: b.query({
      query: (id) => `/posts/${id}`,
      providesTags: (result, error, id) => [
        {
          type: 'Post',
          id,
        },
      ],
    }),

    // ─────────────────────────────────────────────
    // CRUD
    // ─────────────────────────────────────────────

    createPost: b.mutation({
      query: (body) => ({
        url: '/posts/',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Post'],
    }),

    updatePost: b.mutation({
      query: ({ id, ...body }) => ({
        url: `/posts/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Post'],
    }),

    submitPostForApproval: b.mutation({
      query: ({ id, scheduled_at, timezone }) => ({
        url: `/posts/${id}/submit`,
        method: 'POST',
        body: {
          scheduled_at: scheduled_at || new Date().toISOString(),
          ...(timezone ? { timezone } : {}),
        },
      }),
      invalidatesTags: (result, error, { id }) => [
        'Post',
        'AdminPost',
        { type: 'Post', id },
        'Schedule',
      ],
    }),

    deletePost: b.mutation({
      query: (id) => ({
        url: `/posts/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Post'],
    }),

    // ─────────────────────────────────────────────
    // LIFECYCLE ACTIONS
    // ─────────────────────────────────────────────

    publishNow: b.mutation({
      query: (id) => ({
        url: `/posts/${id}/publish`,
        method: 'POST',
      }),
      invalidatesTags: ['Post'],
    }),

    skipPost: b.mutation({
      query: (id) => ({
        url: `/posts/${id}/skip`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Post'],
    }),

    retryPost: b.mutation({
      query: (id) => ({
        url: `/posts/${id}/retry`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Post'],
    }),

    // ─────────────────────────────────────────────
    // AI GENERATION
    // ─────────────────────────────────────────────

    generatePost: b.mutation({
      query: (body) => ({
        url: '/posts/generate',
        method: 'POST',

        body: buildGeneratePostPayload(body),
      }),
    }),

    getGenerateStatus: b.query({
      query: (taskId) =>
        `/posts/generate/status/${taskId}`,
    }),

    // ─────────────────────────────────────────────
    // UPLOAD USER MEDIA
    // ─────────────────────────────────────────────

    uploadPostMedia: b.mutation({
      query: (file) => {
        const formData = new FormData();

        formData.append(
          'file',
          file
        );

        return {
          url: '/media/upload',
          method: 'POST',
          body: formData,
        };
      },
    }),

    // ─────────────────────────────────────────────
    // REPOST / PREVIEW
    // ─────────────────────────────────────────────

    repost: b.mutation({
      async queryFn({ id, ...body }, _api, _extraOptions, baseQuery) {
        const repostResult = await baseQuery({
          url: `/posts/${id}/repost`,
          method: 'POST',
          body,
        });
        if (repostResult.error) return { error: repostResult.error };

        const response = repostResult.data;
        const repost = response?.post || response?.data || response;
        const repostId = repost?.post_id ?? repost?.id;
        if (repostId == null) return { data: response };

        const submission = await baseQuery({
          url: `/posts/${repostId}/submit`,
          method: 'POST',
          body: {
            scheduled_at: body.scheduled_at || new Date().toISOString(),
            ...(body.timezone ? { timezone: body.timezone } : {}),
          },
        });
        if (submission.error) return { error: submission.error };
        return { data: response };
      },
      invalidatesTags: ['Post'],
    }),

    previewPost: b.query({
      query: (id) =>
        `/posts/${id}/preview`,
    }),

    // ─────────────────────────────────────────────
    // TEMPLATE PAUSE / RESUME
    // ─────────────────────────────────────────────

    pauseTemplate: b.mutation({
      query: (templateId) => ({
        url: `/templates/${templateId}/pause`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Post'],
    }),

    resumeTemplate: b.mutation({
      query: (templateId) => ({
        url: `/templates/${templateId}/resume`,
        method: 'PATCH',
      }),
      invalidatesTags: ['Post'],
    }),
  }),
});

// ─────────────────────────────────────────────
// EXPORT HOOKS
// ─────────────────────────────────────────────

export const {
  useListPostsQuery,
  useUpcomingPostsQuery,
  useGetPostQuery,

  useCreatePostMutation,
  useUpdatePostMutation,
  useSubmitPostForApprovalMutation,
  useDeletePostMutation,

  usePublishNowMutation,
  useSkipPostMutation,
  useRetryPostMutation,

  useGeneratePostMutation,
  useGetGenerateStatusQuery,
  useLazyGetGenerateStatusQuery,

  useUploadPostMediaMutation,

  useRepostMutation,
  usePreviewPostQuery,

  usePauseTemplateMutation,
  useResumeTemplateMutation,
} = postsApi;
