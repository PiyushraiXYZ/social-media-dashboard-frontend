import { apiClient } from '../../lib/apiClient.js';

export const notificationsApi = apiClient.injectEndpoints({
  overrideExisting: true,
  endpoints: (b) => ({
    listNotifications: b.query({ query: () => '/notifications', providesTags: ['Notification'] }),
    readNotification: b.mutation({
      query: (notificationId) => ({ url: `/notifications/${notificationId}/read`, method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
    readAllNotifications: b.mutation({
      query: () => ({ url: '/notifications/read-all', method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
    deleteNotification: b.mutation({
      query: (notificationId) => ({ url: `/notifications/${notificationId}`, method: 'DELETE' }),
      invalidatesTags: ['Notification'],
    }),
  }),
});

export const {
  useListNotificationsQuery,
  useReadNotificationMutation,
  useReadAllNotificationsMutation,
  useDeleteNotificationMutation,
} = notificationsApi;
