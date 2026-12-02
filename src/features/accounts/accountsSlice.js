import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  byId: {},
  order: [],
};

const slice = createSlice({
  name: 'accounts',
  initialState,
  reducers: {
    updateAccount(state, a) { state.byId[a.payload.id] = { ...state.byId[a.payload.id], ...a.payload }; },
  },
});

export const { updateAccount } = slice.actions;
export default slice.reducer;
