import { createSlice } from '@reduxjs/toolkit';

const slice = createSlice({
  name: 'notifications',
  initialState: {
    list: [],
    unreadCount: 0,
  },
  reducers: {
    markAllRead(state) { state.list.forEach((n) => { n.unread = false; }); state.unreadCount = 0; },
  },
});

export const { markAllRead } = slice.actions;
export default slice.reducer;
